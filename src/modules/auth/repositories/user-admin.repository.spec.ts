import { Test } from '@nestjs/testing';
import type { Prisma } from '../../../generated/prisma/client.js';
import { AdminRole, AdminStatus } from '../../../generated/prisma/enums.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { UserAdminRepository } from './user-admin.repository.js';

describe('UserAdminRepository', () => {
  const prisma = {
    userAdmin: {
      create: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      update: vi.fn(),
    },
    $transaction: vi.fn((ops: Promise<unknown>[]) => Promise.all(ops)),
  };

  let repository: UserAdminRepository;

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        UserAdminRepository,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    repository = moduleRef.get(UserAdminRepository);
  });

  it('create, findByEmail, dan findById meneruskan argumen ke prisma.userAdmin', async () => {
    prisma.userAdmin.create.mockResolvedValue({ adminId: 1 });
    prisma.userAdmin.findUnique.mockResolvedValue({ adminId: 1 });

    await repository.create({} as never);
    await repository.findByEmail('a@b.c');
    await repository.findById(1);

    expect(prisma.userAdmin.create).toHaveBeenCalledOnce();
    expect(prisma.userAdmin.findUnique).toHaveBeenNthCalledWith(1, {
      where: { email: 'a@b.c' },
    });
    expect(prisma.userAdmin.findUnique).toHaveBeenNthCalledWith(2, {
      where: { adminId: 1 },
    });
  });

  it('findPage menyusun filter role/status/nip/nama dan menjalankan transaksi findMany + count', async () => {
    prisma.userAdmin.findMany.mockResolvedValue([{ adminId: 1 }]);
    prisma.userAdmin.count.mockResolvedValue(1);

    const [items, total] = await repository.findPage({
      role: AdminRole.Monitoring,
      status: AdminStatus.Active,
      nip: '1988',
      nama: 'Ahmad',
      skip: 0,
      take: 10,
    });

    const expectedWhere = {
      role: AdminRole.Monitoring,
      status: AdminStatus.Active,
      nip: { contains: '1988', mode: 'insensitive' },
      nama: { contains: 'Ahmad', mode: 'insensitive' },
    };

    expect(prisma.userAdmin.findMany).toHaveBeenCalledWith({
      where: expectedWhere,
      orderBy: { createdAt: 'desc' },
      skip: 0,
      take: 10,
    });
    expect(prisma.userAdmin.count).toHaveBeenCalledWith({
      where: expectedWhere,
    });
    expect(items).toEqual([{ adminId: 1 }]);
    expect(total).toBe(1);
  });

  it('update mendukung tx opsional dan updateLastLogin memperbarui timestamp', async () => {
    prisma.userAdmin.update.mockResolvedValue({ adminId: 1 });

    await repository.update(1, { phoneNumber: '0812' });
    expect(prisma.userAdmin.update).toHaveBeenCalledWith({
      where: { adminId: 1 },
      data: { phoneNumber: '0812' },
    });

    const txUpdate = vi.fn().mockResolvedValue({ adminId: 1 });
    const txClient = {
      userAdmin: { update: txUpdate },
    } as unknown as Prisma.TransactionClient;
    await repository.update(1, { status: AdminStatus.Inactive }, txClient);
    expect(txUpdate).toHaveBeenCalledWith({
      where: { adminId: 1 },
      data: { status: AdminStatus.Inactive },
    });

    const loginDate = new Date('2026-10-20T00:00:00Z');
    await repository.updateLastLogin(1, loginDate);
    expect(prisma.userAdmin.update).toHaveBeenLastCalledWith({
      where: { adminId: 1 },
      data: { lastLogin: loginDate },
    });
  });
});
