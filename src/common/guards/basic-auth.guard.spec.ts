import { UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BasicAuthGuard } from './basic-auth.guard.js';

describe('BasicAuthGuard', () => {
  const configService = {
    get: (key: string) =>
      ({ BASIC_AUTH_USER: 'sipantas', BASIC_AUTH_PASS: 'rahasia' })[key],
  } as unknown as ConfigService;

  const guard = new BasicAuthGuard(configService);

  const createContext = (authorization?: string) => {
    const req: Record<string, unknown> = {
      headers: authorization ? { authorization } : {},
    };
    const ctx = {
      switchToHttp: () => ({
        getRequest: () => req,
      }),
    } as unknown as ExecutionContext;
    return { ctx, req };
  };

  const basicHeader = (user: string, pass: string) =>
    `Basic ${Buffer.from(`${user}:${pass}`).toString('base64')}`;

  it('menolak jika header Authorization tidak ada atau bukan skema Basic', () => {
    expect(() => guard.canActivate(createContext().ctx)).toThrow(
      new UnauthorizedException('Basic authentication header is missing'),
    );
    expect(() =>
      guard.canActivate(createContext('Bearer token').ctx),
    ).toThrow(
      new UnauthorizedException('Basic authentication header is missing'),
    );
  });

  it('menolak jika kredensial Basic Auth salah', () => {
    expect(() =>
      guard.canActivate(createContext(basicHeader('sipantas', 'salah')).ctx),
    ).toThrow(
      new UnauthorizedException('Invalid basic authentication credentials'),
    );
  });

  it('mengizinkan jika kredensial benar dan menyematkan user ke request', () => {
    const { ctx, req } = createContext(basicHeader('sipantas', 'rahasia'));

    expect(guard.canActivate(ctx)).toBe(true);
    expect(req['user']).toEqual({
      username: 'sipantas',
      role: 'system',
      authType: 'basic',
    });
  });
});
