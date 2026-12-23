import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { SurveyLostDetailRepository } from './repositories/survey-lost-detail.repository.js';
import { SurveyLostDetailService } from './survey-lost-detail.service.js';

describe('SurveyLostDetailService', () => {
  const repository = {
    create: vi.fn(),
    findAll: vi.fn(),
    findById: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };

  let service: SurveyLostDetailService;

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        SurveyLostDetailService,
        { provide: SurveyLostDetailRepository, useValue: repository },
      ],
    }).compile();

    service = moduleRef.get(SurveyLostDetailService);
  });

  it('membuat, mencari daftar, dan mengambil satu detail kerugian', async () => {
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

  it('memperbarui dan menghapus detail kerugian saat data ditemukan', async () => {
    repository.findById.mockResolvedValue({ id: 1 });
    repository.update.mockResolvedValue({ id: 1, totalPrice: 500000 });
    repository.delete.mockResolvedValue({ id: 1 });

    await expect(
      service.update(1, { totalPrice: 500000 } as never),
    ).resolves.toEqual({ id: 1, totalPrice: 500000 });
    await expect(service.remove(1)).resolves.toEqual({ id: 1 });
  });
});
