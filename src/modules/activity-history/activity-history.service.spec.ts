import { Test } from '@nestjs/testing';
import type { Prisma } from '../../generated/prisma/client.js';
import { ActivityHistoryService } from './activity-history.service.js';
import { ActivityHistoryRepository } from './repositories/activity-history.repository.js';

describe('ActivityHistoryService', () => {
  const repository = {
    create: vi.fn(),
    findAll: vi.fn(),
  };

  let service: ActivityHistoryService;

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ActivityHistoryService,
        { provide: ActivityHistoryRepository, useValue: repository },
      ],
    }).compile();

    service = moduleRef.get(ActivityHistoryService);
  });

  it('mencatat aktivitas dengan default null untuk field opsional dan meneruskan tx', async () => {
    const tx = { __tx: true } as unknown as Prisma.TransactionClient;

    await service.record(
      {
        idAdmin: 1,
        module: 'Master Data - Sector',
        activity: 'Created sector',
      },
      tx,
    );

    expect(repository.create).toHaveBeenCalledWith(
      {
        userId: null,
        adminId: 1,
        relationId: null,
        module: 'Master Data - Sector',
        activity: 'Created sector',
      },
      tx,
    );
  });

  it('meneruskan query findAll ke repository', async () => {
    repository.findAll.mockResolvedValue({ data: [], pagination: {} });

    const result = await service.findAll({ page: 1, limit: 10 });

    expect(repository.findAll).toHaveBeenCalledWith({ page: 1, limit: 10 });
    expect(result).toEqual({ data: [], pagination: {} });
  });
});
