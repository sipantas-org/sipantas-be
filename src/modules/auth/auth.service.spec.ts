import * as crypto from 'crypto';
import {
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcryptjs';
import {
  AdminRole,
  AdminStatus,
  LoginStatus,
  SurveyorStatus,
} from '../../generated/prisma/enums.js';
import { AuthService } from './auth.service.js';
import { LoginHistoryRepository } from './repositories/login-history.repository.js';
import { UserAdminRepository } from './repositories/user-admin.repository.js';
import { UserSurveyorRepository } from './repositories/user-surveyor.repository.js';

describe('AuthService', () => {
  const userAdminRepository = {
    findByEmail: vi.fn(),
    findById: vi.fn(),
    updateLastLogin: vi.fn(),
  };

  const userSurveyorRepository = {
    findByEmail: vi.fn(),
    findById: vi.fn(),
    updateLastLogin: vi.fn(),
  };

  const loginHistoryRepository = {
    create: vi.fn(),
    findSuccessByToken: vi.fn(),
    findRecentSuccess: vi.fn(),
  };

  const jwtService = {
    signAsync: vi.fn(),
  };

  let service: AuthService;
  const passwordHash = bcrypt.hashSync('password123', 4);
  const meta = { ipAddress: '127.0.0.1', deviceInfo: 'Vitest' };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UserAdminRepository, useValue: userAdminRepository },
        { provide: UserSurveyorRepository, useValue: userSurveyorRepository },
        { provide: LoginHistoryRepository, useValue: loginHistoryRepository },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    service = moduleRef.get(AuthService);
  });

  describe('loginAdmin', () => {
    const activeAdmin = {
      adminId: 1,
      nip: '198801012015011002',
      nama: 'Ahmad Admin',
      phoneNumber: '081234567890',
      email: 'admin@sipantas.id',
      password: passwordHash,
      status: AdminStatus.Active,
      role: AdminRole.Administrator,
      lastLogin: null,
      createdAt: new Date('2026-10-01T01:00:00.000Z'),
      updatedAt: new Date('2026-10-01T01:00:00.000Z'),
    };

    it('melempar UnauthorizedException dan mencatat login gagal bila admin tidak ditemukan', async () => {
      userAdminRepository.findByEmail.mockResolvedValue(null);

      await expect(
        service.loginAdmin(
          { email: 'none@sipantas.id', password: 'password123' },
          meta,
        ),
      ).rejects.toThrow(UnauthorizedException);

      expect(loginHistoryRepository.create).toHaveBeenCalledWith({
        adminId: null,
        ipAddress: '127.0.0.1',
        deviceInfo: 'Vitest',
        statusLogin: LoginStatus.Failed,
        token: '',
      });
    });

    it('melempar UnauthorizedException dan mencatat login gagal bila password salah', async () => {
      userAdminRepository.findByEmail.mockResolvedValue(activeAdmin);

      await expect(
        service.loginAdmin(
          { email: 'admin@sipantas.id', password: 'wrong' },
          meta,
        ),
      ).rejects.toThrow(UnauthorizedException);

      expect(loginHistoryRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          adminId: 1,
          statusLogin: LoginStatus.Failed,
        }),
      );
    });

    it('melempar ForbiddenException bila akun admin tidak aktif', async () => {
      userAdminRepository.findByEmail.mockResolvedValue({
        ...activeAdmin,
        status: AdminStatus.Inactive,
      });

      await expect(
        service.loginAdmin(
          { email: 'admin@sipantas.id', password: 'password123' },
          meta,
        ),
      ).rejects.toThrow(ForbiddenException);

      expect(loginHistoryRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          adminId: 1,
          statusLogin: LoginStatus.Failed,
        }),
      );
    });

    it('mengembalikan accessToken dan user DTO serta mencatat hash token saat login berhasil', async () => {
      userAdminRepository.findByEmail.mockResolvedValue(activeAdmin);
      jwtService.signAsync.mockResolvedValue('jwt.admin.token');

      const result = await service.loginAdmin(
        { email: 'admin@sipantas.id', password: 'password123' },
        meta,
      );

      const expectedHash = crypto
        .createHash('sha256')
        .update('jwt.admin.token')
        .digest('hex');

      expect(jwtService.signAsync).toHaveBeenCalledWith({
        sub: 1,
        email: 'admin@sipantas.id',
        userType: 'admin',
        role: AdminRole.Administrator,
      });
      expect(loginHistoryRepository.create).toHaveBeenCalledWith({
        adminId: 1,
        ipAddress: '127.0.0.1',
        deviceInfo: 'Vitest',
        statusLogin: LoginStatus.Success,
        token: expectedHash,
      });
      expect(userAdminRepository.updateLastLogin).toHaveBeenCalledWith(
        1,
        expect.any(Date),
      );
      expect(result.accessToken).toBe('jwt.admin.token');
      expect(result.user).toMatchObject({
        id: 1,
        email: 'admin@sipantas.id',
        role: AdminRole.Administrator,
      });
      expect(result.user).not.toHaveProperty('password');
    });
  });

  describe('loginSurveyor', () => {
    const activeSurveyor = {
      surveyorId: 5,
      nip: '198501012010011001',
      nama: 'Budi Surveyor',
      phoneNumber: '081234567891',
      email: 'surveyor@sipantas.id',
      password: passwordHash,
      status: SurveyorStatus.Active,
      provinceId: '32',
      regencyId: '32.03',
      province: { name: 'Jawa Barat' },
      regency: { name: 'Kabupaten Cianjur' },
      lastLogin: null,
      createdAt: new Date('2026-10-01T01:00:00.000Z'),
      updatedAt: new Date('2026-10-01T01:00:00.000Z'),
    };

    it('melempar UnauthorizedException bila surveyor tidak ditemukan atau password salah', async () => {
      userSurveyorRepository.findByEmail.mockResolvedValue(null);

      await expect(
        service.loginSurveyor(
          { email: 'missing@sipantas.id', password: 'password123' },
          meta,
        ),
      ).rejects.toThrow(UnauthorizedException);
      expect(loginHistoryRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: null,
          statusLogin: LoginStatus.Failed,
        }),
      );
    });

    it('melempar ForbiddenException bila surveyor belum Active', async () => {
      userSurveyorRepository.findByEmail.mockResolvedValue({
        ...activeSurveyor,
        status: SurveyorStatus.Pending,
      });

      await expect(
        service.loginSurveyor(
          { email: 'surveyor@sipantas.id', password: 'password123' },
          meta,
        ),
      ).rejects.toThrow(ForbiddenException);
    });

    it('mengembalikan accessToken dan user DTO saat login surveyor berhasil', async () => {
      userSurveyorRepository.findByEmail.mockResolvedValue(activeSurveyor);
      jwtService.signAsync.mockResolvedValue('jwt.surveyor.token');

      const result = await service.loginSurveyor(
        { email: 'surveyor@sipantas.id', password: 'password123' },
        meta,
      );

      expect(jwtService.signAsync).toHaveBeenCalledWith({
        sub: 5,
        email: 'surveyor@sipantas.id',
        userType: 'surveyor',
      });
      expect(userSurveyorRepository.updateLastLogin).toHaveBeenCalledWith(
        5,
        expect.any(Date),
      );
      expect(result.accessToken).toBe('jwt.surveyor.token');
      expect(result.user).toMatchObject({
        id: 5,
        email: 'surveyor@sipantas.id',
        provinceName: 'Jawa Barat',
        cityName: 'Kabupaten Cianjur',
      });
    });
  });

  describe('getProfile', () => {
    it('mengembalikan profil admin jika ditemukan dan NotFoundException jika tidak', async () => {
      userAdminRepository.findById.mockResolvedValueOnce({
        adminId: 1,
        email: 'admin@sipantas.id',
        nama: 'Admin',
        nip: '123',
        phoneNumber: '081',
        status: AdminStatus.Active,
        role: AdminRole.Administrator,
        lastLogin: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const adminProfile = await service.getProfile({
        sub: 1,
        email: 'admin@sipantas.id',
        userType: 'admin',
      });
      expect(adminProfile).toMatchObject({ id: 1, email: 'admin@sipantas.id' });

      userAdminRepository.findById.mockResolvedValueOnce(null);
      await expect(
        service.getProfile({
          sub: 99,
          email: 'none@sipantas.id',
          userType: 'admin',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('mengembalikan profil surveyor jika ditemukan dan NotFoundException jika tidak', async () => {
      userSurveyorRepository.findById.mockResolvedValueOnce({
        surveyorId: 2,
        email: 'surv@sipantas.id',
        nama: 'Surveyor',
        nip: '456',
        phoneNumber: '082',
        status: SurveyorStatus.Active,
        provinceId: '32',
        regencyId: '32.03',
        lastLogin: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const profile = await service.getProfile({
        sub: 2,
        email: 'surv@sipantas.id',
        userType: 'surveyor',
      });
      expect(profile).toMatchObject({ id: 2, email: 'surv@sipantas.id' });

      userSurveyorRepository.findById.mockResolvedValueOnce(null);
      await expect(
        service.getProfile({
          sub: 99,
          email: 'none@sipantas.id',
          userType: 'surveyor',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('melempar UnauthorizedException untuk userType tidak dikenal', async () => {
      await expect(
        service.getProfile({
          sub: 1,
          email: 'x@y.z',
          userType: 'guest' as unknown as 'admin',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('isTokenActiveInHistory', () => {
    it('mengembalikan true jika hash sha256 token ditemukan di login history', async () => {
      loginHistoryRepository.findSuccessByToken.mockResolvedValue({ id: 1 });

      const active = await service.isTokenActiveInHistory('my.jwt.token', {
        sub: 1,
        email: 'a@b.c',
        userType: 'admin',
      });

      expect(active).toBe(true);
      expect(loginHistoryRepository.findRecentSuccess).not.toHaveBeenCalled();
    });

    it('mendukung fallback token bcrypt lama dan mengembalikan false jika tidak cocok', async () => {
      const legacyToken = 'legacy.jwt.token';
      const bcryptToken = bcrypt.hashSync(legacyToken, 4);

      loginHistoryRepository.findSuccessByToken.mockResolvedValue(null);
      loginHistoryRepository.findRecentSuccess.mockResolvedValueOnce([
        { token: bcryptToken },
      ]);

      await expect(
        service.isTokenActiveInHistory(legacyToken, {
          sub: 2,
          email: 's@b.c',
          userType: 'surveyor',
        }),
      ).resolves.toBe(true);

      loginHistoryRepository.findRecentSuccess.mockResolvedValueOnce([
        { token: 'not-bcrypt-hash' },
      ]);
      await expect(
        service.isTokenActiveInHistory(legacyToken, {
          sub: 2,
          email: 's@b.c',
          userType: 'surveyor',
        }),
      ).resolves.toBe(false);
    });
  });
});
