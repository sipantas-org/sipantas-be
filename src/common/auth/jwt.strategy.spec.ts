import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import { JwtStrategy } from './jwt.strategy.js';
import type { AuthService } from '../../modules/auth/auth.service.js';
import type { JwtPayload } from '../interfaces/jwt-payload.interface.js';

describe('JwtStrategy', () => {
  const configService = {
    getOrThrow: vi.fn().mockReturnValue('test-jwt-secret'),
  } as unknown as ConfigService;

  const isTokenActiveInHistoryMock = vi.fn();
  const authService = {
    isTokenActiveInHistory: isTokenActiveInHistoryMock,
  } as unknown as AuthService;

  let strategy: JwtStrategy;

  beforeEach(() => {
    vi.clearAllMocks();
    strategy = new JwtStrategy(authService, configService);
  });

  const payload: JwtPayload = {
    sub: 1,
    email: 'admin@example.com',
    userType: 'admin',
  };

  it('melempar UnauthorizedException jika Bearer token tidak ada di request', async () => {
    const req = { headers: {} } as unknown as Request;

    await expect(strategy.validate(req, payload)).rejects.toThrow(
      new UnauthorizedException('Authentication token not provided'),
    );
  });

  it('melempar UnauthorizedException jika sesi token tidak aktif di login history', async () => {
    isTokenActiveInHistoryMock.mockResolvedValue(false);
    const req = {
      headers: { authorization: 'Bearer invalid.jwt.token' },
    } as unknown as Request;

    await expect(strategy.validate(req, payload)).rejects.toThrow(
      new UnauthorizedException('Session is invalid or logged out'),
    );
    expect(isTokenActiveInHistoryMock).toHaveBeenCalledWith(
      'invalid.jwt.token',
      payload,
    );
  });

  it('mengembalikan payload jika token aktif di login history', async () => {
    isTokenActiveInHistoryMock.mockResolvedValue(true);
    const req = {
      headers: { authorization: 'Bearer valid.jwt.token' },
    } as unknown as Request;

    await expect(strategy.validate(req, payload)).resolves.toEqual(payload);
  });
});
