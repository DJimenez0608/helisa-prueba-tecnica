import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { DomainError } from '../../domain/errors/domain.error.js';
import { HTTP_STATUS_BY_DOMAIN_ERROR_TYPE } from './domain-error-http-status.js';
import { ErrorResponseDto } from './error-response.dto.js';

type ErrorResponseContent = Pick<
  ErrorResponseDto,
  'statusCode' | 'code' | 'message' | 'details'
>;

interface HttpExceptionBody {
  message?: string | string[];
  errorCode?: string;
}

/**
 * Convierte cualquier error lanzado en la aplicación en una respuesta con la
 * forma de {@link ErrorResponseDto}:
 * - `DomainError`: el código HTTP sale de su `type`.
 * - `HttpException` (validación de DTOs, autenticación, etc.): se conserva su código HTTP.
 * - Cualquier otro error: 500, sin exponer detalles internos.
 */
@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();

    const content = this.buildErrorResponseContent(exception);
    const body: ErrorResponseDto = {
      ...content,
      path: request.url,
      timestamp: new Date().toISOString(),
    };

    response.status(content.statusCode).json(body);
  }

  private buildErrorResponseContent(exception: unknown): ErrorResponseContent {
    if (exception instanceof DomainError) {
      return this.fromDomainError(exception);
    }
    if (exception instanceof HttpException) {
      return this.fromHttpException(exception);
    }
    this.logger.error(exception);
    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Ocurrió un error inesperado. Intenta de nuevo más tarde.',
    };
  }

  private fromDomainError(error: DomainError): ErrorResponseContent {
    return {
      statusCode: HTTP_STATUS_BY_DOMAIN_ERROR_TYPE[error.type],
      code: error.code,
      message: error.message,
      details: error.details,
    };
  }

  private fromHttpException(exception: HttpException): ErrorResponseContent {
    const statusCode = exception.getStatus();
    const body = exception.getResponse();

    if (typeof body === 'string') {
      return {
        statusCode,
        code: this.codeFromHttpStatus(statusCode),
        message: body,
      };
    }

    const { message, errorCode } = body as HttpExceptionBody;
    if (statusCode === HttpStatus.UNAUTHORIZED) {
      return this.fromAuthenticationGuardRejection(errorCode);
    }
    if (Array.isArray(message)) {
      return {
        statusCode,
        code: 'VALIDATION_FAILED',
        message: 'Los datos enviados no son válidos.',
        details: { errors: message },
      };
    }

    return {
      statusCode,
      code: errorCode?.toUpperCase() ?? this.codeFromHttpStatus(statusCode),
      message: message ?? exception.message,
    };
  }

  /** El guard global de autenticación responde 401 sin token o con un token inválido/expirado. */
  private fromAuthenticationGuardRejection(
    errorCode: string | undefined,
  ): ErrorResponseContent {
    if (errorCode === 'missing_credentials') {
      return {
        statusCode: HttpStatus.UNAUTHORIZED,
        code: 'MISSING_CREDENTIALS',
        message: 'Debes iniciar sesión para realizar esta acción.',
      };
    }
    return {
      statusCode: HttpStatus.UNAUTHORIZED,
      code: 'INVALID_TOKEN',
      message: 'La sesión no es válida o expiró. Inicia sesión de nuevo.',
    };
  }

  private codeFromHttpStatus(statusCode: number): string {
    return (HttpStatus[statusCode] as string | undefined) ?? 'HTTP_ERROR';
  }
}
