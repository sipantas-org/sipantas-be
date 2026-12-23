import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcryptjs';
import { AdminRole, AdminStatus } from '../../generated/prisma/enums.js';
import type { JwtPayload } from '../../common/interfaces/jwt-payload.interface.js';
import { TransactionService } from '../../prisma/transaction.service.js';
import { ActivityHistoryService } from '../activity-history/activity-history.service.js';
import { AdminAccountService } from './admin-account.service.js';
import { UserAdminRepository } from './repositories/user-admin.repository.js';

describe('AdminAccountService', () => {
  const userAdminRepository = {
    create: vi.fn(),
    findById: vi.fn(),
    findByEmail: vi.fn(),
    update: vi.fn(),
    findPage: vi.fn(),
  };

  const mockTx = { __tx: true };
  const transactionService = {
    run: vi.fn((fn: (tx: unknown) => Promise<unknown>) => fn(mockTx)),
  };

  const activityHistoryService = {
    record: vi.fn(),
  };

  let service: AdminAccountService;
  const adminUser: JwtPayload = {
    sub: 1,
    email: 'admin@sipantas.id',
    userType: 'admin',
    role: AdminRole.Administrator,
  };

  const baseAdmin = {
    adminId: 1,
    nip: '198801012015011002',
    nama: 'Ahmad Admin',
    phoneNumber: '081234567890',
    email: 'admin@sipantas.id',
    password: bcrypt.hashSync('oldpass123', 4),
    status: AdminStatus.Active,
    role: AdminRole.Monitoring,
    lastLogin: null,
    createdAt: new Date('2026-10-01T01:00:00.000Z'),
    updatedAt: new Date('2026-10-01T01:00:00.000Z'),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        AdminAccountService,
        { provide: UserAdminRepository, useValue: userAdminRepository },
        { provide: TransactionService, useValue: transactionService },
        { provide: ActivityHistoryService, useValue: activityHistoryService },
      ],
    }).compile();

    service = moduleRef.get(AdminAccountService);
  });

  describe('registerAdmin', () => {
    it('membuat admin role Monitoring dengan password ter-hash dan mengembalikan DTO', async () => {
      userAdminRepository.create.mockImplementation(async (data) => ({
        ...baseAdmin,
        ...data,
        adminId: 10,
      }));

      const result = await service.registerAdmin({
        nip: '199001012020011001',
        nama: 'Dewi Monitoring',
        nomorHp: '081111222333',
        email: 'dewi@sipantas.id',
        password: 'Password!123',
      });

      const createdArg = userAdminRepository.create.mock.calls[0][0];
      expect(createdArg.status).toBe(AdminStatus.Active);
      expect(createdArg.role).toBe(AdminRole.Monitoring);
      expect(bcrypt.compareSync('Password!123', createdArg.password)).toBe(true);
      expect(result).toMatchObject({
        id: 10,
        nama: 'Dewi Monitoring',
        nomorHp: '081111222333',
      });
    });
  });

  describe('updateAdminProfile', () => {
    it('menolak jika user bukan admin', async () => {
      await expect(
        service.updateAdminProfile(
          { sub: 1, email: 's@b.c', userType: 'surveyor' },
          { nomorHp: '0899' },
        ),
      ).rejects.toThrow(ForbiddenException);
    });

    it('melempar NotFoundException jika admin tidak ditemukan', async () => {
      userAdminRepository.findById.mockResolvedValue(null);

      await expect(
        service.updateAdminProfile(adminUser, { nomorHp: '0899' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('melempar ConflictException jika email baru sudah digunakan', async () => {
      userAdminRepository.findById.mockResolvedValue(baseAdmin);
      userAdminRepository.findByEmail.mockResolvedValue({ adminId: 99 });

      await expect(
        service.updateAdminProfile(adminUser, { email: 'used@sipantas.id' }),
      ).rejects.toThrow(ConflictException);
    });

    it('melempar UnauthorizedException jika currentPassword salah saat ganti password', async () => {
      userAdminRepository.findById.mockResolvedValue(baseAdmin);

      await expect(
        service.updateAdminProfile(adminUser, {
          currentPassword: 'wrong',
          password: 'newpass123',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('memperbarui profil dan mencatat activity history saat password diubah', async () => {
      userAdminRepository.findById.mockResolvedValue(baseAdmin);
      userAdminRepository.findByEmail.mockResolvedValue(null);
      userAdminRepository.update.mockResolvedValue({
        ...baseAdmin,
        phoneNumber: '0899999999',
        email: 'new@sipantas.id',
      });

      const result = await service.updateAdminProfile(adminUser, {
        nomorHp: '0899999999',
        email: 'new@sipantas.id',
        currentPassword: 'oldpass123',
        password: 'newpass123',
      });

      expect(userAdminRepository.update).toHaveBeenCalledWith(
        1,
        expect.objectContaining({
          phoneNumber: '0899999999',
          email: 'new@sipantas.id',
          password: expect.any(String),
        }),
        mockTx,
      );
      expect(activityHistoryService.record).toHaveBeenCalledWith(
        {
          idUser: null,
          idAdmin: 1,
          relationId: 1,
          module: 'Auth - Admin Profile Update',
          activity: 'Changed own password',
        },
        mockTx,
      );
      expect(result.email).toBe('new@sipantas.id');
    });

    it('tidak mencatat activity history password jika hanya mengubah nomorHp', async () => {
      userAdminRepository.findById.mockResolvedValue(baseAdmin);
      userAdminRepository.update.mockResolvedValue({
        ...baseAdmin,
        phoneNumber: '0855555',
      });

      await service.updateAdminProfile(adminUser, { nomorHp: '0855555' });

      expect(activityHistoryService.record).not.toHaveBeenCalled();
    });
  });

  describe('updateAdminStatus', () => {
    it('melempar NotFoundException jika admin tidak ditemukan', async () => {
      userAdminRepository.findById.mockResolvedValue(null);

      await expect(
        service.updateAdminStatus(99, { status: AdminStatus.Inactive }, adminUser),
      ).rejects.toThrow(NotFoundException);
    });

    it('menolak perubahan status jika target bukan role Monitoring', async () => {
      userAdminRepository.findById.mockResolvedValue({
        ...baseAdmin,
        role: AdminRole.Administrator,
      });

      await expect(
        service.updateAdminStatus(1, { status: AdminStatus.Inactive }, adminUser),
      ).rejects.toThrow(ForbiddenException);
    });

    it('mengubah status admin Monitoring dan mencatat activity history', async () => {
      userAdminRepository.findById.mockResolvedValue(baseAdmin);
      userAdminRepository.update.mockResolvedValue({
        ...baseAdmin,
        status: AdminStatus.Inactive,
      });

      const result = await service.updateAdminStatus(
        2,
        { status: AdminStatus.Inactive },
        adminUser,
      );

      expect(userAdminRepository.update).toHaveBeenCalledWith(
        2,
        { status: AdminStatus.Inactive },
        mockTx,
      );
      expect(activityHistoryService.record).toHaveBeenCalledWith(
        {
          idUser: null,
          idAdmin: 1,
          relationId: 2,
          module: 'Auth - Admin Status Update',
          activity: 'Changed admin status to Inactive',
        },
        mockTx,
      );
      expect(result.status).toBe(AdminStatus.Inactive);
    });
  });

  describe('listAdmins', () => {
    it('mengembalikan daftar admin terpaginasi dengan filter default', async () => {
      userAdminRepository.findPage.mockResolvedValue([[baseAdmin], 11]);

      const result = await service.listAdmins({ page: 2, limit: 5 });

      expect(userAdminRepository.findPage).toHaveBeenCalledWith({
        role: AdminRole.Monitoring,
        status: undefined,
        nip: undefined,
        nama: undefined,
        skip: 5,
        take: 5,
      });
      expect(result.items).toHaveLength(1);
      expect(result.meta).toEqual({
        page: 2,
        limit: 5,
        total: 11,
        totalPages: 3,
      });
    });
  });
});
