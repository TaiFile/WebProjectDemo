import { AuthService } from './auth.service';

it('remove o usuário se o email de confirmação falhar', async () => {
  const users = {
    emailExists: jest.fn().mockResolvedValue(false),
    create: jest.fn().mockResolvedValue({ id: 'u1' }),
    delete: jest.fn(),
  };
  const mail = { sendConfirmationEmail: jest.fn().mockRejectedValue(new Error('smtp')) };
  const service = new AuthService(users as any, {} as any, mail as any);

  await expect(
    service.register({ email: 'a@x.com', password: 'segredo12', name: 'Ana' }),
  ).rejects.toThrow('smtp');
  expect(users.delete).toHaveBeenCalledWith('u1');
});
