import { Test } from '@nestjs/testing';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { MasterAreaProvinceRepository } from './master-area-province.repository.js';

describe('MasterAreaProvinceRepository', () => {
  const prisma = {
    masterAreaProvince: {
      create: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };

  let repository: MasterAreaProvinceRepository;

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        MasterAreaProvinceRepository,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    repository = moduleRef.get(MasterAreaProvinceRepository);
  });

  it('findAll memfilter search dan mengurutkan berdasarkan name asc secara default', async () => {
    prisma.masterAreaProvince.findMany.mockResolvedValue([
      { id: '32', name: 'Jawa Barat' },
    ]);
    prisma.masterAreaProvince.count.mockResolvedValue(1);

    const result = await repository.findAll({ search: 'Jawa' });

    expect(prisma.masterAreaProvince.findMany).toHaveBeenCalledWith({
      where: { name: { contains: 'Jawa', mode: 'insensitive' } },
      skip: 0,
      take: 10,
      orderBy: { name: 'asc' },
    });
    expect(result.data).toHaveLength(1);
    expect(result.pagination.total).toBe(1);
  });

  it('create, findById, update, dan delete memanggil prisma.masterAreaProvince', async () => {
    prisma.masterAreaProvince.create.mockResolvedValue({ id: '32' });
    prisma.masterAreaProvince.findUnique.mockResolvedValue({ id: '32', regencies: [] });
    prisma.masterAreaProvince.update.mockResolvedValue({ id: '32' });
    prisma.masterAreaProvince.delete.mockResolvedValue({ id: '32' });

    await repository.create({ id: '32', name: 'Jawa Barat' });
    await repository.findById('32');
    await repository.update('32', { name: 'JABAR' });
    await repository.delete('32');

    expect(prisma.masterAreaProvince.findUnique).toHaveBeenCalledWith({
      where: { id: '32' },
      include: { regencies: true },
    });
    expect(prisma.masterAreaProvince.update).toHaveBeenCalledWith({
      where: { id: '32' },
      data: { name: 'JABAR' },
    });
    expect(prisma.masterAreaProvince.delete).toHaveBeenCalledWith({
      where: { id: '32' },
    });
  });
});
