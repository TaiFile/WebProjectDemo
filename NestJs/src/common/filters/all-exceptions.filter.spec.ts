import { Logger, NotFoundException } from '@nestjs/common';
import { AllExceptionsFilter } from './all-exceptions.filter';

function handle(exception: unknown) {
  const response = { status: jest.fn().mockReturnThis(), json: jest.fn() };
  const host = {
    switchToHttp: () => ({
      getResponse: () => response,
      getRequest: () => ({ url: '/x', method: 'GET' }),
    }),
  };
  new AllExceptionsFilter().catch(exception, host as any);
  return { status: response.status.mock.calls[0][0], body: response.json.mock.calls[0][0] };
}

beforeEach(() => jest.spyOn(Logger.prototype, 'error').mockImplementation());

it('esconde do cliente a mensagem de erros internos', () => {
  const { status, body } = handle(new Error('senha do banco: 123'));
  expect(status).toBe(500);
  expect(body.message).toBe('Internal server error');
});

it('mantém status e mensagem das exceções HTTP', () => {
  const { status, body } = handle(new NotFoundException('Produto não encontrado'));
  expect(status).toBe(404);
  expect(body.message.message).toBe('Produto não encontrado');
});
