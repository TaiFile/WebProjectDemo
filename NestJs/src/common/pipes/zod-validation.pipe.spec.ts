import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';
import { ZodValidationPipe } from './zod-validation.pipe';

describe('ZodValidationPipe', () => {
  const pipe = new ZodValidationPipe(z.object({ user: z.object({ email: z.string().email() }) }));

  it('retorna o valor validado', () => {
    const value = { user: { email: 'ana@example.com' } };
    expect(pipe.transform(value)).toEqual(value);
  });

  it('lança 400 com o caminho de cada campo inválido', () => {
    expect.assertions(2);
    try {
      pipe.transform({ user: { email: 'x' } });
    } catch (error) {
      expect(error).toBeInstanceOf(BadRequestException);
      expect(error.getResponse()).toEqual({
        message: 'Erro de validação',
        errors: [{ path: 'user.email', message: expect.any(String) }],
      });
    }
  });
});
