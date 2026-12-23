import { UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CombinedAuthGuard } from './combine-auth.guard.js';

describe('CombinedAuthGuard', () => {
  const configService = {
    get: (key: string) =>
      ({ BASIC_AUTH_USER: 'admin', BASIC_AUTH_PASS: 'secret' })[key],
  } as unknown as ConfigService;

  const guard = new CombinedAuthGuard(configService);

  const createContext = (authorization?: string) => {
    const req: Record<string, unknown> = {
      headers: authorization ? { authorization } : {},
    };
    return {
      switchToHttp: () => ({
        getRequest: () => req,
      }),
    } as unknown as ExecutionContext;
  };

  it('menolak jika header Authorization tidak diisi', async () => {
    await expect(guard.canActivate(createContext())).rejects.toThrow(
      new UnauthorizedException('Header Authorization wajib diisi'),
    );
  });

  it('menolak skema selain Basic atau Bearer', async () => {
    await expect(guard.canActivate(createContext('ApiKey 123'))).rejects.toThrow(
      new UnauthorizedException(
        'Skema autentikasi tidak didukung (Gunakan Basic/Bearer)',
      ),
    );
  });

  it('meneruskan skema Basic ke BasicAuthGuard', async () => {
    const basic = `Basic ${Buffer.from('admin:secret').toString('base64')}`;
    await expect(guard.canActivate(createContext(basic))).resolves.toBe(true);
  });

  it('meneruskan skema Bearer ke JwtAuthGuard', async () => {
    const spy = vi
      .spyOn(
        (guard as unknown as { jwtAuthGuard: { canActivate: () => unknown } })
          .jwtAuthGuard,
        'canActivate',
      )
      .mockResolvedValue(true);

    await expect(
      guard.canActivate(createContext('Bearer valid.token')),
    ).resolves.toBe(true);
    expect(spy).toHaveBeenCalledOnce();
    spy.mockRestore();
  });
});
