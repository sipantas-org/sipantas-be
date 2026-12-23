import { Module } from '@nestjs/common';
import { SurveyHousingDetailService } from './survey-housing-detail.service.js';
import { SurveyHousingDetailRepository } from './repositories/survey-housing-detail.repository.js';

@Module({
  providers: [SurveyHousingDetailService, SurveyHousingDetailRepository],
  exports: [SurveyHousingDetailService, SurveyHousingDetailRepository],
})
export class SurveyHousingDetailModule {}
