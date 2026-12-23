import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { JwtPayload } from '../../common/interfaces/jwt-payload.interface.js';
import { ActivityHistoryService } from '../activity-history/activity-history.service.js';
import { MasterAreaDistrictService } from './master-area-district.service.js';
import { MasterAreaDistrictRepository } from './repositories/master-area-district.repository.js';

describe('MasterAreaDistrictService', () => {
  const repository = {
    findById: vi.fn(),
    existsRegency: vi.fn(),
    create: vi.fn(),
    findAll: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };

  const activityHistoryService = {
    record: vi.fn(),
  };

  let service: MasterAreaDistrictService;
  const adminUser: JwtPayload = {
    sub: 1,
    email: 'admin@sipantas.id',
    userType: 'admin',
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        MasterAreaDistrictService,
        { provide: MasterAreaDistrictRepository, useValue: repository },
        { provide: ActivityHistoryService, useValue: activityHistoryService },
      ],
    }).compile();

    service = moduleRef.get(MasterAreaDistrictService);
  });

  it('melempar ConflictException jika ID kecamatan sudah ada', async () => {
    repository.findById.mockResolvedValue({ id: '32.03.01' });

    await expect(
      service.create(
        { id: '32.03.01', regencyId: '32.03', name: 'Cianjur' },
        adminUser,
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('melempar BadRequestException jika regency tidak ditemukan', async () => {
    repository.findById.mockResolvedValue(null);
    repository.existsRegency.mockResolvedValue(false);

    await expect(
      service.create(
        { id: '32.03.01', regencyId: '99.99', name: 'Cianjur' },
        adminUser,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('membuat kecamatan baru dan mencatat aktivitas', async () => {
    repository.findById.mockResolvedValue(null);
    repository.existsRegency.mockResolvedValue(true);
    repository.create.mockResolvedValue({
      id: '32.03.01',
      regencyId: '32.03',
      name: 'Cianjur',
    });

    const result = await service.create(
      { id: '32.03.01', regencyId: '32.03', name: 'Cianjur' },
      adminUser,
    );

    expect(activityHistoryService.record).toHaveBeenCalledWith({
      idAdmin: 1,
      module: 'Master Area - District',
      activity: "Created district '32.03.01'",
    });
    expect(result).toMatchObject({ id: '32.03.01' });
  });

  it('findAll, findOne, update, dan remove berfungsi dengan validasi 404', async () => {
    repository.findAll.mockResolvedValue({ data: [] });
    await expect(service.findAll({})).resolves.toEqual({ data: [] });

    repository.findById.mockResolvedValueOnce(null);
    await expect(service.findOne('99.99.99')).rejects.toThrow(
      NotFoundException,
    );

    repository.findById.mockResolvedValue({ id: '32.03.01' });
    repository.update.mockResolvedValue({ id: '32.03.01', name: 'Baru' });
    repository.delete.mockResolvedValue({ id: '32.03.01' });

    await expect(
      service.update('32.03.01', { name: 'Baru' }, adminUser),
    ).resolves.toEqual({ id: '32.03.01', name: 'Baru' });
    await expect(service.remove('32.03.01', adminUser)).resolves.toEqual({
      id: '32.03.01',
    });
    expect(activityHistoryService.record).toHaveBeenCalledTimes(2);
  });
});
