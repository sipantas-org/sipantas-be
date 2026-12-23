import { UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BlobTokenAuthGuard } from './blob-token-auth.guard.js';

describe('BlobTokenAuthGuard', () => {
  const config = {
    get: (key: string) =>
      ({ BASIC_AUTH_USER: 'user', BASIC_AUTH_PASS: 'pass' })[key],
  } as unknown as ConfigService;
  const guard = new BlobTokenAuthGuard(config);

  const contextFor = (body: unknown, authorization?: string) =>
    ({
      switchToHttp: () => ({
        getRequest: () => ({ body, headers: { authorization } }),
      }),
    }) as unknown as ExecutionContext;

  const basic = (user: string, pass: string) =>
    'Basic ' + Buffer.from(`${user}:${pass}`).toString('base64');
  const tokenEvent = { type: 'blob.generate-client-token' };

  it('menolak permintaan token tanpa header Authorization', async () => {
    await expect(guard.canActivate(contextFor(tokenEvent))).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('menolak permintaan token dengan Basic Auth salah', async () => {
    await expect(
      guard.canActivate(contextFor(tokenEvent, basic('x', 'y'))),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('menolak skema Authorization selain Basic/Bearer', async () => {
    await expect(
      guard.canActivate(contextFor(tokenEvent, 'Token abc')),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('menerima permintaan token dengan Basic Auth benar', async () => {
    await expect(
      guard.canActivate(contextFor(tokenEvent, basic('user', 'pass'))),
    ).resolves.toBe(true);
  });

  it('meneruskan Bearer token ke validasi JWT', async () => {
    const jwtSpy = vi
      .spyOn(
        (guard as unknown as { jwtAuthGuard: { canActivate: () => unknown } })
          .jwtAuthGuard,
        'canActivate',
      )
      .mockResolvedValue(true);

    await expect(
      guard.canActivate(contextFor(tokenEvent, 'Bearer some.jwt.token')),
    ).resolves.toBe(true);
    expect(jwtSpy).toHaveBeenCalledOnce();
    jwtSpy.mockRestore();
  });

  it('meloloskan callback upload-completed dari Vercel tanpa Authorization', async () => {
    await expect(
      guard.canActivate(contextFor({ type: 'blob.upload-completed' })),
    ).resolves.toBe(true);
  });
});
