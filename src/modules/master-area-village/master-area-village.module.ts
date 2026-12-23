import { Module } from '@nestjs/common';
import { MasterAreaVillageService } from './master-area-village.service.js';
import { MasterAreaVillageController } from './master-area-village.controller.js';
import { MasterAreaVillageRepository } from './repositories/master-area-village.repository.js';
import { ActivityHistoryModule } from '../activity-history/activity-history.module.js';

@Module({
  imports: [ActivityHistoryModule],
  controllers: [MasterAreaVillageController],
  providers: [MasterAreaVillageService, MasterAreaVillageRepository],
  exports: [MasterAreaVillageService, MasterAreaVillageRepository],
})
export class MasterAreaVillageModule {}
