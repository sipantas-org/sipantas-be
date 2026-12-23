import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { JwtPayload } from '../../common/interfaces/jwt-payload.interface.js';
import { ActivityHistoryService } from '../activity-history/activity-history.service.js';
import { MasterAreaVillageService } from './master-area-village.service.js';
import { MasterAreaVillageRepository } from './repositories/master-area-village.repository.js';

describe('MasterAreaVillageService', () => {
  const repository = {
    findById: vi.fn(),
    existsDistrict: vi.fn(),
    create: vi.fn(),
    findAll: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };

  const activityHistoryService = {
    record: vi.fn(),
  };

  let service: MasterAreaVillageService;
  const adminUser: JwtPayload = {
    sub: 1,
    email: 'admin@sipantas.id',
    userType: 'admin',
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        MasterAreaVillageService,
        { provide: MasterAreaVillageRepository, useValue: repository },
        { provide: ActivityHistoryService, useValue: activityHistoryService },
      ],
    }).compile();

    service = moduleRef.get(MasterAreaVillageService);
  });

  it('melempar ConflictException jika ID kelurahan/desa sudah ada', async () => {
    repository.findById.mockResolvedValue({ id: '32.03.01.1001' });

    await expect(
      service.create(
        { id: '32.03.01.1001', districtId: '32.03.01', name: 'Sukamanah' },
        adminUser,
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('melempar BadRequestException jika district tidak ditemukan', async () => {
    repository.findById.mockResolvedValue(null);
    repository.existsDistrict.mockResolvedValue(false);

    await expect(
      service.create(
        { id: '32.03.01.1001', districtId: '99.99.99', name: 'Sukamanah' },
        adminUser,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('membuat kelurahan/desa baru dan mencatat aktivitas', async () => {
    repository.findById.mockResolvedValue(null);
    repository.existsDistrict.mockResolvedValue(true);
    repository.create.mockResolvedValue({
      id: '32.03.01.1001',
      districtId: '32.03.01',
      name: 'Sukamanah',
    });

    const result = await service.create(
      { id: '32.03.01.1001', districtId: '32.03.01', name: 'Sukamanah' },
      adminUser,
    );

    expect(activityHistoryService.record).toHaveBeenCalledWith({
      idAdmin: 1,
      module: 'Master Area - Village',
      activity: "Created village '32.03.01.1001'",
    });
    expect(result).toMatchObject({ id: '32.03.01.1001' });
  });

  it('findAll, findOne, update, dan remove berfungsi dengan validasi 404', async () => {
    repository.findAll.mockResolvedValue({ data: [] });
    await expect(service.findAll({})).resolves.toEqual({ data: [] });

    repository.findById.mockResolvedValueOnce(null);
    await expect(service.findOne('99.99.99.9999')).rejects.toThrow(
      NotFoundException,
    );

    repository.findById.mockResolvedValue({ id: '32.03.01.1001' });
    repository.update.mockResolvedValue({
      id: '32.03.01.1001',
      name: 'Sukamanah Baru',
    });
    repository.delete.mockResolvedValue({ id: '32.03.01.1001' });

    await expect(
      service.update('32.03.01.1001', { name: 'Sukamanah Baru' }, adminUser),
    ).resolves.toEqual({ id: '32.03.01.1001', name: 'Sukamanah Baru' });
    await expect(
      service.remove('32.03.01.1001', adminUser),
    ).resolves.toEqual({ id: '32.03.01.1001' });
    expect(activityHistoryService.record).toHaveBeenCalledTimes(2);
  });
});
