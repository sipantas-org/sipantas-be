import { Test } from '@nestjs/testing';
import { PrismaService } from './prisma.service.js';
import { TransactionService } from './transaction.service.js';

describe('TransactionService', () => {
  const txMock = { __tx: true };
  const prisma = {
    $transaction: vi.fn((fn: (tx: unknown) => Promise<unknown>) => fn(txMock)),
  };

  let service: TransactionService;

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        TransactionService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = moduleRef.get(TransactionService);
  });

  it('menjalankan callback di dalam prisma.$transaction dan mengembalikan hasilnya', async () => {
    const callback = vi.fn().mockResolvedValue({ ok: true });

    const result = await service.run(callback);

    expect(prisma.$transaction).toHaveBeenCalledWith(callback);
    expect(callback).toHaveBeenCalledWith(txMock);
    expect(result).toEqual({ ok: true });
  });
});
