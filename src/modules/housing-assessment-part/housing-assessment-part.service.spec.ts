import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { JwtPayload } from '../../common/interfaces/jwt-payload.interface.js';
import { ActivityHistoryService } from '../activity-history/activity-history.service.js';
import { HousingAssessmentPartService } from './housing-assessment-part.service.js';
import { HousingAssessmentPartRepository } from './repositories/housing-assessment-part.repository.js';

describe('HousingAssessmentPartService', () => {
  const repository = {
    create: vi.fn(),
    findAll: vi.fn(),
    findById: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };

  const activityHistoryService = {
    record: vi.fn(),
  };

  let service: HousingAssessmentPartService;
  const adminUser: JwtPayload = {
    sub: 1,
    email: 'admin@sipantas.id',
    userType: 'admin',
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        HousingAssessmentPartService,
        { provide: HousingAssessmentPartRepository, useValue: repository },
        { provide: ActivityHistoryService, useValue: activityHistoryService },
      ],
    }).compile();

    service = moduleRef.get(HousingAssessmentPartService);
  });

  it('create menyimpan bagian penilaian rumah dan mencatat aktivitas', async () => {
    repository.create.mockResolvedValue({
      housingAssessmentPartId: 4,
      partName: 'Pondasi/Sloof',
    });

    const result = await service.create(
      { partName: 'Pondasi/Sloof' } as never,
      adminUser,
    );

    expect(activityHistoryService.record).toHaveBeenCalledWith({
      idAdmin: 1,
      relationId: 4,
      module: 'Master Data - Housing Assessment Part',
      activity: 'Created housing assessment part',
    });
    expect(result).toEqual({
      housingAssessmentPartId: 4,
      partName: 'Pondasi/Sloof',
    });
  });

  it('findAll dan findOne mengembalikan data atau melempar NotFoundException', async () => {
    repository.findAll.mockResolvedValue({ data: [], pagination: {} });
    await expect(service.findAll({})).resolves.toEqual({
      data: [],
      pagination: {},
    });

    repository.findById.mockResolvedValue(null);
    await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
  });

  it('update dan remove memvalidasi keberadaan data dan mencatat aktivitas', async () => {
    repository.findById.mockResolvedValue({ housingAssessmentPartId: 4 });
    repository.update.mockResolvedValue({
      housingAssessmentPartId: 4,
      partName: 'Atap',
    });
    repository.delete.mockResolvedValue({ housingAssessmentPartId: 4 });

    await expect(
      service.update(4, { partName: 'Atap' }, adminUser),
    ).resolves.toEqual({ housingAssessmentPartId: 4, partName: 'Atap' });
    await expect(service.remove(4, adminUser)).resolves.toEqual({
      housingAssessmentPartId: 4,
    });
    expect(activityHistoryService.record).toHaveBeenCalledTimes(2);
  });
});
