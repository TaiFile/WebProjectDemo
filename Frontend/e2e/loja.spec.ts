import { expect, type Page, test } from '@playwright/test';

async function signIn(page: Page, email: string) {
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Senha').fill('demo1234');
  await page.getByRole('main').getByRole('button', { name: 'Entrar' }).click();
}

test('encontra produtos por busca, preço e ordem', async ({ page }) => {
  await page.goto('/loja');
  const names = page.getByRole('main').getByRole('listitem').getByRole('heading');

  await page.getByRole('searchbox').fill('aura');
  await page.getByRole('button', { name: 'Buscar' }).click();
  await expect(names).toHaveText(['Aura Max', 'Aura Mini']);
  await page.getByLabel('Ordenar por').selectOption('Menor preço');
  await expect(names).toHaveText(['Aura Mini', 'Aura Max']);
  await page.getByRole('button', { name: 'R$ 2.000 a R$ 5.000' }).click();
  await expect(page.getByText('Nenhum produto encontrado')).toBeVisible();

  await page.goBack();
  await expect(names).toHaveText(['Aura Mini', 'Aura Max']);
});

test('compra: pede login, volta ao pedido e vai ao pagamento sem enviar preço', async ({ page }) => {
  await page.route('**/api/payments/checkout', (route) =>
    route.fulfill({ status: 201, json: { initPoint: '/loja?pagamento=simulado' } }),
  );
  await page.goto('/');
  await page.getByRole('link', { name: 'Saiba mais sobre Lâmina 14' }).click();
  await page.getByRole('button', { name: 'Aumentar' }).click();
  await page.getByRole('main').getByRole('link', { name: 'Comprar' }).last().click();
  await signIn(page, 'cliente@demo.local');

  await expect(page.getByRole('main')).toContainText('18.598,00');
  const request = page.waitForRequest('**/api/payments/checkout');
  await page.getByRole('button', { name: 'Pagar com MercadoPago' }).click();
  expect((await request).postDataJSON()).toEqual({ productId: 'demo-notebook', quantity: 2 });
  await expect(page).toHaveURL('/loja?pagamento=simulado');
});

test('vende: cadastra uma vez só, publica a foto sem a localização, edita e exclui', async ({ page }) => {
  const name = `Teste ${Date.now()}`;
  const row = page.getByRole('listitem').filter({ hasText: name });
  const photo = page.getByLabel('Foto');
  const save = page.getByRole('button', { name: 'Salvar' });
  await page.goto('/vender');
  await signIn(page, 'cliente@demo.local');

  await page.getByRole('button', { name: 'Cadastrar produto' }).click();
  await page.getByLabel('Nome').fill(name);
  await page.getByLabel('Preço (R$)').fill('19.90');
  await photo.setInputFiles('e2e/foto-invalida.png');
  await save.click();
  await expect(page.getByRole('alert')).toContainText('Não foi possível abrir essa foto');

  await photo.setInputFiles('e2e/foto-com-localizacao.jpg');
  await save.click();
  await expect(save).toBeHidden();
  await expect(row).toHaveCount(1);
  const url = await row.getByRole('img').getAttribute('src');
  const image = await page.request.get(url!);
  expect(image.headers()['content-type']).toBe('image/webp');
  expect((await image.body()).includes('LOCALIZACAO-SECRETA')).toBe(false);

  await row.getByRole('button', { name: /Editar/ }).click();
  await page.getByLabel('Preço (R$)').fill('25');
  await save.click();
  await expect(row).toContainText('25,00');
  await expect(row.getByRole('img')).toBeVisible();

  page.on('dialog', (dialog) => dialog.accept());
  await row.getByRole('button', { name: /Excluir/ }).click();
  await expect(row).toHaveCount(0);
});

test('mostra a recusa real da API no login', async ({ page }) => {
  await page.goto('/entrar');
  await signIn(page, 'ninguem@demo.local');
  await expect(page.getByRole('alert')).toContainText('Email ou senha inválidos');
});

test('cabe na tela do celular', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  for (const path of ['/', '/loja', '/produto/demo-notebook', '/entrar', '/criar-conta']) {
    await page.goto(path);
    await expect(page.getByRole('main').getByRole('heading').first()).toBeAttached();
    const outside = await page
      .locator('main :is(a, button, input, select, h1, h2)')
      .evaluateAll((elements) =>
        elements.filter((el) => el.getBoundingClientRect().right > innerWidth).map((el) => el.outerHTML),
      );
    expect(outside, path).toEqual([]);
  }
});
