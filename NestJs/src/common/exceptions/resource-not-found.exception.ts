import { NotFoundException } from '@nestjs/common';

export class ResourceNotFoundException extends NotFoundException {
  constructor(resource: string, identifier?: string) {
    const message = identifier
      ? `${resource} with id ${identifier} not found`
      : `${resource} not found`;

    super({
      statusCode: 404,
      message,
      error: 'Not Found',
      code: 'RESOURCE_NOT_FOUND',
    });
  }
}
