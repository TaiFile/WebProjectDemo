import { ForbiddenException } from '@nestjs/common';

export class ForbiddenAccessException extends ForbiddenException {
  constructor(message: string = 'Access denied', code?: string) {
    super({
      statusCode: 403,
      message,
      error: 'Forbidden',
      code: code || 'FORBIDDEN_ACCESS',
    });
  }
}
