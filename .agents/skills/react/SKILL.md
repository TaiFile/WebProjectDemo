---
name: react
description: Use ao escrever, mover ou refatorar código em Frontend/ (tela, rota, sessão, chamada à API, estilo ou teste), ou ao decidir em que pasta algo fica no front.
---

# Código do front

Aqui ficam as decisões de estrutura. Antes de planejar ou escrever, leia `Frontend/README.md` e carregue também a skill da tarefa:

- `query-hooks`: buscar e mostrar dados, filtros e paginação.
- `mutation-services`: formulário, envio, exclusão e upload.
- `new-component`: componente ou estilo novo.
- `component-testing`: qualquer mudança com comportamento. Quase toda tarefa precisa dela.

Rota nova na API também pede `new-endpoint`.

## Onde colocar

| O que é | Onde fica |
|---|---|
| Tela e componente de um assunto | `src/features/<nome>/` |
| Tipos e chamadas à API de um assunto | `src/features/<nome>/<nome>.ts`, como `products.ts` |
| Rota | `src/app/routes.tsx`; se exige login, dentro de `RequireSession` |
| Link do menu, cabeçalho e rodapé | `src/app/Layout.tsx` |
| Algo já usado por duas features ou mais | `src/shared/` |
| Simulação da API e dados de teste | `src/test/app.tsx` |

`features` usa `shared`, nunca o contrário. Só `app` conhece todas as features. Uma feature pode importar de outra o que ela expõe, como `checkout` faz com `getProduct`, mas não em círculo.

## Contrato da API

O front usa o Spring Boot. Confira rota, campos e status no controller e no DTO de lá, não no NestJS: os dois diferem (veja `docs/CONTEXTO.md`). Campo que a API não devolve não se inventa: relate.

## Decisões que valem para tudo

- **Estado na URL**: o que a pessoa espera recuperar ao voltar ou recarregar (filtro, página, quantidade). Os nomes são em português: `busca`, `ordem`, `pagina`, `quantidade`.
- **Sem biblioteca de estado, de busca ou de componentes.** Dependência nova só com autorização.
- **Texto da tela**: português, frase curta, verbo no botão ("Salvar", "Pagar com MercadoPago"). O erro diz o que aconteceu e o que fazer.
- **Segurança**: esconder um botão não protege nada; a permissão é da API. Nunca envie preço, dono ou papel do usuário. Não use `dangerouslySetInnerHTML`.
- **Comentários**: só os essenciais.

## Validação

`npm run build` e `npm test` em `Frontend/`. Mudou login, compra, cadastro de produto, upload ou layout? Rode também `npm run test:e2e` e olhe a tela no computador e no celular.

Para concluir, siga `pre-commit-validation`.
