import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { JwtPayload } from '../../common/interfaces/jwt-payload.interface.js';
import { ActivityHistoryService } from '../activity-history/activity-history.service.js';
import { MasterAreaProvinceService } from './master-area-province.service.js';
import { MasterAreaProvinceRepository } from './repositories/master-area-province.repository.js';

describe('MasterAreaProvinceService', () => {
  const repository = {
    findById: vi.fn(),
    create: vi.fn(),
    findAll: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };

  const activityHistoryService = {
    record: vi.fn(),
  };

  let service: MasterAreaProvinceService;
  const adminUser: JwtPayload = {
    sub: 1,
    email: 'admin@sipantas.id',
    userType: 'admin',
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        MasterAreaProvinceService,
        { provide: MasterAreaProvinceRepository, useValue: repository },
        { provide: ActivityHistoryService, useValue: activityHistoryService },
      ],
    }).compile();

    service = moduleRef.get(MasterAreaProvinceService);
  });

  it('melempar ConflictException saat create jika ID provinsi sudah ada', async () => {
    repository.findById.mockResolvedValue({ id: '32', name: 'Jawa Barat' });

    await expect(
      service.create({ id: '32', name: 'Jawa Barat' }, adminUser),
    ).rejects.toThrow(ConflictException);
  });

  it('membuat provinsi baru dan mencatat aktivitas', async () => {
    repository.findById.mockResolvedValue(null);
    repository.create.mockResolvedValue({ id: '32', name: 'Jawa Barat' });

    const result = await service.create(
      { id: '32', name: 'Jawa Barat' },
      adminUser,
    );

    expect(activityHistoryService.record).toHaveBeenCalledWith({
      idAdmin: 1,
      module: 'Master Area - Province',
      activity: "Created province '32'",
    });
    expect(result).toEqual({ id: '32', name: 'Jawa Barat' });
  });

  it('findAll, findOne, update, dan remove berfungsi dengan validasi 404', async () => {
    repository.findAll.mockResolvedValue({ data: [] });
    await expect(service.findAll({})).resolves.toEqual({ data: [] });

    repository.findById.mockResolvedValueOnce(null);
    await expect(service.findOne('99')).rejects.toThrow(NotFoundException);

    repository.findById.mockResolvedValue({ id: '32', name: 'Jawa Barat' });
    repository.update.mockResolvedValue({ id: '32', name: 'JABAR' });
    repository.delete.mockResolvedValue({ id: '32' });

    await expect(
      service.update('32', { name: 'JABAR' }, adminUser),
    ).resolves.toEqual({ id: '32', name: 'JABAR' });
    await expect(service.remove('32', adminUser)).resolves.toEqual({
      id: '32',
    });
    expect(activityHistoryService.record).toHaveBeenCalledTimes(2);
  });
});
