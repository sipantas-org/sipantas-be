import { Test } from '@nestjs/testing';
import { ComplainStatus } from '../../../generated/prisma/enums.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { SurveyReferenceRepository } from './survey-reference.repository.js';

describe('SurveyReferenceRepository', () => {
  const prisma = {
    disaster: { findUnique: vi.fn() },
    userSurveyor: { findUnique: vi.fn() },
    masterAreaProvince: { findUnique: vi.fn() },
    masterAreaRegency: { findUnique: vi.fn() },
    masterAreaDistrict: { findUnique: vi.fn() },
    masterAreaVillage: { findUnique: vi.fn() },
    housingDamageAssessment: { findUnique: vi.fn() },
    surveyComplain: { findFirst: vi.fn(), update: vi.fn() },
  };

  let repository: SurveyReferenceRepository;

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        SurveyReferenceRepository,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    repository = moduleRef.get(SurveyReferenceRepository);
  });

  it('memvalidasi keberadaan disaster, wilayah, dan surveyor area', async () => {
    prisma.disaster.findUnique.mockResolvedValueOnce({ disasterId: 1 }).mockResolvedValueOnce(null);
    prisma.userSurveyor.findUnique.mockResolvedValue({
      surveyorId: 3,
      provinceId: '32',
      regencyId: '32.03',
    });
    prisma.masterAreaProvince.findUnique.mockResolvedValue({ id: '32' });
    prisma.masterAreaRegency.findUnique.mockResolvedValue(null);
    prisma.masterAreaDistrict.findUnique.mockResolvedValue({ id: '32.03.01' });
    prisma.masterAreaVillage.findUnique.mockResolvedValue(null);

    await expect(repository.disasterExists(1)).resolves.toBe(true);
    await expect(repository.disasterExists(99)).resolves.toBe(false);
    await expect(repository.findSurveyorArea(3)).resolves.toEqual({
      surveyorId: 3,
      provinceId: '32',
      regencyId: '32.03',
    });
    await expect(repository.provinceExists('32')).resolves.toBe(true);
    await expect(repository.regencyExists('99')).resolves.toBe(false);
    await expect(repository.districtExists('32.03.01')).resolves.toBe(true);
    await expect(repository.villageExists('99')).resolves.toBe(false);
  });

  it('findHousingAssessmentPartId mengembalikan partId atau null', async () => {
    prisma.housingDamageAssessment.findUnique
      .mockResolvedValueOnce({ housingAssessmentPartId: 4 })
      .mockResolvedValueOnce(null);

    await expect(repository.findHousingAssessmentPartId(1)).resolves.toBe(4);
    await expect(repository.findHousingAssessmentPartId(99)).resolves.toBeNull();
  });

  it('completeOnProgressComplain mengubah status komplain OnProgress menjadi Completed jika ada', async () => {
    prisma.surveyComplain.findFirst
      .mockResolvedValueOnce({ complainId: 15 })
      .mockResolvedValueOnce(null);

    await repository.completeOnProgressComplain(10);
    expect(prisma.surveyComplain.update).toHaveBeenCalledWith({
      where: { complainId: 15 },
      data: { status: ComplainStatus.Completed },
    });

    await repository.completeOnProgressComplain(11);
    expect(prisma.surveyComplain.update).toHaveBeenCalledTimes(1);
  });
});
