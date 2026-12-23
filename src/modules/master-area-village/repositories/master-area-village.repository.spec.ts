import { Test } from '@nestjs/testing';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { MasterAreaVillageRepository } from './master-area-village.repository.js';

describe('MasterAreaVillageRepository', () => {
  const prisma = {
    masterAreaVillage: {
      create: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    masterAreaDistrict: {
      count: vi.fn(),
    },
  };

  let repository: MasterAreaVillageRepository;

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        MasterAreaVillageRepository,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    repository = moduleRef.get(MasterAreaVillageRepository);
  });

  it('findAll memfilter regencyId, provinceId, search dan meratakan districtName/regencyName', async () => {
    prisma.masterAreaVillage.findMany.mockResolvedValue([
      {
        id: '32.03.01.1001',
        districtId: '32.03.01',
        name: 'Sukamanah',
        district: {
          name: 'Cianjur',
          regency: { name: 'Kabupaten Cianjur' },
        },
      },
    ]);
    prisma.masterAreaVillage.count.mockResolvedValue(1);

    const result = await repository.findAll({
      regencyId: '32.03',
      provinceId: '32',
      search: 'Suka',
    });

    expect(prisma.masterAreaVillage.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          district: {
            regencyId: '32.03',
            regency: { provinceId: '32' },
          },
          name: { contains: 'Suka', mode: 'insensitive' },
        },
      }),
    );
    expect(result.data[0]).toEqual({
      id: '32.03.01.1001',
      districtId: '32.03.01',
      name: 'Sukamanah',
      districtName: 'Cianjur',
      regencyName: 'Kabupaten Cianjur',
    });
  });

  it('existsDistrict mengecek keberadaan kecamatan', async () => {
    prisma.masterAreaDistrict.count
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(0);

    await expect(repository.existsDistrict('32.03.01')).resolves.toBe(true);
    await expect(repository.existsDistrict('99.99.99')).resolves.toBe(false);
  });

  it('create, findById, update, dan delete memanggil prisma.masterAreaVillage', async () => {
    prisma.masterAreaVillage.create.mockResolvedValue({
      id: '32.03.01.1001',
    });
    prisma.masterAreaVillage.findUnique.mockResolvedValue({
      id: '32.03.01.1001',
    });
    prisma.masterAreaVillage.update.mockResolvedValue({
      id: '32.03.01.1001',
    });
    prisma.masterAreaVillage.delete.mockResolvedValue({
      id: '32.03.01.1001',
    });

    await repository.create({
      id: '32.03.01.1001',
      districtId: '32.03.01',
      name: 'Sukamanah',
    });
    await repository.findById('32.03.01.1001');
    await repository.update('32.03.01.1001', { name: 'Baru' });
    await repository.delete('32.03.01.1001');

    expect(prisma.masterAreaVillage.create).toHaveBeenCalledWith({
      data: { id: '32.03.01.1001', districtId: '32.03.01', name: 'Sukamanah' },
      include: { district: true },
    });
    expect(prisma.masterAreaVillage.delete).toHaveBeenCalledWith({
      where: { id: '32.03.01.1001' },
    });
  });
});
