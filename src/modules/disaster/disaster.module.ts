import { Module } from '@nestjs/common';
import { DisasterService } from './disaster.service.js';
import { DisasterController } from './disaster.controller.js';
import { DisasterRepository } from './repositories/disaster.repository.js';
import { ActivityHistoryModule } from '../activity-history/activity-history.module.js';

@Module({
  imports: [ActivityHistoryModule],
  controllers: [DisasterController],
  providers: [DisasterService, DisasterRepository],
  exports: [DisasterService, DisasterRepository],
})
export class DisasterModule {}
