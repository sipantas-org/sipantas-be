import { Test } from '@nestjs/testing';
import { LoginStatus } from '../../../generated/prisma/enums.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { LoginHistoryRepository } from './login-history.repository.js';

describe('LoginHistoryRepository', () => {
  const prisma = {
    loginHistory: {
      create: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
    },
  };

  let repository: LoginHistoryRepository;

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        LoginHistoryRepository,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    repository = moduleRef.get(LoginHistoryRepository);
  });

  it('create mencatat loginHistory ke Prisma', async () => {
    const data = {
      adminId: 1,
      ipAddress: '127.0.0.1',
      deviceInfo: 'Chrome',
      statusLogin: LoginStatus.Success,
      token: 'hashed',
    };
    prisma.loginHistory.create.mockResolvedValue({ loginId: 1, ...data });

    await expect(repository.create(data)).resolves.toMatchObject({ loginId: 1 });
    expect(prisma.loginHistory.create).toHaveBeenCalledWith({ data });
  });

  it('findSuccessByToken mencari token sukses milik admin/surveyor', async () => {
    prisma.loginHistory.findFirst.mockResolvedValue({ loginId: 2 });

    await repository.findSuccessByToken('tok', { adminId: 1 });

    expect(prisma.loginHistory.findFirst).toHaveBeenCalledWith({
      where: {
        token: 'tok',
        statusLogin: LoginStatus.Success,
        adminId: 1,
      },
    });
  });

  it('findRecentSuccess mengambil N riwayat login sukses terbaru', async () => {
    prisma.loginHistory.findMany.mockResolvedValue([{ loginId: 3 }]);

    await expect(
      repository.findRecentSuccess({ userId: 5 }, 5),
    ).resolves.toEqual([{ loginId: 3 }]);

    expect(prisma.loginHistory.findMany).toHaveBeenCalledWith({
      where: { statusLogin: LoginStatus.Success, userId: 5 },
      take: 5,
    });
  });
});
