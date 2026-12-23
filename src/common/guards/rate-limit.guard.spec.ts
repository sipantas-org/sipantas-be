import { HttpException, HttpStatus, type ExecutionContext } from '@nestjs/common';
import { createRateLimitGuard } from './rate-limit.guard.js';

describe('createRateLimitGuard', () => {
  const createContext = (ip?: string, remoteAddress?: string) =>
    ({
      switchToHttp: () => ({
        getRequest: () => ({
          ip,
          socket: remoteAddress ? { remoteAddress } : undefined,
        }),
      }),
    }) as unknown as ExecutionContext;

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('mengizinkan permintaan sampai batas limit dan menolak setelahnya dengan 429', () => {
    let now = 1000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);

    const GuardClass = createRateLimitGuard(2, 60_000);
    const guard = new GuardClass();
    const ctx = createContext('127.0.0.1');

    expect(guard.canActivate(ctx)).toBe(true);
    expect(guard.canActivate(ctx)).toBe(true);

    try {
      guard.canActivate(ctx);
      expect.unreachable('Harusnya melempar 429');
    } catch (err) {
      expect(err).toBeInstanceOf(HttpException);
      expect((err as HttpException).getStatus()).toBe(
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  });

  it('mereset kuota setelah window waktu berakhir dan memisahkan per IP', () => {
    let now = 1000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);

    const GuardClass = createRateLimitGuard(1, 5_000);
    const guard = new GuardClass();

    expect(guard.canActivate(createContext('10.0.0.1'))).toBe(true);
    expect(guard.canActivate(createContext(undefined, '10.0.0.2'))).toBe(true);

    now = 6_001;
    expect(guard.canActivate(createContext('10.0.0.1'))).toBe(true);
  });
});
