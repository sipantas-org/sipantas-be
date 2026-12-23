import { Module } from '@nestjs/common';
import { SurveyFurnitureDetailService } from './survey-furniture-detail.service.js';
import { SurveyFurnitureDetailRepository } from './repositories/survey-furniture-detail.repository.js';

@Module({
  providers: [SurveyFurnitureDetailService, SurveyFurnitureDetailRepository],
  exports: [SurveyFurnitureDetailService, SurveyFurnitureDetailRepository],
})
export class SurveyFurnitureDetailModule {}
