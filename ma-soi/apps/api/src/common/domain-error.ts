import { HttpStatus } from '@nestjs/common';

export class DomainException extends Error {
  public readonly statusCode: HttpStatus;
  public readonly code: string;

  constructor(params: { statusCode: HttpStatus; code: string; message: string }) {
    super(params.message);
    this.name = 'DomainException';
    this.statusCode = params.statusCode;
    this.code = params.code;
  }
}
