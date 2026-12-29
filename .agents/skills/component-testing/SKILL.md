---
name: component-testing
description: Use ao criar, alterar ou corrigir teste no Frontend/ (Vitest, Testing Library ou Playwright), ao escolher entre teste de tela e de navegador, e quando um teste do front falha ou é intermitente.
---

# Testar o front

Quando testar e o que é obrigatório: `docs/TESTES.md`.

## Qual teste usar

| O que verificar | Ferramenta | Modelo |
|---|---|---|
| Função pura ou hook | Vitest | `products.test.ts`, `useLoad.test.ts` |
| Tela, navegação, formulário e estados de erro | Testing Library com a API simulada | `StorePage.test.tsx`, `SellPage.test.tsx` |
| Upload, imagem, layout e fluxo que depende da API real | Playwright | `e2e/loja.spec.ts` |

Comece pelo mais simples que pegaria o erro. No Playwright, só os fluxos principais.

## Tela com a API simulada

O teste abre o aplicativo inteiro na rota, com as rotas reais:

```tsx
it('explica quando o produto não existe', async () => {
  mockApi({ 'GET /products/p1': new Failure(404, 'Produto não encontrado') });
  openApp('/produto/p1');
  expect((await screen.findByRole('alert')).textContent).toContain('Produto não encontrado');
});
```

- `mockApi` responde por `MÉTODO /caminho`, sem `/api`. Aceita valor, função ou `Failure`. `sent('POST /products')` devolve o que foi enviado.
- `signIn()` abre a sessão. `product()` e `pageOf()` montam dados: passe só o que importa para o caso.
- Rota não simulada vira erro na tela. Se aparecer "Confira sua conexão", falta uma entrada em `mockApi`.
- Encontre pelo papel e pelo nome, como a pessoa: `getByRole('button', { name: 'Salvar' })`. Não use classe nem `data-testid`.
- Espere com `findBy` ou `waitFor`, nunca com tempo fixo.
- O projeto não tem `jest-dom`: compare `textContent`, `disabled` e `getAttribute`.

O `jsdom` não aplica o CSS, não calcula layout e não põe arquivo escolhido no `FormData`. Esses casos vão para o Playwright.

## Navegador

Precisa da API no ar com o seed, como em `Frontend/README.md`. Na primeira vez, `npx playwright install chromium`.

- Nunca chame o MercadoPago: intercepte `/api/payments/checkout` com `page.route`.
- Dado criado pelo teste leva nome único e é apagado no fim.
- O login aceita 10 tentativas por minuto por IP. Cada teste novo com login gasta uma; passar disso causa 429.

## O teste serve?

Quebre de propósito a linha que ele protege e veja-o falhar. Se continuar passando, ele não testa o que diz. Desfaça a quebra depois.

## Comandos

```bash
npm test                               # telas e funções
npx vitest run src/features/auth       # só uma pasta
npm run test:e2e                       # navegador
API_URL=http://localhost:3100 npm run test:e2e
```
