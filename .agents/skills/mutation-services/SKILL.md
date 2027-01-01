---
name: mutation-services
description: Use ao criar ou alterar formulário, cadastro, edição, exclusão, upload, login ou compra no Frontend/, e quando um envio duplica registros, perde o que foi digitado ou falha sem avisar.
---

# Enviar dados

A chamada fica em uma função da feature, não dentro do componente:

```ts
// features/products/products.ts
export const saveProduct = (input: ProductInput, id?: string) =>
  id
    ? api<Product>(`/products/${encodeURIComponent(id)}`, { method: 'PATCH', body: input })
    : api<Product>('/products', { method: 'POST', body: input });
```

`api()` cuida do token, do JSON, da sessão expirada e da mensagem de erro. Não use `fetch` direto. Id e texto que entram na URL passam por `encodeURIComponent`.

## O formulário

Modelos: `ProductForm`, em `SellPage.tsx`, e `useSubmit`, em `AuthPages.tsx`.

1. Campos com `name` e `defaultValue`, lidos por `FormData` no envio. Só use estado se a tela reage enquanto a pessoa digita.
2. `required`, `min` e `maxLength` iguais aos limites do DTO. Eles ajudam a pessoa, mas quem valida é a API.
3. Botão desativado e com outro texto durante o envio.
4. No erro, `<Problem error={...} />` dentro do formulário, que continua aberto com o que foi digitado.
5. No sucesso, `reload()` na lista e só então fechar.
6. Ao trocar o item em edição, mude a `key` do formulário. Sem isso, ele mantém os valores do item anterior.

## Casos que dão errado

- **Duas chamadas seguidas**, como produto e depois foto: guarde o resultado da primeira. Senão, tentar de novo cadastra em dobro. Veja `saved` em `ProductForm`.
- **Limpar um campo**: no `PATCH` do Spring Boot, campo nulo ou ausente fica como estava. Envie texto vazio e confira o service.
- **Preço, total ou dono**: não envie. O servidor decide, como em `/payments/checkout`.
- **Exclusão**: peça confirmação com o nome do item. Se era o último da página, volte uma.
- **Foto**: passe por `sendPhoto`, que reduz a imagem e apaga a localização.

## Validação

Teste o corpo exato enviado, a recusa da API com os campos preservados e, em exclusão, que nada é enviado sem confirmar, como em `SellPage.test.tsx`. Upload se testa no navegador, em `e2e/`.
