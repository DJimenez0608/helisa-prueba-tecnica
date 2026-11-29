import {
  ArgumentsHost,
  BadRequestException,
  HttpException,
  HttpStatus,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { DomainErrorType } from '../../domain/errors/domain-error-type.js';
import { DomainError } from '../../domain/errors/domain.error.js';
import { GlobalExceptionFilter } from './global-exception.filter.js';

class SampleBusinessRuleError extends DomainError {
  readonly type = DomainErrorType.BUSINESS_RULE_VIOLATION;
  readonly code = 'SAMPLE_RULE_BROKEN';

  constructor() {
    super('Se incumplió una regla de ejemplo.', { reason: 'sample' });
  }
}

function createHttpHost() {
  const json = vi.fn();
  const status = vi.fn().mockReturnValue({ json });
  const host = {
    switchToHttp: () => ({
      getRequest: () => ({ url: '/sample' }),
      getResponse: () => ({ status }),
    }),
  } as unknown as ArgumentsHost;
  return { host, status, json };
}

describe('GlobalExceptionFilter', () => {
  const filter = new GlobalExceptionFilter();

  it.each([
    [DomainErrorType.INVALID_INPUT, HttpStatus.BAD_REQUEST],
    [DomainErrorType.UNAUTHENTICATED, HttpStatus.UNAUTHORIZED],
    [DomainErrorType.FORBIDDEN, HttpStatus.FORBIDDEN],
    [DomainErrorType.NOT_FOUND, HttpStatus.NOT_FOUND],
    [DomainErrorType.CONFLICT, HttpStatus.CONFLICT],
    [DomainErrorType.BUSINESS_RULE_VIOLATION, HttpStatus.UNPROCESSABLE_ENTITY],
  ])('answers a %s domain error with HTTP %i', (type, expectedStatus) => {
    const { host, status } = createHttpHost();
    const error = Object.assign(new SampleBusinessRuleError(), { type });

    filter.catch(error, host);

    expect(status).toHaveBeenCalledWith(expectedStatus);
  });

  it('keeps the code, message and details of a domain error', () => {
    const { host, json } = createHttpHost();

    filter.catch(new SampleBusinessRuleError(), host);

    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 422,
        code: 'SAMPLE_RULE_BROKEN',
        message: 'Se incumplió una regla de ejemplo.',
        details: { reason: 'sample' },
        path: '/sample',
      }),
    );
  });

  it('lists every validation message of a rejected DTO', () => {
    const { host, status, json } = createHttpHost();

    filter.catch(new BadRequestException(['email must be an email']), host);

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'VALIDATION_FAILED',
        details: { errors: ['email must be an email'] },
      }),
    );
  });

  it('names the code of any other HttpException after its status', () => {
    const { host, json } = createHttpHost();

    filter.catch(new NotFoundException('Cannot GET /nope'), host);

    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 404, code: 'NOT_FOUND' }),
    );
  });

  it('tells a request without credentials to sign in', () => {
    const { host, json } = createHttpHost();

    filter.catch(
      new HttpException(
        { message: 'Unauthorized', errorCode: 'missing_credentials' },
        401,
      ),
      host,
    );

    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 401, code: 'MISSING_CREDENTIALS' }),
    );
  });

  it('hides the details of an unexpected error behind a 500', () => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const { host, status, json } = createHttpHost();

    filter.catch(new Error('connection refused at 10.0.0.1'), host);

    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'INTERNAL_SERVER_ERROR',
        message: expect.not.stringContaining('10.0.0.1'),
      }),
    );
  });
});
