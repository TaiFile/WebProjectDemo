---
name: spring-boot
description: Use ao escrever, mover ou refatorar código Java em SpringBoot/ (controller, service, repository, record DTO, entidade JPA, transação, SecurityConfig, integração externa ou teste JUnit), ou ao decidir em que camada ou pacote algo fica no Spring Boot.
---

# Código Spring Boot

Aqui ficam as decisões de estrutura e o que copiar ou não do código atual. Antes de planejar ou escrever, carregue também:

- `SpringBoot/docs/IA.md`, sempre: convenções, comandos e cuidados.
- A skill `new-endpoint`, se a tarefa cria ou muda uma rota. Feature nova quase sempre cria.
- A skill `database-change`, se a tarefa cria ou muda entidade ou migração.

## Onde colocar

| O que é | Onde fica (em `com.demo`) |
|---|---|
| Regra de negócio, permissão de dono, transação, montagem da resposta | `features.<nome>.service` |
| Consulta ao banco | `features.<nome>.repository`, interface `JpaRepository` |
| Formato e limites da entrada | `record` em `features.<nome>.dto` |
| Entidade JPA | `domain`, compartilhado pelas features |
| Chamada a SDK ou API externa | `infrastructure.<integração>` |
| JWT, permissões e rotas públicas | `infrastructure.security` |
| Exceções e configuração geral | `common.exception` e `common.config` |

`features` usa `infrastructure`, `domain` e `common`. O sentido contrário só existe no `SecurityService`, que consulta o `UserRepository`: não crie outros.

## Forma de um service

```java
@Slf4j
@Service
@RequiredArgsConstructor
public class ProductService {

    private final ProductRepository productRepository;
    private final SecurityService securityService;

    @Transactional
    public ProductResponse update(String id, Authentication auth, UpdateProductRequest request) {
        Product product = productRepository.findByIdAndActiveTrue(id)
                .orElseThrow(() -> new ResourceNotFoundException("Produto não encontrado"));

        assertCanModify(product, auth);          // permissão antes de qualquer alteração

        if (request.price() != null) {           // PATCH: null significa "não enviado"
            product.setPrice(request.price());
        }

        return mapToResponse(productRepository.save(product));
    }
}
```

Trecho reduzido de `ProductService`. O controller só recebe, valida com `@Valid` e delega, como em `ProductController`.

## Integração que pode ser trocada

Siga `infrastructure.storage`: a interface `StorageService` e uma implementação por opção, escolhida por `@ConditionalOnProperty`. A feature injeta a interface. Para uma integração com um único fornecedor, uma classe basta.

## O que copiar

| Para | Copie de | Não copie |
|---|---|---|
| CRUD com dono e admin | `features.products` | |
| Recurso que só o dono vê | `findByIdAndUserId` em `AddressRepository` | |
| Efeito depois do commit | `afterCommit` em `AuthService.register`, que envia o email | |
| Chamada externa em escrita | | `PaymentService.createPreference` e `AddressService.create`, que chamam a API externa dentro da transação |
| Mapeamento | `mapToResponse` privado | MapStruct, que está no `pom.xml` mas não é usado |

Os itens da última coluna são dívidas conhecidas. Não os corrija junto com outra mudança.

## Armadilhas

- **`@Transactional` e `@Async` só funcionam em chamada vinda de outro bean.** Chamar `this.metodo()` ignora a anotação, sem aviso.
- **`@ManyToOne` carrega junto por padrão.** Em listagens, isso pode virar uma consulta por item. Em relação nova, use `fetch = FetchType.LAZY` e, se a lista precisar do dado, traga-o com `join fetch` ou `@EntityGraph`.
- **Entidade usa `@Getter` e `@Setter`, não `@Data`**: o `equals` e o `toString` gerados percorrem as relações e podem entrar em laço.
- **Campo com valor padrão** precisa de `@Builder.Default`, senão o builder grava `null`.
- **Exceção nova** precisa de um `@ExceptionHandler` no `GlobalExceptionHandler`; sem ele, a resposta é 500.
- **Token e dado pessoal** não vão para o log, nem pela URL: `org.springframework.security` em `DEBUG` registra a query string.

## Validação

- Lógica sem banco: teste unitário sem contexto do Spring, como `MercadoPagoServiceTest`.
- Rota, permissão, banco e transação: estenda `IntegrationTest`, como `ApiRegressionIntegrationTest`. Serviços externos entram com `@MockitoBean`.
- `@Transactional` no teste desfaz os dados, mas também impede o `afterCommit` de rodar. Para testá-lo, siga `AuthIntegrationTest`.

Para concluir, siga `pre-commit-validation`.
