import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { JwtPayload } from '../../common/interfaces/jwt-payload.interface.js';
import { ActivityHistoryService } from '../activity-history/activity-history.service.js';
import { MasterAreaRegencyService } from './master-area-regency.service.js';
import { MasterAreaRegencyRepository } from './repositories/master-area-regency.repository.js';

describe('MasterAreaRegencyService', () => {
  const repository = {
    findById: vi.fn(),
    existsProvince: vi.fn(),
    create: vi.fn(),
    findAll: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };

  const activityHistoryService = {
    record: vi.fn(),
  };

  let service: MasterAreaRegencyService;
  const adminUser: JwtPayload = {
    sub: 1,
    email: 'admin@sipantas.id',
    userType: 'admin',
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        MasterAreaRegencyService,
        { provide: MasterAreaRegencyRepository, useValue: repository },
        { provide: ActivityHistoryService, useValue: activityHistoryService },
      ],
    }).compile();

    service = moduleRef.get(MasterAreaRegencyService);
  });

  it('melempar ConflictException jika ID kabupaten/kota sudah ada', async () => {
    repository.findById.mockResolvedValue({ id: '32.03' });

    await expect(
      service.create(
        { id: '32.03', provinceId: '32', name: 'Cianjur' },
        adminUser,
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('melempar BadRequestException jika provinsi tidak ditemukan', async () => {
    repository.findById.mockResolvedValue(null);
    repository.existsProvince.mockResolvedValue(false);

    await expect(
      service.create(
        { id: '32.03', provinceId: '99', name: 'Cianjur' },
        adminUser,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('membuat kabupaten/kota baru dan mencatat aktivitas', async () => {
    repository.findById.mockResolvedValue(null);
    repository.existsProvince.mockResolvedValue(true);
    repository.create.mockResolvedValue({
      id: '32.03',
      provinceId: '32',
      name: 'Kabupaten Cianjur',
    });

    const result = await service.create(
      { id: '32.03', provinceId: '32', name: 'Kabupaten Cianjur' },
      adminUser,
    );

    expect(activityHistoryService.record).toHaveBeenCalledWith({
      idAdmin: 1,
      module: 'Master Area - Regency',
      activity: "Created regency '32.03'",
    });
    expect(result).toMatchObject({ id: '32.03' });
  });

  it('findAll, findOne, update, dan remove berfungsi dengan validasi 404', async () => {
    repository.findAll.mockResolvedValue({ data: [] });
    await expect(service.findAll({})).resolves.toEqual({ data: [] });

    repository.findById.mockResolvedValueOnce(null);
    await expect(service.findOne('99.99')).rejects.toThrow(NotFoundException);

    repository.findById.mockResolvedValue({ id: '32.03' });
    repository.update.mockResolvedValue({ id: '32.03', name: 'Cianjur Baru' });
    repository.delete.mockResolvedValue({ id: '32.03' });

    await expect(
      service.update('32.03', { name: 'Cianjur Baru' }, adminUser),
    ).resolves.toEqual({ id: '32.03', name: 'Cianjur Baru' });
    await expect(service.remove('32.03', adminUser)).resolves.toEqual({
      id: '32.03',
    });
    expect(activityHistoryService.record).toHaveBeenCalledTimes(2);
  });
});
