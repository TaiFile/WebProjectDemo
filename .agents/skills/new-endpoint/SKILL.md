---
name: new-endpoint
description: Use ao criar uma rota ou alterar o contrato de uma existente (caminho, método HTTP, campos, filtros, paginação, status ou permissão) no NestJS ou no Spring Boot.
---

# Criar ou alterar endpoint

As convenções de cada stack estão em `NestJs/docs/IA.md` e `SpringBoot/docs/IA.md`. Aqui ficam o roteiro e o que costuma passar despercebido.

## Antes de implementar

1. Abra a feature nas **duas** APIs e compare rota, método, campos, status e autenticação. Elas já divergem em vários pontos, listados em `docs/CONTEXTO.md`.
2. Defina o contrato e quem pode acessar: público, qualquer usuário autenticado, só o dono ou admin.
3. Escolha a referência:

| Caso | NestJS (`NestJs/src/features/`) | Spring Boot (`com.demo.features`) |
|---|---|---|
| Lista com busca e paginação | `products/` | `products/` |
| Recurso que só o dono vê | `addresses/` | `addresses/` |
| Leitura aberta, alteração só pelo dono | `assertOwner` em `products.service.ts` | `assertCanModify` em `ProductService` |

Se o banco também muda, siga a skill `database-change` primeiro.

## Exemplo: recurso privado

O id do usuário vem do token e entra na própria consulta. Recurso de outra pessoa responde 404, igual a um que não existe.

```ts
// controller: @UseGuards(JwtAuthGuard) na classe
findById(@CurrentUser() user: UserPayload, @Param('id') id: string) {
  return this.addressesService.findById(user.sub, id);
}

// service
const address = await this.addressesRepository.findByIdAndUser(addressId, userId);
if (!address) throw new NotFoundException('Endereço não encontrado.');
return this.mapToResponse(address);
```

```java
// service, com userId = auth.getName() vindo do controller
Address address = addressRepository.findByIdAndUserId(id, userId)
        .orElseThrow(() -> new ResourceNotFoundException("Endereço não encontrado"));
return mapToResponse(address);
```

## O que conferir

- **NestJS, autenticação**: sem `@UseGuards(JwtAuthGuard)` a rota fica pública, sem nenhum aviso.
- **NestJS, validação**: o tipo do `@Body` não valida nada. Só o `ZodValidationPipe` valida.
- **NestJS, ordem**: declare rota fixa (`/recurso/resumo`) antes de `/recurso/:id`, senão o `:id` a captura.
- **Spring, rota pública**: precisa entrar em `publicEndpoints` no `SecurityConfig`, com o método HTTP e sem `/api`.
- **Spring, validação**: as anotações do `record` só valem com `@Valid` no parâmetro.
- **Listagem**: o limite por página é 100 nas duas APIs, e a primeira página é 1.
- **Paridade**: faça a mudança equivalente na outra API ou registre a pendência no PR. Se a diferença ficar, inclua-a em `docs/CONTEXTO.md`.

## Validação

Cubra os cenários que se aplicam:

- sucesso, com status e corpo da resposta;
- entrada inválida: 400;
- sem token: 401;
- recurso de outro usuário: 404 ou 403, conforme a referência;
- na listagem: filtro, resultado vazio e limite acima de 100.

Referências: `payments.controller.spec.ts` e `products.service.spec.ts` no NestJS; `ApiRegressionIntegrationTest` no Spring Boot. O teste de rota do NestJS troca o `JwtAuthGuard` por um simulado, então não prova o 401: confira o decorator no código.

Rode a seção "Verificação" do guia de cada projeto alterado. Informe os cenários verificados e os pendentes.
