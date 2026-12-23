import { Test } from '@nestjs/testing';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { MasterAreaRegencyRepository } from './master-area-regency.repository.js';

describe('MasterAreaRegencyRepository', () => {
  const prisma = {
    masterAreaRegency: {
      create: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    masterAreaProvince: {
      count: vi.fn(),
    },
  };

  let repository: MasterAreaRegencyRepository;

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        MasterAreaRegencyRepository,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    repository = moduleRef.get(MasterAreaRegencyRepository);
  });

  it('findAll memfilter provinceId dan search', async () => {
    prisma.masterAreaRegency.findMany.mockResolvedValue([
      { id: '32.03', provinceId: '32', name: 'Kabupaten Cianjur' },
    ]);
    prisma.masterAreaRegency.count.mockResolvedValue(1);

    const result = await repository.findAll({
      provinceId: '32',
      search: 'Cianjur',
      page: 1,
      limit: 5,
    });

    expect(prisma.masterAreaRegency.findMany).toHaveBeenCalledWith({
      where: {
        provinceId: '32',
        name: { contains: 'Cianjur', mode: 'insensitive' },
      },
      skip: 0,
      take: 5,
      orderBy: { name: 'asc' },
    });
    expect(result.pagination.limit).toBe(5);
  });

  it('existsProvince mengecek count provinsi', async () => {
    prisma.masterAreaProvince.count
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(0);

    await expect(repository.existsProvince('32')).resolves.toBe(true);
    await expect(repository.existsProvince('99')).resolves.toBe(false);
  });

  it('create, findById, update, dan delete memanggil prisma.masterAreaRegency', async () => {
    prisma.masterAreaRegency.create.mockResolvedValue({ id: '32.03' });
    prisma.masterAreaRegency.findUnique.mockResolvedValue({ id: '32.03' });
    prisma.masterAreaRegency.update.mockResolvedValue({ id: '32.03' });
    prisma.masterAreaRegency.delete.mockResolvedValue({ id: '32.03' });

    await repository.create({ id: '32.03', provinceId: '32', name: 'Cianjur' });
    await repository.findById('32.03');
    await repository.update('32.03', { name: 'Baru' });
    await repository.delete('32.03');

    expect(prisma.masterAreaRegency.findUnique).toHaveBeenCalledWith({
      where: { id: '32.03' },
      include: { districts: true },
    });
    expect(prisma.masterAreaRegency.delete).toHaveBeenCalledWith({
      where: { id: '32.03' },
    });
  });
});
