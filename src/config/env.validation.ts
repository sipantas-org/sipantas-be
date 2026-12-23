/** Variabel yang wajib ada agar aplikasi bisa berjalan. */
const REQUIRED_ENV_VARS = ['DATABASE_URL', 'JWT_SECRET'] as const;

/**
 * Dipakai oleh `ConfigModule.forRoot({ validate })` supaya aplikasi gagal
 * saat start (dengan pesan jelas) kalau ada variabel wajib yang kosong.
 */
export function validateEnv(
  config: Record<string, unknown>,
): Record<string, unknown> {
  const missing = REQUIRED_ENV_VARS.filter(
    (key) => typeof config[key] !== 'string' || !config[key],
  );
  if (missing.length > 0) {
    throw new Error(
      `Environment variable wajib belum diisi: ${missing.join(', ')}`,
    );
  }
  return config;
}
