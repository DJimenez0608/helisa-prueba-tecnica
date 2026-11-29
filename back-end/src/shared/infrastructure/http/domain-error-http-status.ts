import { HttpStatus } from '@nestjs/common';
import { DomainErrorType } from '../../domain/errors/domain-error-type.js';

export const HTTP_STATUS_BY_DOMAIN_ERROR_TYPE: Record<
  DomainErrorType,
  HttpStatus
> = {
  [DomainErrorType.INVALID_INPUT]: HttpStatus.BAD_REQUEST,
  [DomainErrorType.UNAUTHENTICATED]: HttpStatus.UNAUTHORIZED,
  [DomainErrorType.FORBIDDEN]: HttpStatus.FORBIDDEN,
  [DomainErrorType.NOT_FOUND]: HttpStatus.NOT_FOUND,
  [DomainErrorType.CONFLICT]: HttpStatus.CONFLICT,
  [DomainErrorType.BUSINESS_RULE_VIOLATION]: HttpStatus.UNPROCESSABLE_ENTITY,
};
