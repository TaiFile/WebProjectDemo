---
name: new-component
description: Use ao criar ou restilizar componente, tela, botão, cartão ou CSS no Frontend/, e quando algo estoura a largura, some no celular ou não funciona pelo teclado.
---

# Componente e estilo

O visual segue o site da Apple, com marca própria: não use logo, fotos, textos nem nomes de produtos da Apple.

## Antes de criar

1. Procure em `src/shared/ui.tsx` (`Field`, `Problem`, `Loading`, `useTitle`) e em `src/styles.css`.
2. Use o elemento do HTML antes de criar o seu: `button`, `select`, `dialog`, `details`.
3. Só separe um componente se ele se repete ou tem estado próprio. Ele nasce na feature e vai para `shared` no segundo uso.

## Classes que já existem

| Para | Classe |
|---|---|
| Ação principal, secundária, pequena ou de largura total | `pill`, com `pill-outline`, `pill-small` ou `pill-block` |
| Ação em texto e ação que apaga | `link`, com `link-danger` |
| Página de conteúdo, larga ou estreita | `panel`, com `panel-narrow` |
| Lista em linhas e cartões da loja | `rows`, `cards` com `card` |
| Formulário | `form`, com `form-auth` ou `form-boxed`; `form-pair` para dois campos lado a lado |
| Aviso central e texto de apoio | `notice`, `muted` |

## Aparência

- Cores só pelas variáveis de `:root`. O azul é para ação; um botão cheio por bloco.
- Título com peso 600 e entrelinha curta. Texto em 17px, apoio em 14px ou 12px.
- Fundo branco ou `--mist`, muito espaço e sombra só nos cartões da loja.
- Movimento só em resposta a uma ação, respeitando `prefers-reduced-motion`.
- CSS em `styles.css`, junto do bloco parecido, sem comentário de seção nem estilo embutido.

## Acessibilidade

- `button` para ação, `Link` para navegação.
- Botão repetido em lista diz de qual item: `aria-label={`Editar ${product.name}`}`, começando pelo texto visível.
- Campo dentro de `Field`. Resultado que aparece sem mudar de página usa `role="status"`, e erro usa `Problem`, que já tem `role="alert"`.
- Foco visível e alvo de toque com cerca de 44px.
- Cor não é o único sinal: `aria-pressed` ou texto acompanha.

## Validação

Olhe a tela em 1280px e em 375px, com nome longo, sem foto e sem estoque, e percorra só com o teclado. Tela nova entra na lista de `cabe na tela do celular`, em `e2e/loja.spec.ts`.
