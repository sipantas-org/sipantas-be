import {
  BadRequestException,
  HttpStatus,
  Logger,
  NotFoundException,
  type ArgumentsHost,
} from '@nestjs/common';
import { HttpExceptionFilter } from './http-exception.filter.js';

describe('HttpExceptionFilter', () => {
  let filter: HttpExceptionFilter;
  let jsonMock: ReturnType<typeof vi.fn>;
  let statusMock: ReturnType<typeof vi.fn>;

  const createHost = (method = 'GET', url = '/api/test') => {
    jsonMock = vi.fn();
    statusMock = vi.fn().mockReturnValue({ json: jsonMock });
    return {
      switchToHttp: () => ({
        getResponse: () => ({ status: statusMock }),
        getRequest: () => ({ method, url }),
      }),
    } as unknown as ArgumentsHost;
  };

  beforeEach(() => {
    filter = new HttpExceptionFilter();
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('memformat HttpException dengan pesan string', () => {
    const host = createHost('GET', '/surveys/99');
    filter.catch(new NotFoundException('Survey tidak ditemukan'), host);

    expect(statusMock).toHaveBeenCalledWith(HttpStatus.NOT_FOUND);
    expect(jsonMock).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 404,
        success: false,
        message: 'Survey tidak ditemukan',
        data: null,
        errors: null,
        path: '/surveys/99',
        timestamp: expect.stringMatching(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/),
      }),
    );
  });

  it('memformat validation errors array menjadi "Error Validation" dan mengganti underscore', () => {
    const host = createHost('POST', '/surveys');
    filter.catch(
      new BadRequestException({
        message: ['disaster_id must be a number', 'nik should not be empty'],
      }),
      host,
    );

    expect(statusMock).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(jsonMock).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 400,
        success: false,
        message: 'Error Validation',
        errors: ['disaster id must be a number', 'nik should not be empty'],
      }),
    );
  });

  it('menangani exception non-HttpException sebagai 500 Internal Server Error', () => {
    const host = createHost('POST', '/crash');
    filter.catch(new Error('DB connection lost'), host);

    expect(statusMock).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(jsonMock).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 500,
        success: false,
        message: 'Internal server error',
        errors: null,
        path: '/crash',
      }),
    );
  });
});
