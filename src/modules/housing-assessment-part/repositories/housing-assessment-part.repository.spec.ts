import { Test } from '@nestjs/testing';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { HousingAssessmentPartRepository } from './housing-assessment-part.repository.js';

describe('HousingAssessmentPartRepository', () => {
  const prisma = {
    housingAssessmentPart: {
      create: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };

  let repository: HousingAssessmentPartRepository;

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        HousingAssessmentPartRepository,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    repository = moduleRef.get(HousingAssessmentPartRepository);
  });

  it('findAll mengeluarkan search dari where dan menerapkan filter partName', async () => {
    prisma.housingAssessmentPart.findMany.mockResolvedValue([
      { housingAssessmentPartId: 1, partName: 'Pondasi' },
    ]);
    prisma.housingAssessmentPart.count.mockResolvedValue(1);

    const result = await repository.findAll({
      page: 1,
      limit: 10,
      search: 'ignored',
      partName: 'Pondasi',
    });

    expect(prisma.housingAssessmentPart.findMany).toHaveBeenCalledWith({
      where: { partName: { contains: 'Pondasi', mode: 'insensitive' } },
      skip: 0,
      take: 10,
      orderBy: { createdAt: 'desc' },
    });
    expect(result.data).toHaveLength(1);
    expect(result.pagination.total).toBe(1);
  });

  it('create, findById, update, dan delete memanggil prisma.housingAssessmentPart', async () => {
    prisma.housingAssessmentPart.create.mockResolvedValue({
      housingAssessmentPartId: 2,
    });
    prisma.housingAssessmentPart.findUnique.mockResolvedValue({
      housingAssessmentPartId: 2,
      partName: 'Atap',
    });
    prisma.housingAssessmentPart.update.mockResolvedValue({
      housingAssessmentPartId: 2,
    });
    prisma.housingAssessmentPart.delete.mockResolvedValue({
      housingAssessmentPartId: 2,
    });

    await repository.create({ partName: 'Atap' } as never);
    await expect(repository.findById(2)).resolves.toMatchObject({
      housingAssessmentPartId: 2,
    });
    await repository.update(2, { partName: 'Atap Baru' });
    await repository.delete(2);

    expect(prisma.housingAssessmentPart.update).toHaveBeenCalledWith({
      where: { housingAssessmentPartId: 2 },
      data: { partName: 'Atap Baru' },
    });
    expect(prisma.housingAssessmentPart.delete).toHaveBeenCalledWith({
      where: { housingAssessmentPartId: 2 },
    });
  });
});
