# Guia para IA: NestJS

Leia antes o [guia geral de IA](../../docs/IA.md) e as [regras gerais](../../docs/REGRAS_GERAIS.md).

## Verificação

Rode dentro de `NestJs/`:

```bash
npm ci
npx prisma generate
npm run format:check
npx eslint "src/**/*.ts"
npm run build
npm test -- --passWithNoTests
```

São os mesmos passos do CI. Evite `npm run lint` para verificar: ele usa `--fix` e altera arquivos.

## Estrutura de uma feature

```
features/<nome>/
├── dtos/                        # schemas Zod + tipos inferidos
├── repositories/<nome>.repository.ts
├── <nome>.controller.ts
├── <nome>.service.ts
└── <nome>.module.ts             # registrar em app.module.ts
```

## Convenções

- **Imports**: use os aliases `@common/*`, `@infrastructure/*` e `@features/*`.
- **Validação**: schema Zod em `dtos/`, tipo com `z.infer`, aplicado com `new ZodValidationPipe(Schema)` no `@Body` ou `@Query`.
- **Autenticação**: não há guard global. Rota sem `@UseGuards(JwtAuthGuard)` é pública.
- **Usuário autenticado**: `@CurrentUser() user: UserPayload`; o id é `user.sub`.
- **Banco**: use `PrismaService` só dentro de repositories.
- **Erros**: lance exceções HTTP do Nest (`NotFoundException`, `BadRequestException`). O `AllExceptionsFilter`, já global, formata a resposta.
- **Configuração**: leia variáveis com `ConfigService`, não com `process.env`.

## Testes

Quando criar: veja o [guia de testes](../../docs/TESTES.md).

- Jest, com o arquivo `*.spec.ts` ao lado do código testado.
- **Service**: instancie direto, com o repository simulado. Exemplo: `products.service.spec.ts`.
- **Rotas**: `Test.createTestingModule` com `supertest`, trocando o `JwtAuthGuard` por um simulado. Exemplo: `payments.controller.spec.ts`.
- Um arquivo só: `npm test -- products.service`.

## Cuidados

- `RolesGuard` não está implementado: nega qualquer rota que use `@Roles`.
- O prefixo `/api` não se aplica a `/webhooks/mercadopago`.
- O TypeScript não está em modo estrito: o build não acusa `null` nem `any` implícito.
- As migrações do Prisma estão no `.gitignore`. Mudou o `schema.prisma`? Avise no PR que é preciso rodar `npm run prisma:migrate`.
- `npm ci` pode reescrever o `yarn.lock`. Não inclua essa mudança no commit se você não alterou dependências.
