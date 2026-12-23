import { Injectable } from '@nestjs/common';
import { ComplainStatus } from '../../../generated/prisma/enums.js';
import { PrismaService } from '../../../prisma/prisma.service.js';

/**
 * Query ke tabel lain yang dibutuhkan alur survei:
 * validasi foreign key dan sinkronisasi status komplain.
 */
@Injectable()
export class SurveyReferenceRepository {
  constructor(private readonly prisma: PrismaService) {}

  async disasterExists(disasterId: number): Promise<boolean> {
    const row = await this.prisma.disaster.findUnique({
      where: { disasterId },
      select: { disasterId: true },
    });
    return row !== null;
  }

  findSurveyorArea(surveyorId: number) {
    return this.prisma.userSurveyor.findUnique({
      where: { surveyorId },
      select: { surveyorId: true, provinceId: true, regencyId: true },
    });
  }

  async provinceExists(id: string): Promise<boolean> {
    const row = await this.prisma.masterAreaProvince.findUnique({
      where: { id },
      select: { id: true },
    });
    return row !== null;
  }

  async regencyExists(id: string): Promise<boolean> {
    const row = await this.prisma.masterAreaRegency.findUnique({
      where: { id },
      select: { id: true },
    });
    return row !== null;
  }

  async districtExists(id: string): Promise<boolean> {
    const row = await this.prisma.masterAreaDistrict.findUnique({
      where: { id },
      select: { id: true },
    });
    return row !== null;
  }

  async villageExists(id: string): Promise<boolean> {
    const row = await this.prisma.masterAreaVillage.findUnique({
      where: { id },
      select: { id: true },
    });
    return row !== null;
  }

  /** ID bagian rumah dari sebuah penilaian kerusakan, atau `null`. */
  async findHousingAssessmentPartId(
    housingDamageAssessmentId: number,
  ): Promise<number | null> {
    const row = await this.prisma.housingDamageAssessment.findUnique({
      where: { housingDamageAssessmentId },
      select: { housingAssessmentPartId: true },
    });
    return row?.housingAssessmentPartId ?? null;
  }

  /** Menandai komplain OnProgress milik survei sebagai Completed (kalau ada). */
  async completeOnProgressComplain(surveyId: number): Promise<void> {
    const activeComplain = await this.prisma.surveyComplain.findFirst({
      where: { surveyId, status: ComplainStatus.OnProgress },
    });

    if (activeComplain) {
      await this.prisma.surveyComplain.update({
        where: { complainId: activeComplain.complainId },
        data: { status: ComplainStatus.Completed },
      });
    }
  }
}
