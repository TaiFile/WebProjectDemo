---
name: query-hooks
description: Use ao buscar dados da API no Frontend/, criar ou alterar lista, detalhe, filtro, ordenação, busca ou paginação, e quando a tela mostra dados antigos, pisca ou busca sem parar.
---

# Buscar dados

O projeto não usa TanStack Query. A busca passa por `useLoad`, em `src/shared/useLoad.ts`:

```tsx
const { data, error, loading, reload } = useLoad(() => listProducts(query), query.toString());
```

O modelo completo, com filtros e páginas, é `StorePage.tsx`. O de detalhe é `ProductPage.tsx`.

## A chave

O segundo argumento decide quando buscar de novo.

- Inclua **tudo** que muda a resposta: id, filtros, ordem e página. O que faltar deixa a tela com dados antigos.
- Montar a chave a partir da própria consulta, como acima, evita esquecer um filtro.
- Não há cache entre telas. Depois de gravar, chame `reload()`.

## Filtros e páginas

- Ficam em `useSearchParams`, não em `useState`.
- Mudar um filtro apaga `pagina`. Em `StorePage`, `update()` já faz isso.
- A primeira página é 1. Valor inválido na URL vira 1.
- Se a API pagina, o filtro também é dela: filtrar no front só alcança a página atual. Falta o parâmetro? Use `new-endpoint`.

## Os quatro estados

| Estado | O que mostrar |
|---|---|
| Primeira carga: sem `data` e sem `error` | `<Loading />` |
| Falha | `<Problem error={error} onRetry={reload} />`, nunca a mensagem de lista vazia |
| Vazio | o que fazer agora: cadastrar, limpar filtros ou ver a loja |
| Nova busca com dados na tela | `aria-busy={loading}` na lista, que a deixa esmaecida |

Durante a nova busca, `data` ainda é do filtro anterior. Se mostrar dado velho enganar a pessoa, como em detalhe de outro item, esconda enquanto `loading`.

## Validação

Teste a consulta enviada, a volta à primeira página, o vazio e a falha com nova tentativa, como em `StorePage.test.tsx`.
