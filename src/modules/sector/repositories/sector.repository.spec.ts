import { Test } from '@nestjs/testing';
import { SectorStatus } from '../../../generated/prisma/enums.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { SectorRepository } from './sector.repository.js';

describe('SectorRepository', () => {
  const prisma = {
    sector: {
      create: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };

  let repository: SectorRepository;

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        SectorRepository,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    repository = moduleRef.get(SectorRepository);
  });

  it('findAll memfilter search dan status serta menghitung metadata paginasi', async () => {
    prisma.sector.findMany.mockResolvedValue([
      { sectorId: 1, sectorName: 'Permukiman', status: SectorStatus.Active },
    ]);
    prisma.sector.count.mockResolvedValue(12);

    const result = await repository.findAll({
      page: 2,
      limit: 5,
      search: 'Pem',
      status: SectorStatus.Active,
    });

    const expectedWhere = {
      OR: [
        { sectorName: { contains: 'Pem', mode: 'insensitive' } },
        { description: { contains: 'Pem', mode: 'insensitive' } },
      ],
      status: SectorStatus.Active,
    };

    expect(prisma.sector.findMany).toHaveBeenCalledWith({
      where: expectedWhere,
      skip: 5,
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {},
    });
    expect(result.pagination).toEqual({
      total: 12,
      page: 2,
      limit: 5,
      totalPages: 3,
      hasNextPage: true,
      hasPreviousPage: true,
    });
  });

  it('create, findById, update, dan delete memanggil prisma.sector', async () => {
    prisma.sector.create.mockResolvedValue({ sectorId: 1 });
    prisma.sector.findUnique.mockResolvedValue({ sectorId: 1, children: [] });
    prisma.sector.update.mockResolvedValue({ sectorId: 1 });
    prisma.sector.delete.mockResolvedValue({ sectorId: 1 });

    await repository.create({ sectorName: 'Permukiman' } as never);
    await expect(repository.findById(1)).resolves.toMatchObject({ sectorId: 1 });
    await repository.update(1, { sectorName: 'Baru' });
    await repository.delete(1);

    expect(prisma.sector.findUnique).toHaveBeenCalledWith({
      where: { sectorId: 1 },
      include: { children: true },
    });
    expect(prisma.sector.update).toHaveBeenCalledWith({
      where: { sectorId: 1 },
      data: { sectorName: 'Baru' },
    });
    expect(prisma.sector.delete).toHaveBeenCalledWith({
      where: { sectorId: 1 },
    });
  });
});
