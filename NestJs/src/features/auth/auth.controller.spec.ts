import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

let app: INestApplication;
const service = { login: jest.fn(), register: jest.fn() };
const bodies = {
  login: { email: 'ana@example.com', password: 'errada' },
  register: { email: 'ana@example.com', password: 'segredo12', name: 'Ana' },
};

beforeEach(async () => {
  jest.clearAllMocks();
  const module = await Test.createTestingModule({
    controllers: [AuthController],
    providers: [{ provide: AuthService, useValue: service }],
  }).compile();
  app = module.createNestApplication();
  await app.init();
});

afterEach(() => {
  jest.restoreAllMocks();
  return app.close();
});

const post = (url: string, body: object) => request(app.getHttpServer()).post(url).send(body);

it.each(['login', 'register'] as const)('limita tentativas em %s', async (route) => {
  for (let i = 0; i < 10; i++) {
    expect((await post(`/auth/${route}`, bodies[route])).status).toBeLessThan(300);
  }

  const { headers } = await post(`/auth/${route}`, bodies[route]).expect(429);
  expect(Number(headers['retry-after'])).toBeGreaterThan(0);
  await post(`/AUTH/${route}/`, bodies[route]).expect(429);
  expect(service[route]).toHaveBeenCalledTimes(10);

  const other = route === 'login' ? 'register' : 'login';
  expect((await post(`/auth/${other}`, bodies[other])).status).toBeLessThan(300);

  const later = Date.now() + 60_000;
  jest.spyOn(Date, 'now').mockReturnValue(later);
  expect((await post(`/auth/${route}`, bodies[route])).status).toBeLessThan(300);
});
