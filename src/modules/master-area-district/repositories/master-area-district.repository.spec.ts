import { Test } from '@nestjs/testing';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { MasterAreaDistrictRepository } from './master-area-district.repository.js';

describe('MasterAreaDistrictRepository', () => {
  const prisma = {
    masterAreaDistrict: {
      create: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    masterAreaRegency: {
      count: vi.fn(),
    },
  };

  let repository: MasterAreaDistrictRepository;

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        MasterAreaDistrictRepository,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    repository = moduleRef.get(MasterAreaDistrictRepository);
  });

  it('findAll memfilter provinceId melalui relasi regency dan meratakan regencyName/provinceName', async () => {
    prisma.masterAreaDistrict.findMany.mockResolvedValue([
      {
        id: '32.03.01',
        regencyId: '32.03',
        name: 'Cianjur',
        regency: {
          name: 'Kabupaten Cianjur',
          province: { name: 'Jawa Barat' },
        },
      },
    ]);
    prisma.masterAreaDistrict.count.mockResolvedValue(1);

    const result = await repository.findAll({
      provinceId: '32',
      search: 'Cian',
    });

    expect(prisma.masterAreaDistrict.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          regency: { provinceId: '32' },
          name: { contains: 'Cian', mode: 'insensitive' },
        },
      }),
    );
    expect(result.data[0]).toEqual({
      id: '32.03.01',
      regencyId: '32.03',
      name: 'Cianjur',
      regencyName: 'Kabupaten Cianjur',
      provinceName: 'Jawa Barat',
    });
  });

  it('existsRegency mengecek keberadaan kabupaten/kota', async () => {
    prisma.masterAreaRegency.count
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(0);

    await expect(repository.existsRegency('32.03')).resolves.toBe(true);
    await expect(repository.existsRegency('99.99')).resolves.toBe(false);
  });

  it('create, findById, update, dan delete memanggil prisma.masterAreaDistrict', async () => {
    prisma.masterAreaDistrict.create.mockResolvedValue({ id: '32.03.01' });
    prisma.masterAreaDistrict.findUnique.mockResolvedValue({ id: '32.03.01' });
    prisma.masterAreaDistrict.update.mockResolvedValue({ id: '32.03.01' });
    prisma.masterAreaDistrict.delete.mockResolvedValue({ id: '32.03.01' });

    await repository.create({
      id: '32.03.01',
      regencyId: '32.03',
      name: 'Cianjur',
    });
    await repository.findById('32.03.01');
    await repository.update('32.03.01', { name: 'Baru' });
    await repository.delete('32.03.01');

    expect(prisma.masterAreaDistrict.create).toHaveBeenCalledWith({
      data: { id: '32.03.01', regencyId: '32.03', name: 'Cianjur' },
      include: { regency: true },
    });
    expect(prisma.masterAreaDistrict.delete).toHaveBeenCalledWith({
      where: { id: '32.03.01' },
    });
  });
});
