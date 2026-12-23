import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { SurveyHousingDetailRepository } from './repositories/survey-housing-detail.repository.js';
import { SurveyHousingDetailService } from './survey-housing-detail.service.js';

describe('SurveyHousingDetailService', () => {
  const repository = {
    create: vi.fn(),
    findAll: vi.fn(),
    findById: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };

  let service: SurveyHousingDetailService;

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        SurveyHousingDetailService,
        { provide: SurveyHousingDetailRepository, useValue: repository },
      ],
    }).compile();

    service = moduleRef.get(SurveyHousingDetailService);
  });

  it('membuat, mencari daftar, dan mengambil satu detail perumahan', async () => {
    repository.create.mockResolvedValue({ id: 1 });
    repository.findAll.mockResolvedValue({ data: [{ id: 1 }] });
    repository.findById.mockResolvedValue({ id: 1 });

    await expect(service.create({} as never)).resolves.toEqual({ id: 1 });
    await expect(service.findAll({})).resolves.toEqual({ data: [{ id: 1 }] });
    await expect(service.findOne(1)).resolves.toEqual({ id: 1 });
  });

  it('melempar NotFoundException jika data tidak ditemukan pada findOne, update, dan remove', async () => {
    repository.findById.mockResolvedValue(null);

    await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
    await expect(service.update(99, {})).rejects.toThrow(NotFoundException);
    await expect(service.remove(99)).rejects.toThrow(NotFoundException);
  });

  it('memperbarui dan menghapus detail perumahan saat data ditemukan', async () => {
    repository.findById.mockResolvedValue({ id: 1 });
    repository.update.mockResolvedValue({ id: 1, score: 20 });
    repository.delete.mockResolvedValue({ id: 1 });

    await expect(service.update(1, { score: 20 } as never)).resolves.toEqual({
      id: 1,
      score: 20,
    });
    await expect(service.remove(1)).resolves.toEqual({ id: 1 });
  });
});
