import { Test } from '@nestjs/testing';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { HousingDamageAssessmentRepository } from './housing-damage-assessment.repository.js';

describe('HousingDamageAssessmentRepository', () => {
  const prisma = {
    housingDamageAssessment: {
      create: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };

  let repository: HousingDamageAssessmentRepository;

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        HousingDamageAssessmentRepository,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    repository = moduleRef.get(HousingDamageAssessmentRepository);
  });

  it('findAll memfilter housingAssessmentPartId, search, dan memetakan response DTO', async () => {
    prisma.housingDamageAssessment.findMany.mockResolvedValue([
      {
        housingDamageAssessmentId: 1,
        housingAssessmentPartId: 2,
        housingAssessmentPart: { partName: 'Dinding' },
        surveyOrderNumber: 1,
        surveyDamageQuestion: 'Retak?',
        surveyScoring: [],
        Status: 'Active',
        createdAt: new Date('2026-10-10T00:00:00Z'),
        updatedAt: new Date('2026-10-10T00:00:00Z'),
      },
    ]);
    prisma.housingDamageAssessment.count.mockResolvedValue(1);

    const result = await repository.findAll({
      page: 1,
      limit: 10,
      housingAssessmentPartId: 2,
      search: 'Retak',
    });

    expect(prisma.housingDamageAssessment.findMany).toHaveBeenCalledWith({
      where: {
        housingAssessmentPartId: 2,
        OR: [{ surveyDamageQuestion: { contains: 'Retak', mode: 'insensitive' } }],
      },
      skip: 0,
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: { housingAssessmentPart: true },
    });
    expect(result.data[0]).toMatchObject({
      id: 1,
      housingAssessmentPartName: 'Dinding',
    });
  });

  it('create, findById, update, dan delete memanggil prisma.housingDamageAssessment', async () => {
    prisma.housingDamageAssessment.create.mockResolvedValue({
      housingDamageAssessmentId: 1,
    });
    prisma.housingDamageAssessment.findUnique.mockResolvedValue({
      housingDamageAssessmentId: 1,
    });
    prisma.housingDamageAssessment.update.mockResolvedValue({
      housingDamageAssessmentId: 1,
    });
    prisma.housingDamageAssessment.delete.mockResolvedValue({
      housingDamageAssessmentId: 1,
    });

    await repository.create({} as never);
    await repository.findById(1);
    await repository.update(1, {});
    await repository.delete(1);

    expect(prisma.housingDamageAssessment.findUnique).toHaveBeenCalledWith({
      where: { housingDamageAssessmentId: 1 },
      include: { housingAssessmentPart: true },
    });
    expect(prisma.housingDamageAssessment.update).toHaveBeenCalledWith({
      where: { housingDamageAssessmentId: 1 },
      data: {},
    });
    expect(prisma.housingDamageAssessment.delete).toHaveBeenCalledWith({
      where: { housingDamageAssessmentId: 1 },
    });
  });
});
