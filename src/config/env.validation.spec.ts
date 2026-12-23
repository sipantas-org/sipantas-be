import { validateEnv } from './env.validation.js';

describe('validateEnv', () => {
  it('mengembalikan config jika semua env wajib terisi', () => {
    const config = {
      DATABASE_URL: 'postgresql://localhost:5432/sipantas',
      JWT_SECRET: 'super-secret',
      PORT: 3000,
    };

    expect(validateEnv(config)).toBe(config);
  });

  it('melempar error jika ada env wajib yang hilang atau kosong', () => {
    expect(() => validateEnv({ DATABASE_URL: 'pg://...' })).toThrow(
      'Environment variable wajib belum diisi: JWT_SECRET',
    );
    expect(() => validateEnv({ DATABASE_URL: '', JWT_SECRET: '' })).toThrow(
      'Environment variable wajib belum diisi: DATABASE_URL, JWT_SECRET',
    );
  });
});
