import { buildPrismaWhere } from './filter-data.util.js';

describe('buildPrismaWhere', () => {
  it('mengembalikan objek kosong jika query tidak diberikan', () => {
    expect(buildPrismaWhere(undefined)).toEqual({});
  });

  it('mengabaikan nilai undefined, null, string kosong, dan default ignoreKeys', () => {
    const query = {
      page: 1,
      limit: 10,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      search: '',
      status: undefined,
      disasterId: null,
      provinceId: '32',
    };

    expect(buildPrismaWhere(query)).toEqual({ provinceId: '32' });
  });

  it('menerapkan contains + insensitive pada containsFields dan memetakan nama field via fieldMappings', () => {
    const query = {
      search: 'banjir',
      status: 'Active',
      page: 2,
    };

    const result = buildPrismaWhere(query, {
      containsFields: ['search'],
      fieldMappings: { search: 'disasterName' },
    });

    expect(result).toEqual({
      disasterName: { contains: 'banjir', mode: 'insensitive' },
      status: 'Active',
    });
  });

  it('tidak memakai contains jika nilai containsField bukan string', () => {
    const query = { code: 123 };

    const result = buildPrismaWhere(query, {
      containsFields: ['code'],
    });

    expect(result).toEqual({ code: 123 });
  });

  it('menggunakan custom ignoreKeys saat diberikan', () => {
    const query = { page: 1, secret: 'abc', name: 'Jawa' };

    const result = buildPrismaWhere(query, {
      ignoreKeys: ['secret'],
    });

    expect(result).toEqual({ page: 1, name: 'Jawa' });
  });
});
