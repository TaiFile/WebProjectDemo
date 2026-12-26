import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { MailService } from './mail.service';

jest.mock('nodemailer');

it.each([
  ['465', 465, true],
  ['587', 587, false],
  [undefined, 587, false],
])('MAIL_PORT=%s usa porta %s e secure=%s', async (MAIL_PORT, port, secure) => {
  // Variáveis de ambiente chegam como string
  const config = { MAIL_HOST: 'smtp', MAIL_USER: 'u', MAIL_PASSWORD: 'p', MAIL_PORT };
  await new MailService(new ConfigService(config)).onModuleInit();
  expect(nodemailer.createTransport).toHaveBeenLastCalledWith(
    expect.objectContaining({ port, secure }),
  );
});
