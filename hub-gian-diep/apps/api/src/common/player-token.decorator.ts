import { createParamDecorator, ExecutionContext, HttpStatus } from '@nestjs/common';
import type { Request } from 'express';
import { DomainException } from './domain-error';

export function extractPlayerTokenFromRequest(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    if (token.length > 0) {
      return token;
    }
  }
  const customHeader = req.headers['x-player-token'];
  if (typeof customHeader === 'string' && customHeader.trim().length > 0) {
    return customHeader.trim();
  }
  return null;
}

export const OptionalPlayerToken = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string | null => {
    const request = ctx.switchToHttp().getRequest<Request>();
    return extractPlayerTokenFromRequest(request);
  },
);

export const RequiredPlayerToken = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest<Request>();
    const token = extractPlayerTokenFromRequest(request);
    if (!token) {
      throw new DomainException({
        statusCode: HttpStatus.UNAUTHORIZED,
        code: 'MISSING_PLAYER_TOKEN',
        message: 'Thiếu mã định danh người chơi. Vui lòng tham gia bàn chơi trước.',
      });
    }
    return token;
  },
);
