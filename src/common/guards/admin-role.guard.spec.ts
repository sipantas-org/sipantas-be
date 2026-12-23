import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AdminRole } from '../../generated/prisma/enums.js';
import { AdminRoleGuard } from './admin-role.guard.js';

describe('AdminRoleGuard', () => {
  const getAllAndOverrideMock = vi.fn();
  const reflector = {
    getAllAndOverride: getAllAndOverrideMock,
  } as unknown as Reflector;

  const guard = new AdminRoleGuard(reflector);

  const createContext = (user?: unknown) =>
    ({
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
    }) as unknown as ExecutionContext;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('menolak jika user tidak ada atau bukan tipe admin', () => {
    getAllAndOverrideMock.mockReturnValue(undefined);

    expect(() => guard.canActivate(createContext(undefined))).toThrow(
      new ForbiddenException('Admin access required'),
    );
    expect(() =>
      guard.canActivate(createContext({ sub: 1, userType: 'surveyor' })),
    ).toThrow(new ForbiddenException('Admin access required'));
    expect(() =>
      guard.canActivate(createContext({ sub: 1, userType: 'admin' })),
    ).toThrow(new ForbiddenException('Admin access required'));
  });

  it('mengizinkan admin apapun jika decorator role tidak diset', () => {
    getAllAndOverrideMock.mockReturnValue(undefined);

    expect(
      guard.canActivate(
        createContext({
          sub: 1,
          userType: 'admin',
          role: AdminRole.Monitoring,
        }),
      ),
    ).toBe(true);
  });

  it('menolak admin yang rolenya tidak termasuk allowedRoles', () => {
    getAllAndOverrideMock.mockReturnValue([
      AdminRole.Administrator,
    ]);

    expect(() =>
      guard.canActivate(
        createContext({
          sub: 1,
          userType: 'admin',
          role: AdminRole.Monitoring,
        }),
      ),
    ).toThrow(new ForbiddenException('Insufficient role'));
  });

  it('mengizinkan admin jika rolenya termasuk allowedRoles', () => {
    getAllAndOverrideMock.mockReturnValue([
      AdminRole.Administrator,
    ]);

    expect(
      guard.canActivate(
        createContext({
          sub: 1,
          userType: 'admin',
          role: AdminRole.Administrator,
        }),
      ),
    ).toBe(true);
  });
});
