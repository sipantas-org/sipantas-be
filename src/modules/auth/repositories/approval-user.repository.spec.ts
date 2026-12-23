import { Test } from '@nestjs/testing';
import type { Prisma } from '../../../generated/prisma/client.js';
import { ApprovalStatus, SurveyorStatus } from '../../../generated/prisma/enums.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { ApprovalUserRepository } from './approval-user.repository.js';

describe('ApprovalUserRepository', () => {
  const txMock = {
    approvalUser: { create: vi.fn() },
    userSurveyor: { update: vi.fn() },
  };
  const prisma = {
    $transaction: vi.fn((fn: (tx: unknown) => Promise<unknown>) => fn(txMock)),
  };

  let repository: ApprovalUserRepository;

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ApprovalUserRepository,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    repository = moduleRef.get(ApprovalUserRepository);
  });

  it('membuat record approval dan mengaktifkan surveyor saat Approved dalam transaksi baru', async () => {
    txMock.approvalUser.create.mockResolvedValue({ approvalId: 10 });

    const result = await repository.decide({
      idSurveyor: 5,
      idAdmin: 1,
      status: ApprovalStatus.Approved,
      description: 'Sesuai',
    });

    expect(prisma.$transaction).toHaveBeenCalledOnce();
    expect(txMock.approvalUser.create).toHaveBeenCalledWith({
      data: {
        surveyorId: 5,
        adminId: 1,
        statusApproval: ApprovalStatus.Approved,
        description: 'Sesuai',
        approvalDate: expect.any(Date),
      },
    });
    expect(txMock.userSurveyor.update).toHaveBeenCalledWith({
      where: { surveyorId: 5 },
      data: { status: SurveyorStatus.Active },
    });
    expect(result).toEqual({ approvalId: 10 });
  });

  it('menggunakan tx eksternal saat disediakan dan menyetel Rejected pada status surveyor', async () => {
    const externalTx = {
      approvalUser: { create: vi.fn().mockResolvedValue({ approvalId: 11 }) },
      userSurveyor: { update: vi.fn() },
    };

    const result = await repository.decide(
      {
        idSurveyor: 6,
        idAdmin: 1,
        status: ApprovalStatus.Rejected,
      },
      externalTx as unknown as Prisma.TransactionClient,
    );

    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(externalTx.approvalUser.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ description: null }),
    });
    expect(externalTx.userSurveyor.update).toHaveBeenCalledWith({
      where: { surveyorId: 6 },
      data: { status: SurveyorStatus.Rejected },
    });
    expect(result).toEqual({ approvalId: 11 });
  });
});
