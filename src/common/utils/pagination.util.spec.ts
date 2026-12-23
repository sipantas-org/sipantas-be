import { findPage } from './pagination.util.js';

describe('findPage', () => {
  it('mengembalikan data beserta metadata paginasi yang akurat', async () => {
    const delegate = {
      findMany: vi.fn().mockResolvedValue([{ id: 3 }, { id: 4 }]),
      count: vi.fn().mockResolvedValue(25),
    };

    const result = await findPage(delegate, {
      skip: 10,
      take: 5,
      where: { status: 'Active' },
      orderBy: { id: 'asc' },
    });

    expect(delegate.findMany).toHaveBeenCalledWith({
      skip: 10,
      take: 5,
      where: { status: 'Active' },
      orderBy: { id: 'asc' },
    });
    expect(delegate.count).toHaveBeenCalledWith({
      where: { status: 'Active' },
    });
    expect(result).toEqual({
      data: [{ id: 3 }, { id: 4 }],
      pagination: {
        total: 25,
        page: 3,
        limit: 5,
        totalPages: 5,
        hasNextPage: true,
        hasPreviousPage: true,
      },
    });
  });

  it('memakai default skip=0 dan take=10 bila tidak diisi', async () => {
    const delegate = {
      findMany: vi.fn().mockResolvedValue([]),
      count: vi.fn().mockResolvedValue(0),
    };

    const result = await findPage(delegate, {});

    expect(result.pagination).toEqual({
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 0,
      hasNextPage: false,
      hasPreviousPage: false,
    });
  });

  it('menangani limit = 0 tanpa division by zero', async () => {
    const delegate = {
      findMany: vi.fn().mockResolvedValue([]),
      count: vi.fn().mockResolvedValue(3),
    };

    const result = await findPage(delegate, { take: 0, skip: 0 });

    expect(result.pagination).toEqual({
      total: 3,
      page: 1,
      limit: 0,
      totalPages: 0,
      hasNextPage: false,
      hasPreviousPage: false,
    });
  });
});
