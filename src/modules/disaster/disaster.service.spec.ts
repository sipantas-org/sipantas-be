import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DisasterStatus } from '../../generated/prisma/enums.js';
import type { JwtPayload } from '../../common/interfaces/jwt-payload.interface.js';
import { ActivityHistoryService } from '../activity-history/activity-history.service.js';
import { DisasterService } from './disaster.service.js';
import { DisasterRepository } from './repositories/disaster.repository.js';

describe('DisasterService', () => {
  const disasterRepository = {
    countByDateRange: vi.fn(),
    create: vi.fn(),
    findAll: vi.fn(),
    findById: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };

  const activityHistoryService = {
    record: vi.fn(),
  };

  let service: DisasterService;
  const adminUser: JwtPayload = {
    sub: 1,
    email: 'admin@sipantas.id',
    userType: 'admin',
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        DisasterService,
        { provide: DisasterRepository, useValue: disasterRepository },
        { provide: ActivityHistoryService, useValue: activityHistoryService },
      ],
    }).compile();

    service = moduleRef.get(DisasterService);
  });

  it('membuat bencana baru dengan kode urut BNCYYYYMM-XXX dan mencatat aktivitas', async () => {
    disasterRepository.countByDateRange.mockResolvedValue(4);
    disasterRepository.create.mockResolvedValue({
      disasterId: 12,
      disasterCode: 'BNC202610-005',
      disasterName: 'Banjir Bandang',
      disasterCategory: 'Banjir',
      disasterStatus: DisasterStatus.Active,
      provinceId: '32',
      regencyId: '32.03',
      province: { name: 'Jawa Barat' },
      regency: { name: 'Kabupaten Cianjur' },
      description: 'Banjir melanda wilayah utara',
      disasterDate: new Date('2026-10-01T00:00:00.000Z'),
      createdAt: new Date('2026-10-02T01:00:00.000Z'),
      updatedAt: new Date('2026-10-02T01:00:00.000Z'),
    });

    const result = await service.create(
      {
        disasterName: 'Banjir Bandang',
        disasterCategory: 'Banjir',
        disasterStatus: DisasterStatus.Active,
        disasterDate: '2026-10',
        provinceId: '32',
        regencyId: '32.03',
        description: 'Banjir melanda wilayah utara',
      },
      adminUser,
    );

    expect(disasterRepository.countByDateRange).toHaveBeenCalledWith(
      new Date('2026-10-01T00:00:00.000Z'),
      new Date('2026-11-01T00:00:00.000Z'),
    );
    expect(disasterRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        disasterCode: 'BNC202610-005',
        disasterDate: new Date('2026-10-01T00:00:00.000Z'),
      }),
    );
    expect(activityHistoryService.record).toHaveBeenCalledWith({
      idAdmin: 1,
      relationId: 12,
      module: 'Master Data - Disaster',
      activity: "Created disaster 'BNC202610-005'",
    });
    expect(result).toMatchObject({
      disasterId: 12,
      disasterCode: 'BNC202610-005',
      disasterDate: '2026-10',
      provinceName: 'Jawa Barat',
      regencyName: 'Kabupaten Cianjur',
    });
  });

  it('findAll dan findOne mengembalikan data atau melempar NotFoundException', async () => {
    disasterRepository.findAll.mockResolvedValue({ data: [], pagination: {} });
    await expect(service.findAll({})).resolves.toEqual({
      data: [],
      pagination: {},
    });

    disasterRepository.findById.mockResolvedValue(null);
    await expect(service.findOne(99)).rejects.toThrow(
      new NotFoundException('Data not found'),
    );
  });

  it('update mengubah tanggal bencana bila diberikan dan mencatat aktivitas', async () => {
    disasterRepository.findById.mockResolvedValue({ disasterId: 12 });
    disasterRepository.update.mockResolvedValue({
      disasterId: 12,
      disasterCode: 'BNC202610-005',
      disasterName: 'Gempa Bumi',
      disasterDate: new Date('2026-11-01T00:00:00.000Z'),
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const result = await service.update(
      12,
      { disasterName: 'Gempa Bumi', disasterDate: '2026-11' },
      adminUser,
    );

    expect(disasterRepository.update).toHaveBeenCalledWith(12, {
      disasterName: 'Gempa Bumi',
      disasterDate: new Date('2026-11-01T00:00:00.000Z'),
    });
    expect(activityHistoryService.record).toHaveBeenCalledWith({
      idAdmin: 1,
      relationId: 12,
      module: 'Master Data - Disaster',
      activity: 'Updated disaster',
    });
    expect(result.disasterDate).toBe('2026-11');
  });

  it('remove menghapus bencana dan mencatat aktivitas', async () => {
    disasterRepository.findById.mockResolvedValue({ disasterId: 12 });
    disasterRepository.delete.mockResolvedValue({ disasterId: 12 });

    await expect(service.remove(12, adminUser)).resolves.toEqual({
      disasterId: 12,
    });
    expect(activityHistoryService.record).toHaveBeenCalledWith({
      idAdmin: 1,
      relationId: 12,
      module: 'Master Data - Disaster',
      activity: 'Deleted disaster',
    });
  });
});
