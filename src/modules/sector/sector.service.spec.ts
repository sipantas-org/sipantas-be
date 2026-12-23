import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { JwtPayload } from '../../common/interfaces/jwt-payload.interface.js';
import { ActivityHistoryService } from '../activity-history/activity-history.service.js';
import { SectorRepository } from './repositories/sector.repository.js';
import { SectorService } from './sector.service.js';

describe('SectorService', () => {
  const sectorRepository = {
    create: vi.fn(),
    findAll: vi.fn(),
    findById: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };

  const activityHistoryService = {
    record: vi.fn(),
  };

  let service: SectorService;
  const adminUser: JwtPayload = {
    sub: 1,
    email: 'admin@sipantas.id',
    userType: 'admin',
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        SectorService,
        { provide: SectorRepository, useValue: sectorRepository },
        { provide: ActivityHistoryService, useValue: activityHistoryService },
      ],
    }).compile();

    service = moduleRef.get(SectorService);
  });

  it('membuat sektor baru dengan parent top-level yang valid dan mencatat aktivitas', async () => {
    sectorRepository.findById.mockResolvedValue({
      sectorId: 1,
      parentId: null,
    });
    sectorRepository.create.mockResolvedValue({
      sectorId: 5,
      sectorName: 'Rumah Tinggal',
      parentId: 1,
    });

    const result = await service.create(
      { sectorName: 'Rumah Tinggal', parentId: 1 } as never,
      adminUser,
    );

    expect(activityHistoryService.record).toHaveBeenCalledWith({
      idAdmin: 1,
      relationId: 5,
      module: 'Master Data - Sector',
      activity: 'Created sector',
    });
    expect(result).toMatchObject({ sectorId: 5 });
  });

  it('menolak parent yang juga merupakan sub-kategori (parentId !== null)', async () => {
    sectorRepository.findById.mockResolvedValue({
      sectorId: 2,
      parentId: 1,
    });

    await expect(
      service.create({ sectorName: 'Cucu', parentId: 2 } as never, adminUser),
    ).rejects.toThrow(BadRequestException);
  });

  it('menolak update jika sektor dijadikan parent dirinya sendiri', async () => {
    sectorRepository.findById.mockResolvedValue({
      sectorId: 3,
      parentId: null,
    });

    await expect(
      service.update(3, { parentId: 3 }, adminUser),
    ).rejects.toThrow(
      new BadRequestException('A sector cannot be its own parent'),
    );
  });

  it('findAll, findOne, update, dan remove bekerja sesuai alur', async () => {
    sectorRepository.findAll.mockResolvedValue({ data: [], pagination: {} });
    await expect(service.findAll({})).resolves.toEqual({
      data: [],
      pagination: {},
    });

    sectorRepository.findById.mockResolvedValueOnce(null);
    await expect(service.findOne(99)).rejects.toThrow(NotFoundException);

    sectorRepository.findById.mockResolvedValue({ sectorId: 3, parentId: null });
    sectorRepository.update.mockResolvedValue({
      sectorId: 3,
      sectorName: 'Infrastruktur',
    });
    sectorRepository.delete.mockResolvedValue({ sectorId: 3 });

    await expect(
      service.update(3, { sectorName: 'Infrastruktur' } as never, adminUser),
    ).resolves.toEqual({ sectorId: 3, sectorName: 'Infrastruktur' });
    await expect(service.remove(3, adminUser)).resolves.toEqual({
      sectorId: 3,
    });
    expect(activityHistoryService.record).toHaveBeenCalledTimes(2);
  });
});
