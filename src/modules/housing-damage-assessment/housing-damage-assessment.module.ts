import { Module } from '@nestjs/common';
import { HousingDamageAssessmentService } from './housing-damage-assessment.service.js';
import { HousingDamageAssessmentController } from './housing-damage-assessment.controller.js';
import { HousingDamageAssessmentRepository } from './repositories/housing-damage-assessment.repository.js';
import { ActivityHistoryModule } from '../activity-history/activity-history.module.js';

@Module({
  imports: [ActivityHistoryModule],
  controllers: [HousingDamageAssessmentController],
  providers: [
    HousingDamageAssessmentService,
    HousingDamageAssessmentRepository,
  ],
  exports: [HousingDamageAssessmentService, HousingDamageAssessmentRepository],
})
export class HousingDamageAssessmentModule {}
