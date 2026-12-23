import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcryptjs';
import { ApprovalStatus, SurveyorStatus } from '../../generated/prisma/enums.js';
import type { JwtPayload } from '../../common/interfaces/jwt-payload.interface.js';
import { TransactionService } from '../../prisma/transaction.service.js';
import { ActivityHistoryService } from '../activity-history/activity-history.service.js';
import { ApprovalUserRepository } from './repositories/approval-user.repository.js';
import { UserSurveyorRepository } from './repositories/user-surveyor.repository.js';
import { SurveyorAccountService } from './surveyor-account.service.js';

describe('SurveyorAccountService', () => {
  const userSurveyorRepository = {
    create: vi.fn(),
    findById: vi.fn(),
    emailExists: vi.fn(),
    update: vi.fn(),
    findPage: vi.fn(),
  };

  const approvalUserRepository = {
    decide: vi.fn(),
  };

  const mockTx = { __tx: true };
  const transactionService = {
    run: vi.fn((fn: (tx: unknown) => Promise<unknown>) => fn(mockTx)),
  };

  const activityHistoryService = {
    record: vi.fn(),
  };

  let service: SurveyorAccountService;
  const surveyorUser: JwtPayload = {
    sub: 5,
    email: 'surveyor@sipantas.id',
    userType: 'surveyor',
  };
  const adminUser: JwtPayload = {
    sub: 1,
    email: 'admin@sipantas.id',
    userType: 'admin',
  };

  const baseSurveyor = {
    surveyorId: 5,
    nip: '198501012010011001',
    nama: 'Budi Santoso',
    phoneNumber: '081234567890',
    email: 'surveyor@sipantas.id',
    password: bcrypt.hashSync('oldpass123', 4),
    status: SurveyorStatus.Pending,
    provinceId: '32',
    regencyId: '32.03',
    lastLogin: null,
    createdAt: new Date('2026-10-01T01:00:00.000Z'),
    updatedAt: new Date('2026-10-01T01:00:00.000Z'),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        SurveyorAccountService,
        { provide: UserSurveyorRepository, useValue: userSurveyorRepository },
        { provide: ApprovalUserRepository, useValue: approvalUserRepository },
        { provide: TransactionService, useValue: transactionService },
        { provide: ActivityHistoryService, useValue: activityHistoryService },
      ],
    }).compile();

    service = moduleRef.get(SurveyorAccountService);
  });

  describe('registerSurveyor', () => {
    it('mendaftarkan surveyor dengan status Pending dan password ter-hash', async () => {
      userSurveyorRepository.create.mockImplementation(async (data) => ({
        ...baseSurveyor,
        ...data,
        surveyorId: 20,
      }));

      const result = await service.registerSurveyor({
        nip: '199201012020011001',
        nama: 'Siti Surveyor',
        nomorHp: '081999888777',
        email: 'siti@sipantas.id',
        password: 'Secret!123',
        idProvince: '32',
        idCity: '32.03',
      });

      const createdArg = userSurveyorRepository.create.mock.calls[0][0];
      expect(createdArg.status).toBe(SurveyorStatus.Pending);
      expect(bcrypt.compareSync('Secret!123', createdArg.password)).toBe(true);
      expect(result).toMatchObject({
        id: 20,
        nama: 'Siti Surveyor',
        status: SurveyorStatus.Pending,
      });
    });
  });

  describe('updateSurveyorProfile', () => {
    it('menolak jika user bukan surveyor', async () => {
      await expect(
        service.updateSurveyorProfile(adminUser, { nomorHp: '0812' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('melempar NotFoundException jika surveyor tidak ditemukan', async () => {
      userSurveyorRepository.findById.mockResolvedValue(null);

      await expect(
        service.updateSurveyorProfile(surveyorUser, { nomorHp: '0812' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('melempar ConflictException jika email baru sudah dipakai', async () => {
      userSurveyorRepository.findById.mockResolvedValue(baseSurveyor);
      userSurveyorRepository.emailExists.mockResolvedValue(true);

      await expect(
        service.updateSurveyorProfile(surveyorUser, {
          email: 'taken@sipantas.id',
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('melempar UnauthorizedException jika currentPassword salah', async () => {
      userSurveyorRepository.findById.mockResolvedValue(baseSurveyor);

      await expect(
        service.updateSurveyorProfile(surveyorUser, {
          currentPassword: 'wrong',
          password: 'newpassword',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('memperbarui profil dan wilayah serta mencatat activity history saat ganti password', async () => {
      userSurveyorRepository.findById.mockResolvedValue(baseSurveyor);
      userSurveyorRepository.emailExists.mockResolvedValue(false);
      userSurveyorRepository.update.mockResolvedValue({
        ...baseSurveyor,
        provinceId: '33',
        regencyId: '33.01',
      });

      const result = await service.updateSurveyorProfile(surveyorUser, {
        currentPassword: 'oldpass123',
        password: 'newpassword123',
        idProvince: '33',
        idCity: '33.01',
      });

      expect(userSurveyorRepository.update).toHaveBeenCalledWith(
        5,
        expect.objectContaining({
          provinceId: '33',
          regencyId: '33.01',
          password: expect.any(String),
        }),
        mockTx,
      );
      expect(activityHistoryService.record).toHaveBeenCalledWith(
        {
          idUser: 5,
          idAdmin: null,
          relationId: 5,
          module: 'Auth - Surveyor Profile Update',
          activity: 'Changed own password',
        },
        mockTx,
      );
      expect(result.idProvince).toBe('33');
    });
  });

  describe('updateSurveyorStatus', () => {
    it('melempar NotFoundException jika surveyor tidak ada', async () => {
      userSurveyorRepository.findById.mockResolvedValue(null);

      await expect(
        service.updateSurveyorStatus(
          99,
          { status: SurveyorStatus.Inactive },
          adminUser,
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('memperbarui status surveyor dan mencatat activity history', async () => {
      userSurveyorRepository.findById.mockResolvedValue(baseSurveyor);
      userSurveyorRepository.update.mockResolvedValue({
        ...baseSurveyor,
        status: SurveyorStatus.Inactive,
      });

      const result = await service.updateSurveyorStatus(
        5,
        { status: SurveyorStatus.Inactive },
        adminUser,
      );

      expect(activityHistoryService.record).toHaveBeenCalledWith(
        {
          idUser: null,
          idAdmin: 1,
          relationId: 5,
          module: 'Auth - Surveyor Status Update',
          activity: 'Changed surveyor status to Inactive',
        },
        mockTx,
      );
      expect(result.status).toBe(SurveyorStatus.Inactive);
    });
  });

  describe('approveSurveyor', () => {
    it('melempar NotFoundException jika surveyor tidak ditemukan', async () => {
      userSurveyorRepository.findById.mockResolvedValue(null);

      await expect(
        service.approveSurveyor(
          99,
          { status: ApprovalStatus.Approved, description: 'OK' },
          adminUser,
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('melempar ConflictException jika status surveyor bukan Pending', async () => {
      userSurveyorRepository.findById.mockResolvedValue({
        ...baseSurveyor,
        status: SurveyorStatus.Active,
      });

      await expect(
        service.approveSurveyor(
          5,
          { status: ApprovalStatus.Approved, description: 'OK' },
          adminUser,
        ),
      ).rejects.toThrow(ConflictException);
    });

    it('menyetujui atau menolak surveyor Pending dalam transaksi dan mencatat aktivitas', async () => {
      userSurveyorRepository.findById.mockResolvedValue(baseSurveyor);
      approvalUserRepository.decide.mockResolvedValue({
        approvalId: 77,
        surveyorId: 5,
        adminId: 1,
        statusApproval: ApprovalStatus.Approved,
        description: 'Valid',
        approvalDate: new Date('2026-10-18T02:00:00.000Z'),
        createdAt: new Date('2026-10-18T02:00:00.000Z'),
        updatedAt: new Date('2026-10-18T02:00:00.000Z'),
      });

      const result = await service.approveSurveyor(
        5,
        { status: ApprovalStatus.Approved, description: 'Valid' },
        adminUser,
      );

      expect(approvalUserRepository.decide).toHaveBeenCalledWith(
        {
          idSurveyor: 5,
          idAdmin: 1,
          status: ApprovalStatus.Approved,
          description: 'Valid',
        },
        mockTx,
      );
      expect(activityHistoryService.record).toHaveBeenCalledWith(
        {
          idUser: null,
          idAdmin: 1,
          relationId: 77,
          module: 'Auth - Surveyor Approval Admin',
          activity: 'Approved surveyor registration',
        },
        mockTx,
      );
      expect(result).toMatchObject({
        id: 77,
        idSurveyor: 5,
        statusApproval: ApprovalStatus.Approved,
      });
    });

    it('mencatat aktivitas penolakan saat status Rejected', async () => {
      userSurveyorRepository.findById.mockResolvedValue(baseSurveyor);
      approvalUserRepository.decide.mockResolvedValue({
        approvalId: 78,
        surveyorId: 5,
        adminId: 1,
        statusApproval: ApprovalStatus.Rejected,
        description: 'NIP tidak sesuai',
        approvalDate: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      await service.approveSurveyor(
        5,
        { status: ApprovalStatus.Rejected, description: 'NIP tidak sesuai' },
        adminUser,
      );

      expect(activityHistoryService.record).toHaveBeenCalledWith(
        expect.objectContaining({
          activity: 'Rejected surveyor registration',
        }),
        mockTx,
      );
    });
  });

  describe('listSurveyors', () => {
    it('mengembalikan daftar surveyor terpaginasi', async () => {
      userSurveyorRepository.findPage.mockResolvedValue([[baseSurveyor], 1]);

      const result = await service.listSurveyors({
        status: SurveyorStatus.Pending,
      });

      expect(userSurveyorRepository.findPage).toHaveBeenCalledWith({
        status: SurveyorStatus.Pending,
        nip: undefined,
        nama: undefined,
        skip: 0,
        take: 10,
      });
      expect(result.items).toHaveLength(1);
      expect(result.meta).toEqual({
        page: 1,
        limit: 10,
        total: 1,
        totalPages: 1,
      });
    });
  });
});
