import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import { SurveyorGuard } from './surveyor.guard.js';

describe('SurveyorGuard', () => {
  const guard = new SurveyorGuard();

  const createContext = (user?: unknown) =>
    ({
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
    }) as unknown as ExecutionContext;

  it('menolak jika user tidak ada atau bukan surveyor', () => {
    expect(() => guard.canActivate(createContext(undefined))).toThrow(
      new ForbiddenException('Access denied. Surveyor role required.'),
    );
    expect(() =>
      guard.canActivate(createContext({ sub: 1, userType: 'admin' })),
    ).toThrow(
      new ForbiddenException('Access denied. Surveyor role required.'),
    );
  });

  it('mengizinkan jika user bertipe surveyor', () => {
    expect(
      guard.canActivate(createContext({ sub: 2, userType: 'surveyor' })),
    ).toBe(true);
  });
});
