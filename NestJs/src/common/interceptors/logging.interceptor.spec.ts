import { Logger } from '@nestjs/common';
import { lastValueFrom, of } from 'rxjs';
import { LoggingInterceptor } from './logging.interceptor';

it('não grava o corpo da requisição no log', async () => {
  const log = jest.spyOn(Logger.prototype, 'log').mockImplementation();
  const request = { method: 'POST', url: '/api/auth/login', body: { password: 'segredo12' } };
  const context = {
    switchToHttp: () => ({ getRequest: () => request, getResponse: () => ({ statusCode: 200 }) }),
  };

  await lastValueFrom(
    new LoggingInterceptor().intercept(context as any, { handle: () => of('ok') }),
  );

  const output = JSON.stringify(log.mock.calls);
  expect(output).toContain('/api/auth/login');
  expect(output).not.toContain('segredo12');
});
