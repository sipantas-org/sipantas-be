import type { CallHandler, ExecutionContext } from '@nestjs/common';
import { lastValueFrom, of } from 'rxjs';
import { TransformInterceptor } from './transform.interceptor.js';

describe('TransformInterceptor', () => {
  const interceptor = new TransformInterceptor();

  const createContext = (statusCode = 200, errors?: unknown) =>
    ({
      switchToHttp: () => ({
        getResponse: () => ({ statusCode, errors }),
      }),
    }) as unknown as ExecutionContext;

  const nextReturning = (payload: unknown): CallHandler => ({
    handle: () => of(payload),
  });

  it('membungkus data standar ke format ApiResponse', async () => {
    const result = await lastValueFrom(
      interceptor.intercept(
        createContext(200),
        nextReturning({ id: 1, name: 'Banjir' }),
      ),
    );

    expect(result).toEqual({
      statusCode: 200,
      success: true,
      message: 'Success',
      errors: null,
      data: { id: 1, name: 'Banjir' },
      timestamp: expect.stringMatching(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/),
    });
    expect(result).not.toHaveProperty('pagination');
  });

  it('mengekstrak custom message dan inner data jika keduanya ada', async () => {
    const result = await lastValueFrom(
      interceptor.intercept(
        createContext(201),
        nextReturning({ message: 'Created', data: { id: 10 } }),
      ),
    );

    expect(result).toMatchObject({
      statusCode: 201,
      success: true,
      message: 'Created',
      data: { id: 10 },
    });
  });

  it('menyertakan field pagination saat payload memakai key pagination atau meta', async () => {
    const pagination = { total: 2, page: 1, limit: 10 };
    const result = await lastValueFrom(
      interceptor.intercept(
        createContext(200),
        nextReturning({ data: [{ id: 1 }], meta: pagination }),
      ),
    );

    expect(result).toMatchObject({
      statusCode: 200,
      success: true,
      data: [{ id: 1 }],
      pagination,
    });
  });

  it('mengubah undefined menjadi data: null', async () => {
    const result = await lastValueFrom(
      interceptor.intercept(createContext(200), nextReturning(undefined)),
    );

    expect(result.data).toBeNull();
  });
});
