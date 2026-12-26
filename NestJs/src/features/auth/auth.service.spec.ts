import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';

const dto = { email: 'a@x.com', password: 'segredo12', name: 'Ana' };

function setup(user: object | null = null) {
  const users = {
    emailExists: jest.fn().mockResolvedValue(!!user),
    findByEmail: jest.fn().mockResolvedValue(user),
    findByEmailConfirmationToken: jest.fn().mockResolvedValue(user),
    confirmEmail: jest.fn(),
    create: jest.fn().mockImplementation(async (data) => ({ id: 'u1', ...data })),
    delete: jest.fn(),
  };
  const mail = { sendConfirmationEmail: jest.fn() };
  const jwt = { sign: jest.fn().mockReturnValue('token') };
  return { users, mail, jwt, service: new AuthService(users as any, jwt as any, mail as any) };
}

const savedUser = async (emailConfirmed: boolean) => ({
  id: 'u1',
  email: dto.email,
  name: dto.name,
  password: await bcrypt.hash(dto.password, 4),
  emailConfirmed,
});

describe('register', () => {
  it('grava a senha com hash antes de enviar o email', async () => {
    const { users, mail, service } = setup();
    const { user } = await service.register(dto);

    const saved = users.create.mock.calls[0][0];
    expect(await bcrypt.compare(dto.password, saved.password)).toBe(true);
    expect(mail.sendConfirmationEmail).toHaveBeenCalledWith(
      dto.email,
      saved.emailConfirmationToken,
    );
    expect(users.create.mock.invocationCallOrder[0]).toBeLessThan(
      mail.sendConfirmationEmail.mock.invocationCallOrder[0],
    );
    expect(user).toEqual({ id: 'u1', email: dto.email, name: dto.name });
    expect(users.delete).not.toHaveBeenCalled();
  });

  it('remove o usuário se o email de confirmação falhar', async () => {
    const { users, mail, service } = setup();
    mail.sendConfirmationEmail.mockRejectedValue(new Error('smtp'));
    await expect(service.register(dto)).rejects.toThrow('smtp');
    expect(users.delete).toHaveBeenCalledWith('u1');
  });

  it('recusa email já cadastrado', async () => {
    const { users, service } = setup({});
    await expect(service.register(dto)).rejects.toThrow(BadRequestException);
    expect(users.create).not.toHaveBeenCalled();
  });
});

describe('login', () => {
  it('devolve o token com o id do usuário', async () => {
    const { jwt, service } = setup(await savedUser(true));
    expect((await service.login(dto)).accessToken).toBe('token');
    expect(jwt.sign).toHaveBeenCalledWith({ sub: 'u1', email: dto.email });
  });

  it('recusa senha errada e email desconhecido', async () => {
    const { service } = setup(await savedUser(true));
    await expect(service.login({ ...dto, password: 'errada' })).rejects.toThrow(
      UnauthorizedException,
    );
    await expect(setup().service.login(dto)).rejects.toThrow(UnauthorizedException);
  });

  it('exige email confirmado', async () => {
    const { service } = setup(await savedUser(false));
    await expect(service.login(dto)).rejects.toThrow(BadRequestException);
  });
});

it('confirmEmail recusa token inválido', async () => {
  const { users, service } = setup();
  await expect(service.confirmEmail('x')).rejects.toThrow(BadRequestException);
  expect(users.confirmEmail).not.toHaveBeenCalled();
});
