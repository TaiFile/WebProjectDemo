# Contexto do sistema

O que o sistema faz, onde está cada coisa e em que as duas APIs diferem. As regras de como desenvolver ficam nas [regras gerais](./REGRAS_GERAIS.md).

Este documento descreve o código em 29/12/2026. Se divergir do código, vale o código: corrija aqui no mesmo PR.

## Onde localizar

| O que | NestJS (`NestJs/`) | Spring Boot (`SpringBoot/src/main/java/com/demo/`) |
|---|---|---|
| Features | `src/features/<nome>/` | `features/<nome>/` |
| Entidades | `prisma/schema.prisma` | `domain/` |
| Migrações | geradas localmente, fora do git | `SpringBoot/src/main/resources/db/migration/` |
| Token e permissões | `src/features/auth/strategies/`, `src/common/guards/` | `infrastructure/security/` |
| Formato dos erros | `src/common/filters/all-exceptions.filter.ts` | `common/exception/GlobalExceptionHandler.java` |
| Storage, email, pagamentos, mapas | `src/infrastructure/` | `infrastructure/` |
| Variáveis de ambiente | `.env.example` | `SpringBoot/.env.example` e `application.yml` |

## Regras de negócio

- **Cadastro e login**: o usuário se cadastra e recebe por email um token de confirmação que vale 24 horas. Sem confirmar, não faz login.
- **Produtos**: qualquer usuário autenticado cria. Só quem criou altera ou apaga. Preço maior que zero e estoque não negativo. A foto enviada é pública.
- **Endereços**: cada usuário vê só os seus, e um pode ser o padrão. As coordenadas vêm do Google Maps.
- **Compra de um produto** (só no Spring Boot): o preço vem do banco, a quantidade não passa do estoque e ninguém compra o próprio produto. O estoque é conferido, mas não reservado nem baixado.
- **Pagamentos**: criar a preferência grava um pagamento `PENDING`. O status muda pelo webhook, que consulta o pagamento no MercadoPago antes de atualizar. As páginas de retorno (`/payments/success` e similares) só exibem uma mensagem.
- **Arquivos**: até 10 MB, em disco local ou S3. Só quem enviou acessa.

## Diferenças entre as APIs

Estão aqui para ninguém presumir que são iguais. Os motivos não foram registrados: não trate nenhuma como proposital nem a corrija sem pedido.

| Assunto | NestJS | Spring Boot |
|---|---|---|
| Listar e ver produtos | exige token | público |
| Atualizar produto | `PUT` | `PATCH` |
| Apagar produto | remove a linha; `isActive` e `deletedAt` existem no schema, mas não são usados | soft delete com `active` |
| Papel de admin | não existe | `ROLE_ADMIN` altera qualquer produto e vê qualquer usuário |
| Confirmar email | `POST /auth/confirm-email` | `GET /auth/confirm-email` |
| Senha no cadastro | mínimo de 8 caracteres | mínimo de 6 |
| Login recusado | 401 para email ou senha incorretos | 400 |
| Validade do token de acesso | `JWT_EXPIRES_IN`, 24 horas por padrão | 7 dias, fixo no código |
| Arquivo de outro usuário | 403 | 404 |
| Status de pagamento | 5 valores; `charged_back` vira `REFUNDED` | 8 valores, com `IN_PROCESS`, `IN_MEDIATION` e `CHARGED_BACK` |
| Rota do webhook | `/webhooks/mercadopago` | `/api/webhooks/mercadopago` |
| Primeiro endereço | vira o padrão sozinho | só se o cliente pedir |
| Calcular distância | `POST /addresses/distance` | `POST /addresses/calculate-distance` |
| Só no NestJS | geocode, reverse-geocode, autocomplete, nearby, from-place, set-default e `GET /files/:id/url` | |
| Só no Spring Boot | | `GET /users/{id}`, `DELETE /users/me`, `GET /users/me/products`, foto em `/products/{id}/image`, `POST /payments/checkout`, filtro por preço e ordenação de produtos |
