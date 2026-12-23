import { Module } from '@nestjs/common';
import { MasterAreaDistrictService } from './master-area-district.service.js';
import { MasterAreaDistrictController } from './master-area-district.controller.js';
import { MasterAreaDistrictRepository } from './repositories/master-area-district.repository.js';
import { ActivityHistoryModule } from '../activity-history/activity-history.module.js';

@Module({
  imports: [ActivityHistoryModule],
  controllers: [MasterAreaDistrictController],
  providers: [MasterAreaDistrictService, MasterAreaDistrictRepository],
  exports: [MasterAreaDistrictService, MasterAreaDistrictRepository],
})
export class MasterAreaDistrictModule {}
