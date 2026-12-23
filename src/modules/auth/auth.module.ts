import { Module } from '@nestjs/common';
import { ActivityHistoryModule } from '../activity-history/activity-history.module.js';
import { AuthController } from './auth.controller.js';
import { AdminAccountController } from './admin-account.controller.js';
import { SurveyorAccountController } from './surveyor-account.controller.js';
import { AuthService } from './auth.service.js';
import { AdminAccountService } from './admin-account.service.js';
import { SurveyorAccountService } from './surveyor-account.service.js';
import { UserAdminRepository } from './repositories/user-admin.repository.js';
import { UserSurveyorRepository } from './repositories/user-surveyor.repository.js';
import { LoginHistoryRepository } from './repositories/login-history.repository.js';
import { ApprovalUserRepository } from './repositories/approval-user.repository.js';

@Module({
  imports: [ActivityHistoryModule],
  controllers: [
    AuthController,
    AdminAccountController,
    SurveyorAccountController,
  ],
  providers: [
    AuthService,
    AdminAccountService,
    SurveyorAccountService,
    UserAdminRepository,
    UserSurveyorRepository,
    LoginHistoryRepository,
    ApprovalUserRepository,
  ],
  exports: [AuthService],
})
export class AuthModule {}
