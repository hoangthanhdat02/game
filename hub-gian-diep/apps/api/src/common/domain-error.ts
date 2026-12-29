import { HttpStatus } from '@nestjs/common';

export interface ErrorDetailItem {
  field?: string;
  issue: string;
}

export class DomainException extends Error {
  public readonly statusCode: HttpStatus;
  public readonly code: string;
  public readonly details?: ErrorDetailItem[];

  constructor(params: {
    statusCode: HttpStatus;
    code: string;
    message: string;
    details?: ErrorDetailItem[];
  }) {
    super(params.message);
    this.name = 'DomainException';
    this.statusCode = params.statusCode;
    this.code = params.code;
    this.details = params.details;
  }
}
