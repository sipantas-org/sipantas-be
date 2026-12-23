import { HttpStatus, type ArgumentsHost } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaClientExceptionFilter } from './prisma-exception.filter.js';

describe('PrismaClientExceptionFilter', () => {
  const filter = new PrismaClientExceptionFilter();

  const createHost = (body: Record<string, unknown> = {}, url = '/api/test') => {
    const jsonMock = vi.fn();
    const statusMock = vi.fn().mockReturnValue({ json: jsonMock });
    const host = {
      switchToHttp: () => ({
        getResponse: () => ({ status: statusMock }),
        getRequest: () => ({ body, url }),
      }),
    } as unknown as ArgumentsHost;

    return { host, statusMock, jsonMock };
  };

  const makePrismaError = (code: string, meta?: Record<string, unknown>) =>
    new Prisma.PrismaClientKnownRequestError('Prisma error', {
      code,
      clientVersion: '7.0.0',
      meta,
    });

  it('menangani P2002 (unique constraint) dari meta.target dan body request', () => {
    const { host, statusMock, jsonMock } = createHost(
      { Disaster_Code: 'BNC202610-001' },
      '/disasters',
    );

    filter.catch(
      makePrismaError('P2002', {
        modelName: 'Disaster',
        target: ['Disaster_Code'],
      }),
      host,
    );

    expect(statusMock).toHaveBeenCalledWith(HttpStatus.CONFLICT);
    expect(jsonMock).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 409,
        message: 'Resource already exists',
        model: 'Disaster',
        errors: [
          "Disaster Code 'BNC202610-001' already exists on model 'Disaster'",
        ],
        path: '/disasters',
      }),
    );
  });

  it('menangani P2002 dengan driverAdapterError fallback constraint name', () => {
    const { host, statusMock, jsonMock } = createHost({}, '/users');

    filter.catch(
      makePrismaError('P2002', {
        driverAdapterError: {
          cause: {
            originalMessage:
              'duplicate key value violates unique constraint "UserAdmin_email_key"',
          },
        },
      }),
      host,
    );

    expect(statusMock).toHaveBeenCalledWith(HttpStatus.CONFLICT);
    expect(jsonMock).toHaveBeenCalledWith(
      expect.objectContaining({
        model: 'UserAdmin',
        errors: ["email already exists on model 'UserAdmin'"],
      }),
    );
  });

  it('menangani P2003 (foreign key violation) dengan 400 Bad Request', () => {
    const { host, statusMock, jsonMock } = createHost({}, '/surveys');

    filter.catch(
      makePrismaError('P2003', {
        modelName: 'Survey',
        field_name: 'disaster_id',
      }),
      host,
    );

    expect(statusMock).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(jsonMock).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 400,
        message: 'Foreign key constraint violation',
        errors: [
          "Foreign key constraint failed on disaster id on model 'Survey'",
        ],
      }),
    );
  });

  it('menangani P2025 (record not found) dengan 404 Not Found', () => {
    const { host, statusMock, jsonMock } = createHost({}, '/sectors/99');

    filter.catch(
      makePrismaError('P2025', {
        modelName: 'Sector',
      }),
      host,
    );

    expect(statusMock).toHaveBeenCalledWith(HttpStatus.NOT_FOUND);
    expect(jsonMock).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 404,
        message: 'Record not found',
        errors: ["Record to update or delete not found in model 'Sector'"],
      }),
    );
  });

  it('menangani kode error Prisma lain dengan 500 Internal Server Error', () => {
    const { host, statusMock, jsonMock } = createHost({}, '/unknown');

    filter.catch(
      makePrismaError('P2010', { modelName: 'Disaster' }),
      host,
    );

    expect(statusMock).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(jsonMock).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 500,
        message: "Database error occurred (P2010) on model 'Disaster'",
      }),
    );
  });
});
