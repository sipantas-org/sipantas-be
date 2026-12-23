import { Test } from '@nestjs/testing';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { LossAssessmentRepository } from './loss-assessment.repository.js';

describe('LossAssessmentRepository', () => {
  const prisma = {
    lossAssessment: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };

  let repository: LossAssessmentRepository;

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        LossAssessmentRepository,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    repository = moduleRef.get(LossAssessmentRepository);
  });

  it('create, findAll, findById, update, dan delete memanggil prisma.lossAssessment', async () => {
    prisma.lossAssessment.create.mockResolvedValue({ lossAssessmentId: 1 });
    prisma.lossAssessment.findMany.mockResolvedValue([{ lossAssessmentId: 1 }]);
    prisma.lossAssessment.findUnique.mockResolvedValue({ lossAssessmentId: 1 });
    prisma.lossAssessment.update.mockResolvedValue({ lossAssessmentId: 1 });
    prisma.lossAssessment.delete.mockResolvedValue({ lossAssessmentId: 1 });

    await repository.create({} as never);
    await repository.findAll();
    await repository.findById(1);
    await repository.update(1, {});
    await repository.delete(1);

    expect(prisma.lossAssessment.findMany).toHaveBeenCalledWith({
      orderBy: { lossAssessmentId: 'asc' },
    });
    expect(prisma.lossAssessment.findUnique).toHaveBeenCalledWith({
      where: { lossAssessmentId: 1 },
    });
    expect(prisma.lossAssessment.update).toHaveBeenCalledWith({
      where: { lossAssessmentId: 1 },
      data: {},
    });
    expect(prisma.lossAssessment.delete).toHaveBeenCalledWith({
      where: { lossAssessmentId: 1 },
    });
  });
});
