import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { JwtPayload } from '../../common/interfaces/jwt-payload.interface.js';
import { ActivityHistoryService } from '../activity-history/activity-history.service.js';
import { LossAssessmentService } from './loss-assessment.service.js';
import { LossAssessmentRepository } from './repositories/loss-assessment.repository.js';

describe('LossAssessmentService', () => {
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

  let service: LossAssessmentService;
  const adminUser: JwtPayload = {
    sub: 1,
    email: 'admin@sipantas.id',
    userType: 'admin',
  };

  const baseRow = {
    lossAssessmentId: 3,
    typeOfLoss: 'additional_cost',
    surveyLossQuestion: 'Biaya sewa tempat tinggal sementara?',
    Status: 'Active',
    createdAt: new Date('2026-10-12T02:00:00.000Z'),
    updatedAt: new Date('2026-10-12T02:00:00.000Z'),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        LossAssessmentService,
        { provide: LossAssessmentRepository, useValue: repository },
        { provide: ActivityHistoryService, useValue: activityHistoryService },
      ],
    }).compile();

    service = moduleRef.get(LossAssessmentService);
  });

  it('create menyimpan penilaian kerugian, mencatat aktivitas, dan mengembalikan DTO', async () => {
    repository.create.mockResolvedValue(baseRow);

    const result = await service.create(
      {
        typeOfLoss: 'additional_cost' as never,
        surveyLossQuestion: 'Biaya sewa tempat tinggal sementara?',
        status: 'Active' as never,
      },
      adminUser,
    );

    expect(activityHistoryService.record).toHaveBeenCalledWith({
      idAdmin: 1,
      relationId: 3,
      module: 'Master Data - Loss Assessment',
      activity: 'Created loss assessment',
    });
    expect(result).toMatchObject({
      id: 3,
      typeOfLoss: 'additional_cost',
      status: 'Active',
    });
  });

  it('findAll memetakan seluruh baris ke DTO', async () => {
    repository.findAll.mockResolvedValue([baseRow]);

    const result = await service.findAll();

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ id: 3 });
  });

  it('findOne melempar NotFoundException jika data tidak ditemukan', async () => {
    repository.findById.mockResolvedValue(null);

    await expect(service.findOne(99)).rejects.toThrow(
      new NotFoundException('Data not found'),
    );
  });

  it('update dan remove mencatat aktivitas setelah memastikan data ada', async () => {
    repository.findById.mockResolvedValue(baseRow);
    repository.update.mockResolvedValue({ ...baseRow, Status: 'Inactive' });
    repository.delete.mockResolvedValue(baseRow);

    const updated = await service.update(
      3,
      { status: 'Inactive' as never },
      adminUser,
    );
    expect(updated.status).toBe('Inactive');

    const deleted = await service.remove(3, adminUser);
    expect(deleted.id).toBe(3);
    expect(activityHistoryService.record).toHaveBeenCalledTimes(2);
  });
});
