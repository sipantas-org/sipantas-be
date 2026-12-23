import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { SurveyFurnitureDetailRepository } from './repositories/survey-furniture-detail.repository.js';
import { SurveyFurnitureDetailService } from './survey-furniture-detail.service.js';

describe('SurveyFurnitureDetailService', () => {
  const repository = {
    create: vi.fn(),
    findAll: vi.fn(),
    findById: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };

  let service: SurveyFurnitureDetailService;

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        SurveyFurnitureDetailService,
        { provide: SurveyFurnitureDetailRepository, useValue: repository },
      ],
    }).compile();

    service = moduleRef.get(SurveyFurnitureDetailService);
  });

  it('membuat, mencari daftar, dan mengambil satu detail furnitur', async () => {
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

  it('memperbarui dan menghapus detail furnitur saat data ditemukan', async () => {
    repository.findById.mockResolvedValue({ id: 1 });
    repository.update.mockResolvedValue({ id: 1, totalUnit: 3 });
    repository.delete.mockResolvedValue({ id: 1 });

    await expect(service.update(1, { totalUnit: 3 } as never)).resolves.toEqual({
      id: 1,
      totalUnit: 3,
    });
    await expect(service.remove(1)).resolves.toEqual({ id: 1 });
  });
});
