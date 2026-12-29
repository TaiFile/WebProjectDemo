# Vetor, a loja

Loja de tecnologia fictícia, em React e Vite, que usa a API do Spring Boot. O layout é inspirado no site da Apple; nome, ilustrações e textos são próprios.

## Como rodar

Com Node 24 ou mais novo, a partir da raiz do repositório:

```bash
cd SpringBoot
docker-compose up -d postgres
bash generate-keys.sh # só na primeira vez: rodar de novo troca as chaves
FRONTEND_URL=http://localhost:5173 mvn spring-boot:run
```

Em outro terminal, com a API no ar:

```bash
cd Frontend
npm install
docker exec -i springboot-postgres psql -U demo_user -d demo_db < scripts/seed.sql
npm run dev
```

Abra `http://localhost:5173`. O seed cria os produtos e duas contas locais, `loja@demo.local` e `cliente@demo.local`, com a senha `demo1234`. Use a segunda para comprar: ninguém compra o próprio produto.

- Para pagar, a API precisa de um token de **teste** em `MERCADOPAGO_ACCESS_TOKEN`. Sem ele, o checkout mostra um erro.
- Para confirmar contas novas, configure o email da API (`MAIL_*`).
- API em outro endereço: `API_URL=http://localhost:3100 npm run dev`.

## Estrutura

| Pasta | O que fica nela |
|---|---|
| `src/app/` | Rotas, cabeçalho e rodapé |
| `src/features/<nome>/` | Telas e chamadas à API de cada assunto: `products`, `checkout` e `auth` |
| `src/test/` | Simulação da API e dados para os testes de tela |
| `e2e/` | Testes no navegador, com a API real |
| `src/shared/` | O que mais de uma feature usa: cliente da API, sessão, formatação e componentes |
| `public/produtos/` | Ilustrações dos produtos do seed |

## Regras

- Toda chamada à API passa por `src/shared/api.ts`.
- O front nunca envia preço: quem decide é o servidor.
- Esconder uma tela não protege nada. A permissão é da API.
- Filtros e página da loja ficam na URL.
- O Vite repassa `/api` para o backend, então não há CORS em desenvolvimento. Em produção, sirva os dois na mesma origem.

## Página nova: bonita e com movimento

Toda página inteira nasce com um cuidado visual pensado para quem usa, incluindo animação. Ela deve ser agradável, nunca exagerada.

1. **Escolha um momento marcante**, ligado ao assunto da página. Na loja, a foto do cartão vira a foto do produto. O resto da página fica discreto.
2. **Dê um motivo a cada animação**: mostrar de onde algo veio, confirmar uma ação ou guiar o olhar. Sem motivo, tire.
3. **Seja breve**: até 0,3s em resposta a uma ação e até 0,9s na abertura da página, que acontece uma vez.
4. **Não faça a pessoa esperar**: conteúdo e botões funcionam durante a animação.
5. **Respeite quem prefere menos movimento** (`prefers-reduced-motion`): sem deslocamento nem escala.

É exagero: animar todas as seções, movimento que não para, partículas, brilhos, texto que se digita sozinho e elemento que quica.

O [Magic UI](https://magicui.design) é a referência de ideias. Os componentes dele pedem Tailwind e `motion`, que o projeto não usa: adapte a ideia em CSS. Já vieram de lá a abertura desfocada (Blur Fade) e a lupa da foto (Lens).

Como fazer: [new-component](../.agents/skills/new-component/SKILL.md).

## Validação

```bash
npm run build
npm test
```

Mudou login, compra, cadastro de produto, upload ou layout? Rode também os testes no navegador, com a API no ar e o seed aplicado:

```bash
npx playwright install chromium # só na primeira vez
npm run test:e2e
```

Como escrever testes: [component-testing](../.agents/skills/component-testing/SKILL.md).
