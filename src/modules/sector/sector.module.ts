import { Module } from '@nestjs/common';
import { SectorService } from './sector.service.js';
import { SectorController } from './sector.controller.js';
import { SectorRepository } from './repositories/sector.repository.js';
import { ActivityHistoryModule } from '../activity-history/activity-history.module.js';

@Module({
  imports: [ActivityHistoryModule],
  controllers: [SectorController],
  providers: [SectorService, SectorRepository],
  exports: [SectorService, SectorRepository],
})
export class SectorModule {}
