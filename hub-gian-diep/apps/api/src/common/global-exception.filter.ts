import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { ZodError } from 'zod';
import { DomainException } from './domain-error';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request & { requestId?: string }>();
    const requestId = request.requestId ?? `req_${Date.now().toString(36)}`;

    if (exception instanceof DomainException) {
      response.status(exception.statusCode).json({
        error: {
          code: exception.code,
          message: exception.message,
          ...(exception.details ? { details: exception.details } : {}),
          requestId,
        },
      });
      return;
    }

    if (exception instanceof ZodError) {
      const details = exception.issues.map((issue) => ({
        field: issue.path.join('.') || undefined,
        issue: issue.message,
      }));
      response.status(HttpStatus.BAD_REQUEST).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: details[0]?.issue ?? 'Dữ liệu đầu vào không hợp lệ.',
          details,
          requestId,
        },
      });
      return;
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const message =
        typeof body === 'string'
          ? body
          : typeof body === 'object' && body !== null && 'message' in body
            ? Array.isArray((body as { message: unknown }).message)
              ? ((body as { message: string[] }).message[0] ?? 'Yêu cầu không hợp lệ.')
              : String((body as { message: unknown }).message)
            : exception.message;

      const code =
        status === HttpStatus.TOO_MANY_REQUESTS
          ? 'RATE_LIMIT_EXCEEDED'
          : status === HttpStatus.NOT_FOUND
            ? 'NOT_FOUND'
            : status === HttpStatus.UNAUTHORIZED
              ? 'UNAUTHORIZED'
              : status === HttpStatus.FORBIDDEN
                ? 'FORBIDDEN'
                : 'HTTP_ERROR';

      response.status(status).json({
        error: {
          code,
          message,
          requestId,
        },
      });
      return;
    }

    const errorMessage = exception instanceof Error ? exception.message : 'Unknown error';
    process.stderr.write(
      `${JSON.stringify({
        level: 'error',
        requestId,
        method: request.method,
        path: request.url,
        error: errorMessage,
        timestamp: new Date().toISOString(),
      })}\n`,
    );

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Hệ thống đang bận, vui lòng thử lại sau giây lát.',
        requestId,
      },
    });
  }
}
