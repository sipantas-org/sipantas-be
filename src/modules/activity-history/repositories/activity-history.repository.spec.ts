import { Test } from '@nestjs/testing';
import type { Prisma } from '../../../generated/prisma/client.js';
import { AdminRole } from '../../../generated/prisma/enums.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { ActivityHistoryRepository } from './activity-history.repository.js';

describe('ActivityHistoryRepository', () => {
  const prisma = {
    activityHistory: {
      create: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
    },
  };

  let repository: ActivityHistoryRepository;

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ActivityHistoryRepository,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    repository = moduleRef.get(ActivityHistoryRepository);
  });

  it('create menggunakan this.prisma atau tx bila diberikan', async () => {
    const payload = {
      userId: null,
      adminId: 1,
      relationId: 2,
      module: 'Survey',
      activity: 'Create survey',
    };
    prisma.activityHistory.create.mockResolvedValue({ id: 1, ...payload });

    await repository.create(payload);
    expect(prisma.activityHistory.create).toHaveBeenCalledWith({ data: payload });

    const txCreate = vi.fn().mockResolvedValue({ id: 2 });
    const txClient = {
      activityHistory: { create: txCreate },
    } as unknown as Prisma.TransactionClient;

    await repository.create(payload, txClient);
    expect(txCreate).toHaveBeenCalledWith({
      data: payload,
    });
  });

  it('findAll menerapkan filter name, userType Surveyor/Admin, dan paginasi SQL', async () => {
    const now = new Date('2026-10-20T01:00:00.000Z');
    prisma.activityHistory.findMany.mockResolvedValue([
      {
        activityId: 1,
        userId: 5,
        adminId: null,
        relationId: 10,
        module: 'Survey',
        activity: 'Create survey',
        createdAt: now,
        user: { nama: 'Budi' },
        admin: null,
      },
      {
        activityId: 2,
        userId: null,
        adminId: 1,
        relationId: null,
        module: 'Sector',
        activity: 'Created sector',
        createdAt: now,
        user: null,
        admin: { nama: 'Admin', role: AdminRole.Administrator },
      },
    ]);
    prisma.activityHistory.count.mockResolvedValue(2);

    const result = await repository.findAll({
      page: 1,
      limit: 10,
      name: 'Budi',
      userType: 'Surveyor',
      module: 'Survey',
    });

    expect(prisma.activityHistory.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          module: { contains: 'Survey', mode: 'insensitive' },
          userId: { not: null },
          OR: [
            { user: { nama: { contains: 'Budi', mode: 'insensitive' } } },
            { admin: { nama: { contains: 'Budi', mode: 'insensitive' } } },
          ],
        }),
        skip: 0,
        take: 10,
        orderBy: { createdAt: 'desc' },
      }),
    );
    expect(result.data[0]).toMatchObject({
      name: 'Budi',
      userType: 'Surveyor',
    });
    expect(result.data[1]).toMatchObject({
      name: 'Admin',
      userType: AdminRole.Administrator,
    });
    expect(result.pagination.total).toBe(2);
  });

  it('findAll memfilter admin role saat userType bukan Surveyor dan mendukung virtual sort (name/userType)', async () => {
    const now = new Date('2026-10-20T01:00:00.000Z');
    prisma.activityHistory.findMany.mockResolvedValue([
      {
        activityId: 1,
        userId: null,
        adminId: 1,
        relationId: null,
        module: 'Auth',
        activity: 'A',
        createdAt: now,
        user: null,
        admin: { nama: 'Zara', role: AdminRole.Monitoring },
      },
      {
        activityId: 2,
        userId: null,
        adminId: 2,
        relationId: null,
        module: 'Auth',
        activity: 'B',
        createdAt: now,
        user: null,
        admin: { nama: 'Andi', role: AdminRole.Administrator },
      },
    ]);

    const result = await repository.findAll({
      page: 1,
      limit: 1,
      userType: AdminRole.Monitoring,
      sortBy: 'name',
      sortOrder: 'asc',
    });

    expect(prisma.activityHistory.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          admin: { role: AdminRole.Monitoring },
        }),
      }),
    );
    expect(result.data).toHaveLength(1);
    expect(result.data[0]).toMatchObject({ name: 'Andi' });
    expect(result.pagination).toEqual({
      total: 2,
      page: 1,
      limit: 1,
      totalPages: 2,
      hasNextPage: true,
      hasPreviousPage: false,
    });
  });
});
