---
name: database-change
description: Use ao criar ou alterar tabela, coluna, índice, restrição, entidade JPA, migração Flyway ou o schema.prisma, e quando o Spring Boot não sobe por erro de validação do schema.
---

# Alterar o banco

Cada API tem o próprio schema, e eles não são iguais: o Spring Boot apaga produto com soft delete em `active`, e o NestJS remove a linha, embora tenha `isActive` e `deletedAt` no schema. Confira os dois antes de copiar um nome ou uma regra.

## Antes de implementar

1. Leia o model em `NestJs/prisma/schema.prisma`, a entidade em `com.demo.domain` e as migrações em `SpringBoot/src/main/resources/db/migration/`.
2. Decida o que acontece com as linhas que já existem. Coluna obrigatória precisa de `DEFAULT` ou de preenchimento antes do `NOT NULL`.
3. Se a mudança apaga ou converte dados, peça autorização antes.

## Spring Boot

1. Crie `V<n>__Descricao.sql` com o próximo número livre. Nunca edite uma migração existente.
2. Atualize a entidade no mesmo commit.
3. Confira `NOT NULL` e `UNIQUE` à mão: o `ddl-auto: validate` acusa coluna ausente ou tipo divergente, mas não essas restrições.
4. Atualize DTOs e `mapToResponse` se o campo aparece na API.

Exemplo, resumido da `V3__Align_Schema_With_Entities.sql`: criar, preencher e só então exigir.

```sql
ALTER TABLE payments ADD COLUMN IF NOT EXISTS amount DECIMAL(10, 2);
UPDATE payments SET amount = total_amount WHERE amount IS NULL;
ALTER TABLE payments ALTER COLUMN amount SET NOT NULL;
```

## NestJS

1. Altere o `schema.prisma` e rode `npx prisma generate`.
2. Atualize o repository, os DTOs e o mapeamento da resposta.
3. As migrações do Prisma ficam fora do git. Escreva no PR que é preciso rodar `npm run prisma:migrate` e o que acontece com os dados existentes.

Não rode `prisma:migrate` sem autorização: ele altera o banco do `DATABASE_URL` e pode pedir para resetá-lo.

## Validação

- **Spring Boot**: teste a migração com linhas já gravadas, como `v3PreservaDadosDeBancoCriadoPelaV1` em `MigrationIntegrationTest`. Em testes com `@Transactional`, chame `flush()` no `EntityManager`: sem isso, algumas restrições do banco não são verificadas.
- **NestJS**: `npx prisma validate`, o build e os testes. Não há teste com banco real: descreva no PR como testou.

Rode a seção "Verificação" do guia de cada projeto alterado (`NestJs/docs/IA.md`, `SpringBoot/docs/IA.md`). Informe o que não pôde ser executado, como os testes do Spring Boot sem Docker.
