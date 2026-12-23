import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import type { LoginHistory } from '../../../generated/prisma/client.js';
import { LoginStatus } from '../../../generated/prisma/enums.js';

/** Pemilik login: admin (`adminId`) atau surveyor (`userId`). */
export type LoginOwner = { adminId: number } | { userId: number };

@Injectable()
export class LoginHistoryRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: Prisma.LoginHistoryUncheckedCreateInput): Promise<LoginHistory> {
    return this.prisma.loginHistory.create({ data });
  }

  findSuccessByToken(
    token: string,
    owner: LoginOwner,
  ): Promise<LoginHistory | null> {
    return this.prisma.loginHistory.findFirst({
      where: { token, statusLogin: LoginStatus.Success, ...owner },
    });
  }

  findRecentSuccess(owner: LoginOwner, take: number): Promise<LoginHistory[]> {
    return this.prisma.loginHistory.findMany({
      where: { statusLogin: LoginStatus.Success, ...owner },
      take,
    });
  }
}
