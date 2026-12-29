---
name: new-component
description: Use ao criar ou restilizar componente, tela, página, botão, cartão, CSS ou animação no Frontend/, e quando algo estoura a largura, some no celular ou não funciona pelo teclado.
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
- CSS em `styles.css`, junto do bloco parecido, sem comentário de seção nem estilo embutido.

## Movimento

Página inteira nova sempre tem um momento marcante. O que é bonito e o que é exagero: "Página nova", em `Frontend/README.md`.

| Para | Use | Exemplo em `styles.css` |
|---|---|---|
| Abrir a página | animação `rise` no texto e `settle` na imagem | `.product-info`, `.tile:first-child` |
| Ligar duas telas | `viewTransition` no `Link` e `view-transition-name` igual nas duas | `product-photo`, em `ProductImage.tsx` |
| Acompanhar a rolagem | `animation-timeline: view()` dentro de `@supports`, sem esconder o conteúdo | `.tile-image` |
| Algo que aparece na tela | `transition` com `@starting-style` | `.form-boxed`, `.notice` |
| Clique | `scale(0.97)` em `:active` | `.pill` |

- Anime só `transform`, `opacity` e, na abertura, `filter`. Nunca `width`, `height` ou `margin`.
- Curvas: `--ease-out` para o que entra e `--ease-move` para o que muda de lugar.
- Deslocamento e escala ficam dentro de `@media (prefers-reduced-motion: no-preference)`. Efeito de cursor, dentro de `(hover: hover) and (pointer: fine)`.
- Para abrir a outra tela sem "Carregando…", passe o que já tem em `state`, como em `StorePage`, e busque o dado atual mesmo assim.

## Acessibilidade

- `button` para ação, `Link` para navegação.
- Botão repetido em lista diz de qual item: `aria-label={`Editar ${product.name}`}`, começando pelo texto visível.
- Campo dentro de `Field`. Resultado que aparece sem mudar de página usa `role="status"`, e erro usa `Problem`, que já tem `role="alert"`.
- Foco visível e alvo de toque com cerca de 44px.
- Cor não é o único sinal: `aria-pressed` ou texto acompanha.

## Validação

Olhe a tela em 1280px e em 375px, com nome longo, sem foto e sem estoque, e percorra só com o teclado. Se há animação, veja também com "reduzir movimento" ligado no sistema. Tela nova entra na lista de `cabe na tela do celular`, em `e2e/loja.spec.ts`.
