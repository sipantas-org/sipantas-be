import { join } from 'path';
import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ServeStaticModule } from '@nestjs/serve-static';
import { AppController } from './app.controller.js';
import { validateEnv } from './config/env.validation.js';
import { JwtAuthModule } from './common/auth/jwt-auth.module.js';
import { RequestLoggerMiddleware } from './common/middleware/request-logger.middleware.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { ActivityHistoryModule } from './modules/activity-history/activity-history.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { DashboardModule } from './modules/dashboard/dashboard.module.js';
import { DashboardSurveyorModule } from './modules/dashboard-surveyor/dashboard-surveyor.module.js';
import { DisasterModule } from './modules/disaster/disaster.module.js';
import { HousingAssessmentPartModule } from './modules/housing-assessment-part/housing-assessment-part.module.js';
import { HousingDamageAssessmentModule } from './modules/housing-damage-assessment/housing-damage-assessment.module.js';
import { LossAssessmentModule } from './modules/loss-assessment/loss-assessment.module.js';
import { MasterAreaDistrictModule } from './modules/master-area-district/master-area-district.module.js';
import { MasterAreaProvinceModule } from './modules/master-area-province/master-area-province.module.js';
import { MasterAreaRegencyModule } from './modules/master-area-regency/master-area-regency.module.js';
import { MasterAreaVillageModule } from './modules/master-area-village/master-area-village.module.js';
import { SectorModule } from './modules/sector/sector.module.js';
import { SurveyModule } from './modules/survey/survey.module.js';
import { ComplainModule } from './modules/survey-complain/complain.module.js';
import { SurveyFurnitureDetailModule } from './modules/survey-furniture-detail/survey-furniture-detail.module.js';
import { SurveyHousingDetailModule } from './modules/survey-housing-detail/survey-housing-detail.module.js';
import { SurveyLostDetailModule } from './modules/survey-lost-detail/survey-lost-detail.module.js';
import { UploadModule } from './modules/upload/upload.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validate: validateEnv,
    }),
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'uploads'),
      serveRoot: '/uploads',
    }),
    PrismaModule,
    JwtAuthModule,
    AuthModule,
    ActivityHistoryModule,
    DashboardModule,
    DashboardSurveyorModule,
    DisasterModule,
    HousingDamageAssessmentModule,
    LossAssessmentModule,
    MasterAreaProvinceModule,
    MasterAreaRegencyModule,
    MasterAreaDistrictModule,
    MasterAreaVillageModule,
    HousingAssessmentPartModule,
    SectorModule,
    SurveyFurnitureDetailModule,
    SurveyHousingDetailModule,
    SurveyLostDetailModule,
    SurveyModule,
    ComplainModule,
    UploadModule,
  ],
  controllers: [AppController],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // Terapkan middleware logger ke seluruh route
    consumer.apply(RequestLoggerMiddleware).forRoutes('*');
  }
}
