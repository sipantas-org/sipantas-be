import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { JwtPayload } from '../../common/interfaces/jwt-payload.interface.js';
import { ActivityHistoryService } from '../activity-history/activity-history.service.js';
import { HousingDamageAssessmentService } from './housing-damage-assessment.service.js';
import { HousingDamageAssessmentRepository } from './repositories/housing-damage-assessment.repository.js';

describe('HousingDamageAssessmentService', () => {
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

  let service: HousingDamageAssessmentService;
  const adminUser: JwtPayload = {
    sub: 1,
    email: 'admin@sipantas.id',
    userType: 'admin',
  };

  const baseRow = {
    housingDamageAssessmentId: 7,
    housingAssessmentPartId: 2,
    housingAssessmentPart: { partName: 'Dinding' },
    surveyOrderNumber: 1,
    surveyDamageQuestion: 'Keretakan dinding?',
    surveyScoring: [{ total: 3, score: 15 }],
    Status: 'Active',
    createdAt: new Date('2026-10-12T02:00:00.000Z'),
    updatedAt: new Date('2026-10-12T02:00:00.000Z'),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        HousingDamageAssessmentService,
        { provide: HousingDamageAssessmentRepository, useValue: repository },
        { provide: ActivityHistoryService, useValue: activityHistoryService },
      ],
    }).compile();

    service = moduleRef.get(HousingDamageAssessmentService);
  });

  it('create memetakan DTO ke repository, mencatat aktivitas, dan mengembalikan response DTO', async () => {
    repository.create.mockResolvedValue(baseRow);

    const result = await service.create(
      {
        idHousingAssessmentPart: 2,
        surveyOrderNumber: 1,
        surveyDamageQuestion: 'Keretakan dinding?',
        surveyScoring: [{ total: 3, score: 15 }],
        status: 'Active' as never,
      },
      adminUser,
    );

    expect(repository.create).toHaveBeenCalledWith({
      housingAssessmentPartId: 2,
      surveyOrderNumber: 1,
      surveyDamageQuestion: 'Keretakan dinding?',
      surveyScoring: [{ total: 3, score: 15 }],
      housingDamageAssessmentStatus: 'Active',
    });
    expect(activityHistoryService.record).toHaveBeenCalledWith({
      idAdmin: 1,
      relationId: 7,
      module: 'Master Data - Housing Damage Assessment',
      activity: 'Created housing damage assessment',
    });
    expect(result).toMatchObject({
      id: 7,
      idHousingAssessmentPart: 2,
      housingAssessmentPartName: 'Dinding',
      status: 'Active',
    });
  });

  it('findAll dan findOne mengembalikan data atau melempar NotFoundException', async () => {
    repository.findAll.mockResolvedValue({ data: [], pagination: {} });
    await expect(service.findAll({})).resolves.toEqual({
      data: [],
      pagination: {},
    });

    repository.findById.mockResolvedValue(null);
    await expect(service.findOne(99)).rejects.toThrow(
      new NotFoundException('Data not found'),
    );
  });

  it('update dan remove memastikan record ada dan mencatat aktivitas', async () => {
    repository.findById.mockResolvedValue(baseRow);
    repository.update.mockResolvedValue({ ...baseRow, Status: 'Inactive' });
    repository.delete.mockResolvedValue(baseRow);

    const updated = await service.update(
      7,
      { status: 'Inactive' as never },
      adminUser,
    );
    expect(updated.status).toBe('Inactive');

    const deleted = await service.remove(7, adminUser);
    expect(deleted.id).toBe(7);
    expect(activityHistoryService.record).toHaveBeenCalledTimes(2);
  });
});
