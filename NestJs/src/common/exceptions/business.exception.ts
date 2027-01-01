import { BadRequestException } from '@nestjs/common';

export class BusinessException extends BadRequestException {
  constructor(message: string, code?: string) {
    super({
      statusCode: 400,
      message,
      error: 'Business Error',
      code: code || 'BUSINESS_ERROR',
    });
  }
}
