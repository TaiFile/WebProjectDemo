# Guia para IA: Spring Boot

Leia antes o [guia geral de IA](../../docs/IA.md) e as [regras gerais](../../docs/REGRAS_GERAIS.md).

## Verificação

Rode dentro de `SpringBoot/`, com Java 21:

```bash
mvn clean verify
```

O Maven Wrapper (`./mvnw`) citado nos READMEs não está versionado: use o `mvn` instalado.

Para subir a aplicação são necessárias as chaves RSA do JWT, geradas com `generate-keys.sh`. Elas não são versionadas.

## Estrutura de uma feature

```
features/<nome>/
├── controller/
├── dto/            # records de request e response
├── repository/     # interfaces JpaRepository
└── service/
```

As entidades JPA ficam em `com.demo.domain`, não dentro da feature.

## Convenções

- **Injeção**: por construtor, com `@RequiredArgsConstructor` e campos `private final`.
- **DTOs**: `record`, com Jakarta Validation no request e `@Valid` no controller. Nunca exponha a entidade.
- **Mapeamento**: método privado `mapToResponse` no service.
- **Transações**: `@Transactional` nos métodos de service que escrevem.
- **Erros**: lance `ResourceNotFoundException`, `BusinessException` ou `ForbiddenException`. O `GlobalExceptionHandler` formata a resposta.
- **Usuário autenticado**: `Authentication auth`; o id é `auth.getName()`.
- **Autenticação**: toda rota exige JWT, exceto as listadas em `publicEndpoints` no `SecurityConfig`.
- **Swagger**: rotas protegidas levam `@SecurityRequirement(name = "bearerAuth")`.
- **Dinheiro**: `BigDecimal`, comparado com `compareTo`.

## Cuidados

- O prefixo `/api` vem do `context-path`. Não o repita em `@RequestMapping` nem no `SecurityConfig`.
- Mudança de banco exige uma nova migração `V<n>__Descricao.sql` em `db/migration`. Não edite as existentes. O `ddl-auto: update` pode esconder a falta dela em desenvolvimento.
- Produtos usam soft delete pelo campo `active`: busque com `findByIdAndActiveTrue`.
