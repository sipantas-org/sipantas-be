import { Test } from '@nestjs/testing';
import { DisasterStatus } from '../../../generated/prisma/enums.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { DisasterRepository } from './disaster.repository.js';

describe('DisasterRepository', () => {
  const prisma = {
    disaster: {
      create: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };

  let repository: DisasterRepository;

  const baseRow = {
    disasterId: 1,
    disasterCode: 'BNC202610-001',
    disasterName: 'Banjir',
    disasterCategory: 'Alam',
    disasterStatus: DisasterStatus.Active,
    provinceId: '32',
    regencyId: '32.03',
    province: { name: 'Jawa Barat' },
    regency: { name: 'Kabupaten Cianjur' },
    description: 'Banjir bandang',
    disasterDate: new Date('2026-10-01T00:00:00.000Z'),
    createdAt: new Date('2026-10-02T00:00:00.000Z'),
    updatedAt: new Date('2026-10-02T00:00:00.000Z'),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        DisasterRepository,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    repository = moduleRef.get(DisasterRepository);
  });

  it('create, update, delete, dan countByDateRange memanggil Prisma dengan tepat', async () => {
    prisma.disaster.create.mockResolvedValue(baseRow);
    prisma.disaster.count.mockResolvedValue(3);
    prisma.disaster.update.mockResolvedValue(baseRow);
    prisma.disaster.delete.mockResolvedValue(baseRow);

    await repository.create({} as never);
    await expect(
      repository.countByDateRange(
        new Date('2026-10-01T00:00:00Z'),
        new Date('2026-11-01T00:00:00Z'),
      ),
    ).resolves.toBe(3);
    await repository.update(1, { disasterName: 'Gempa' });
    await repository.delete(1);

    expect(prisma.disaster.count).toHaveBeenCalledWith({
      where: {
        disasterDate: {
          gte: new Date('2026-10-01T00:00:00Z'),
          lt: new Date('2026-11-01T00:00:00Z'),
        },
      },
    });
    expect(prisma.disaster.update).toHaveBeenCalledWith({
      where: { disasterId: 1 },
      data: { disasterName: 'Gempa' },
    });
    expect(prisma.disaster.delete).toHaveBeenCalledWith({
      where: { disasterId: 1 },
    });
  });

  it('findAll menerapkan filter search, disasterDate, containsFields, dan memetakan response DTO', async () => {
    prisma.disaster.findMany.mockResolvedValue([baseRow]);
    prisma.disaster.count.mockResolvedValue(1);

    const result = await repository.findAll({
      page: 2,
      limit: 5,
      search: 'Banjir',
      disasterDate: '2026-10',
      disasterCategory: 'Alam',
      sortBy: 'disasterCode',
      sortOrder: 'asc',
    });

    expect(prisma.disaster.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          disasterCategory: { contains: 'Alam', mode: 'insensitive' },
          disasterDate: {
            gte: new Date('2026-10-01T00:00:00.000Z'),
            lt: new Date('2026-11-01T00:00:00.000Z'),
          },
          OR: [
            { disasterCode: { contains: 'Banjir', mode: 'insensitive' } },
            { disasterName: { contains: 'Banjir', mode: 'insensitive' } },
          ],
        },
        skip: 5,
        take: 5,
        orderBy: { disasterCode: 'asc' },
      }),
    );
    expect(result.data[0]).toMatchObject({
      disasterId: 1,
      disasterDate: '2026-10',
      provinceName: 'Jawa Barat',
    });
    expect(result.pagination.page).toBe(2);
  });

  it('findById mengembalikan DisasterResponseDto atau null saat tidak ada', async () => {
    prisma.disaster.findUnique
      .mockResolvedValueOnce(baseRow)
      .mockResolvedValueOnce(null);

    const found = await repository.findById(1);
    expect(found).toMatchObject({ disasterId: 1, disasterCode: 'BNC202610-001' });

    const missing = await repository.findById(99);
    expect(missing).toBeNull();
  });
});
