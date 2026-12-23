import { Test } from '@nestjs/testing';
import { DamageCategory } from '../../../generated/prisma/enums.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { SurveyFurnitureDetailRepository } from './survey-furniture-detail.repository.js';

describe('SurveyFurnitureDetailRepository', () => {
  const prisma = {
    surveyFurnitureDetail: {
      create: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };

  let repository: SurveyFurnitureDetailRepository;

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        SurveyFurnitureDetailRepository,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    repository = moduleRef.get(SurveyFurnitureDetailRepository);
  });

  it('findAll memfilter search, surveyId, furnitureName, damageCategory dan menghitung pagination', async () => {
    prisma.surveyFurnitureDetail.findMany.mockResolvedValue([
      { surveyFurnitureDetailId: 1 },
    ]);
    prisma.surveyFurnitureDetail.count.mockResolvedValue(1);

    const result = await repository.findAll({
      page: 1,
      limit: 10,
      search: 'Kayu',
      surveyId: 2,
      furnitureName: 'Meja',
      damageCategory: DamageCategory.Ringan,
    });

    expect(prisma.surveyFurnitureDetail.findMany).toHaveBeenCalledWith({
      where: {
        OR: [
          { furnitureName: { contains: 'Kayu', mode: 'insensitive' } },
          { description: { contains: 'Kayu', mode: 'insensitive' } },
        ],
        surveyId: 2,
        furnitureName: { contains: 'Meja', mode: 'insensitive' },
        damageCategory: DamageCategory.Ringan,
      },
      skip: 0,
      take: 10,
      orderBy: { surveyFurnitureDetailId: 'desc' },
    });
    expect(result.pagination.total).toBe(1);
  });

  it('create, findById, update, dan delete memanggil prisma.surveyFurnitureDetail', async () => {
    prisma.surveyFurnitureDetail.create.mockResolvedValue({
      surveyFurnitureDetailId: 1,
    });
    prisma.surveyFurnitureDetail.findUnique.mockResolvedValue({
      surveyFurnitureDetailId: 1,
    });
    prisma.surveyFurnitureDetail.update.mockResolvedValue({
      surveyFurnitureDetailId: 1,
    });
    prisma.surveyFurnitureDetail.delete.mockResolvedValue({
      surveyFurnitureDetailId: 1,
    });

    await repository.create({} as never);
    await repository.findById(1);
    await repository.update(1, {});
    await repository.delete(1);

    expect(prisma.surveyFurnitureDetail.findUnique).toHaveBeenCalledWith({
      where: { surveyFurnitureDetailId: 1 },
    });
    expect(prisma.surveyFurnitureDetail.delete).toHaveBeenCalledWith({
      where: { surveyFurnitureDetailId: 1 },
    });
  });
});
