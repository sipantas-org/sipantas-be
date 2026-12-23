import { Module } from '@nestjs/common';
import { MasterAreaProvinceService } from './master-area-province.service.js';
import { MasterAreaProvinceController } from './master-area-province.controller.js';
import { MasterAreaProvinceRepository } from './repositories/master-area-province.repository.js';
import { ActivityHistoryModule } from '../activity-history/activity-history.module.js';

@Module({
  imports: [ActivityHistoryModule],
  controllers: [MasterAreaProvinceController],
  providers: [MasterAreaProvinceService, MasterAreaProvinceRepository],
  exports: [MasterAreaProvinceService],
})
export class MasterAreaProvinceModule {}
