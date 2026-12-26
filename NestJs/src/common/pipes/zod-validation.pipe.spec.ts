import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';
import { ZodValidationPipe } from './zod-validation.pipe';

it('responde 400 com os campos inválidos', () => {
  const pipe = new ZodValidationPipe(z.object({ email: z.string() }));

  try {
    pipe.transform({});
    throw new Error('deveria falhar');
  } catch (error) {
    expect(error).toBeInstanceOf(BadRequestException);
    expect(error.getResponse().errors[0].path).toBe('email');
  }
});
