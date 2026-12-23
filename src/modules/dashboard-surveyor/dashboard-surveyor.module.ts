import { Module } from '@nestjs/common';
import { DashboardModule } from '../dashboard/dashboard.module.js';
import { DashboardSurveyorController } from './dashboard-surveyor.controller.js';
import { DashboardSurveyorService } from './dashboard-surveyor.service.js';

@Module({
  imports: [DashboardModule],
  controllers: [DashboardSurveyorController],
  providers: [DashboardSurveyorService],
  exports: [DashboardSurveyorService],
})
export class DashboardSurveyorModule {}
