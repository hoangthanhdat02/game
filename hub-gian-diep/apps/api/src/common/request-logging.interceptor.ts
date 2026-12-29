import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import type { Request, Response } from 'express';
import { Observable, tap } from 'rxjs';
import { getEnv } from '../config/env';

@Injectable()
export class RequestLoggingInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') {
      return next.handle();
    }
    const http = context.switchToHttp();
    const req = http.getRequest<Request & { requestId?: string }>();
    const res = http.getResponse<Response>();

    const incomingId = req.headers['x-request-id'];
    const requestId =
      typeof incomingId === 'string' && incomingId.length > 0 && incomingId.length <= 64
        ? incomingId
        : `req_${randomBytes(8).toString('hex')}`;

    req.requestId = requestId;
    res.setHeader('x-request-id', requestId);

    const startedAt = Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          this.emitLog(requestId, req.method, req.originalUrl ?? req.url, res.statusCode, startedAt);
        },
        error: () => {
          this.emitLog(requestId, req.method, req.originalUrl ?? req.url, res.statusCode, startedAt);
        },
      }),
    );
  }

  private emitLog(
    requestId: string,
    method: string,
    path: string,
    statusCode: number,
    startedAt: number,
  ): void {
    if (getEnv().NODE_ENV === 'test') {
      return;
    }
    process.stdout.write(
      `${JSON.stringify({
        level: 'info',
        requestId,
        method,
        path,
        statusCode,
        latencyMs: Date.now() - startedAt,
        timestamp: new Date().toISOString(),
      })}\n`,
    );
  }
}
