import { Test } from '@nestjs/testing';
import type { Prisma } from '../../../generated/prisma/client.js';
import { SurveyorStatus } from '../../../generated/prisma/enums.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { UserSurveyorRepository } from './user-surveyor.repository.js';

describe('UserSurveyorRepository', () => {
  const prisma = {
    userSurveyor: {
      create: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    $transaction: vi.fn((ops: Promise<unknown>[]) => Promise.all(ops)),
  };

  let repository: UserSurveyorRepository;

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        UserSurveyorRepository,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    repository = moduleRef.get(UserSurveyorRepository);
  });

  it('create dan findPage menyertakan filter dan relasi wilayah tanpa password', async () => {
    prisma.userSurveyor.create.mockResolvedValue({ surveyorId: 5 });
    prisma.userSurveyor.findMany.mockResolvedValue([{ surveyorId: 5 }]);
    prisma.userSurveyor.count.mockResolvedValue(1);

    await repository.create({} as never);
    const [items, total] = await repository.findPage({
      status: SurveyorStatus.Pending,
      nip: '1985',
      nama: 'Budi',
      skip: 10,
      take: 5,
    });

    expect(prisma.userSurveyor.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          status: SurveyorStatus.Pending,
          nip: { contains: '1985', mode: 'insensitive' },
          nama: { contains: 'Budi', mode: 'insensitive' },
        },
        select: expect.objectContaining({
          surveyorId: true,
          province: { select: { name: true } },
          regency: { select: { name: true } },
        }),
        skip: 10,
        take: 5,
      }),
    );
    expect(items).toEqual([{ surveyorId: 5 }]);
    expect(total).toBe(1);
  });

  it('findById, findByEmail, dan emailExists memanggil findUnique dengan opsi yang tepat', async () => {
    prisma.userSurveyor.findUnique
      .mockResolvedValueOnce({ surveyorId: 5 })
      .mockResolvedValueOnce({ surveyorId: 5 })
      .mockResolvedValueOnce({ surveyorId: 5 })
      .mockResolvedValueOnce(null);

    await repository.findById(5);
    await repository.findByEmail('s@b.c');
    await expect(repository.emailExists('s@b.c')).resolves.toBe(true);
    await expect(repository.emailExists('none@b.c')).resolves.toBe(false);

    expect(prisma.userSurveyor.findUnique).toHaveBeenNthCalledWith(3, {
      where: { email: 's@b.c' },
      select: { surveyorId: true },
    });
  });

  it('update mendukung tx opsional dan updateLastLogin memperbarui lastLogin', async () => {
    prisma.userSurveyor.update.mockResolvedValue({ surveyorId: 5 });

    await repository.update(5, { status: SurveyorStatus.Active });
    expect(prisma.userSurveyor.update).toHaveBeenCalledWith({
      where: { surveyorId: 5 },
      data: { status: SurveyorStatus.Active },
    });

    const txUpdate = vi.fn().mockResolvedValue({ surveyorId: 5 });
    const txClient = {
      userSurveyor: { update: txUpdate },
    } as unknown as Prisma.TransactionClient;
    await repository.update(5, { phoneNumber: '081' }, txClient);
    expect(txUpdate).toHaveBeenCalled();

    const now = new Date('2026-10-20T00:00:00Z');
    await repository.updateLastLogin(5, now);
    expect(prisma.userSurveyor.update).toHaveBeenLastCalledWith({
      where: { surveyorId: 5 },
      data: { lastLogin: now },
    });
  });
});
