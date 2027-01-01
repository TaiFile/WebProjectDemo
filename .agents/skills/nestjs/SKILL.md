---
name: nestjs
description: Use ao escrever, mover ou refatorar código em NestJs/ (módulo, controller, service, repository, DTO Zod, guard, pipe, integração externa ou teste Jest), ou ao decidir em que camada ou pasta algo fica no NestJS.
---

# Código NestJS

Aqui ficam as decisões de estrutura e o que copiar ou não do código atual. Antes de planejar ou escrever, carregue também:

- `NestJs/docs/IA.md`, sempre: convenções, comandos e cuidados.
- A skill `new-endpoint`, se a tarefa cria ou muda uma rota. Feature nova quase sempre cria.
- A skill `database-change`, se a tarefa cria ou muda o `schema.prisma`.

## Onde colocar

| O que é | Onde fica |
|---|---|
| Regra de negócio, permissão de dono, montagem da resposta | service da feature |
| Consulta ao banco | repository da feature, único que recebe `PrismaService` |
| Formato e limites da entrada | schema Zod em `dtos/` |
| Chamada a SDK ou API externa | `src/infrastructure/<integração>/` |
| Guard, pipe, filter ou exceção usados por mais de uma feature | `src/common/` |
| Algo usado por uma feature só | dentro dela, mesmo que pareça genérico |

A dependência aponta em um sentido: `features` usa `infrastructure` e `common`. O sentido contrário só existe no tipo `UserPayload`, importado pelo `RolesGuard`: não crie outros.

## Ligar os módulos

```ts
// features/files/files.module.ts
@Module({
  imports: [StorageModule],                    // integração que o service injeta
  providers: [FilesService, FilesRepository],
  controllers: [FilesController],
  exports: [FilesService, FilesRepository],    // só o que outra feature usa
})
export class FilesModule {}
```

- Feature nova entra em `app.module.ts`. Sem isso, as rotas não existem e o build não acusa.
- São globais e dispensam `imports`: `ConfigModule`, `CommonModule`, `PrismaModule`, `MailModule` e `GeolocationModule`. `StorageModule` e o `PaymentsModule` de `infrastructure` precisam ser importados.
- Precisa de dados de outra feature? Importe o módulo dela, que exporta o provider. Não o declare de novo em `providers`: isso cria outra instância.
- Duas features que se importam indicam regra no lugar errado. Reveja a divisão antes de usar `forwardRef`.

## Integração que pode ser trocada

Siga `src/infrastructure/storage/`: a interface (`IStorageService`), uma classe por implementação e o `StorageService`, que escolhe pela configuração. A feature injeta só o `StorageService`. Para uma integração com um único fornecedor, uma classe basta.

## O que copiar

| Para | Copie de | Não copie |
|---|---|---|
| Controller com tipos | `addresses.controller.ts`, com `dto: CreateAddressDto` | `dto: any`, em `products`, `auth` e `users` |
| Acesso ao banco | `addresses.repository.ts` | `payments.service.ts`, que usa o Prisma direto no service |
| Body validado | `create` em `addresses.controller.ts` | `createFromPlace`, que só declara o tipo |
| Usar dados de outra feature | `imports` com o módulo dela | `auth.module.ts`, que declara o `UsersRepository` de novo |
| Repository novo | classe concreta, como as existentes | `IBaseRepository`, que ninguém usa |

Os itens da última coluna são dívidas conhecidas. Não os corrija junto com outra mudança.

## Armadilhas

- **`undefined` no `where` do Prisma é ignorado**, não vira "nenhum resultado": `findFirst({ where: { id, userId: undefined } })` devolve o registro de qualquer usuário. Garanta o valor antes da consulta.
- **O build não acusa `null`**: `findFirst` e `findUnique` podem devolver `null`. Trate no service com `NotFoundException`.
- **Escritas que dependem uma da outra** ficam em um método do repository com `this.prisma.$transaction([...])`. Ainda não há exemplo no projeto. Não chame serviço externo dentro da transação.
- **Resposta**: devolva um DTO montado em um método privado do service, nunca o objeto do Prisma, que pode carregar campos sensíveis.

## Validação

- Regra de negócio: teste do service com o repository simulado, como `products.service.spec.ts`.
- Rota, validação e guard: `Test.createTestingModule` com `supertest`, como `payments.controller.spec.ts` e `auth.controller.spec.ts`.
- Os testes não carregam o `AppModule`. Se criou ou religou um módulo, confira os `imports` e suba a aplicação, se houver banco disponível; senão, diga que a injeção não foi verificada.

Para concluir, siga `pre-commit-validation`.
