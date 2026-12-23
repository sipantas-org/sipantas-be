import { Module } from '@nestjs/common';
import { SurveyController } from './survey.controller.js';
import { SurveyService } from './survey.service.js';
import { SurveyRepository } from './repositories/survey.repository.js';
import { SurveyReferenceRepository } from './repositories/survey-reference.repository.js';
import { ActivityHistoryModule } from '../activity-history/activity-history.module.js';

@Module({
  imports: [ActivityHistoryModule],
  controllers: [SurveyController],
  providers: [SurveyService, SurveyRepository, SurveyReferenceRepository],
  exports: [SurveyService],
})
export class SurveyModule {}
