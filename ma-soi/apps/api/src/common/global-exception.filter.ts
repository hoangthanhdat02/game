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
      response.status(status).json({
        error: {
          code: status === 429 ? 'RATE_LIMIT_EXCEEDED' : 'HTTP_ERROR',
          message: exception.message,
          requestId,
        },
      });
      return;
    }

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Hệ thống đang bận, vui lòng thử lại sau giây lát.',
        requestId,
      },
    });
  }
}
