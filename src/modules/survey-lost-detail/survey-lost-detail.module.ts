import { Module } from '@nestjs/common';
import { SurveyLostDetailService } from './survey-lost-detail.service.js';
import { SurveyLostDetailRepository } from './repositories/survey-lost-detail.repository.js';

@Module({
  providers: [SurveyLostDetailService, SurveyLostDetailRepository],
  exports: [SurveyLostDetailService, SurveyLostDetailRepository],
})
export class SurveyLostDetailModule {}
