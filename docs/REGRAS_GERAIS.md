# Regras gerais

Valem para todos os projetos do repositório, para pessoas e para IA.

## Arquitetura

O código segue Vertical Slice Architecture:

- `features/`: uma pasta por área de negócio, com controller, service, repository e DTOs.
- `infrastructure/`: integrações externas (storage, email, pagamentos, geolocalização).
- `common/`: o que é realmente compartilhado, como tratamento de erros.

Responsabilidades:

- **Controller** recebe, valida a entrada e delega. Não contém regra de negócio.
- **Service** contém a regra de negócio e converte a entidade em DTO de resposta.
- **Repository** é o único que acessa o banco.
- SDKs externos (MercadoPago, S3, Google Maps) são chamados só em `infrastructure/`.

## Paridade entre as APIs

NestJS e Spring Boot implementam o mesmo backend. Ao mudar um contrato (rota, método HTTP, campos, status ou regra de negócio) em um deles, faça a mudança equivalente no outro ou registre no PR que ela ficou pendente.

Já existem diferenças entre os dois. Exemplo: atualizar produto é `PUT` no NestJS e `PATCH` no Spring Boot. Não presuma que são idênticos: confira o código.

## Segurança

Seguimos os princípios de Zero Trust e de segurança de APIs recomendados pela Cloudflare. Eles valem para todo código novo ou alterado, mesmo sem usar produtos da Cloudflare.

| Princípio | O que significa aqui |
|---|---|
| **Nunca confie, sempre verifique** | Toda rota exige autenticação e autorização, salvo se for pública de propósito. Estar na rede interna não dá acesso a nada. |
| **Menor privilégio** | Usuários, tokens, chaves de API e pipelines recebem só as permissões de que precisam. |
| **Presuma a invasão** | Projete para limitar o estrago: dados isolados por usuário, segredos separados por ambiente e erros sem detalhes internos. |
| **Verificação contínua** | Tokens e sessões expiram e são validados a cada requisição. |
| **Só passa o que é conhecido** | Valide toda entrada contra um schema e rejeite o resto. Isso inclui webhooks, que também devem ter a origem verificada. |
| **Limite o abuso** | Login, cadastro e rotas caras têm limite de requisições. Uploads e listagens têm tamanho máximo. |

Na prática:

- Nunca versione `.env`, chaves, tokens ou certificados. Variável nova entra no `.env.example` sem valor real.
- Recursos de um usuário (endereços, pagamentos, arquivos) são sempre buscados pelo id do recurso **e** pelo id do usuário autenticado, que vem do token e nunca do body.
- Não registre senhas, tokens nem dados de pagamento em log.
- Nunca devolva a senha ou o token de confirmação do usuário na resposta.
- Gere tokens com um gerador criptográfico, nunca com `Math.random()` ou `java.util.Random`.
- Compare assinaturas e segredos em tempo constante: `crypto.timingSafeEqual` no Node, `MessageDigest.isEqual` no Java.
- Se a verificação de segurança falhar ou der erro, negue o acesso.

Fontes: [Zero Trust](https://www.cloudflare.com/learning/security/glossary/what-is-zero-trust/), [segurança de APIs](https://www.cloudflare.com/learning/security/api/what-is-api-security/), [API Shield e OWASP API Top 10](https://developers.cloudflare.com/api-shield/security/) e [boas práticas do Workers](https://developers.cloudflare.com/workers/best-practices/workers-best-practices/).

## Boas práticas de programação

- **Simplicidade (KISS e YAGNI)**: faça o que o problema pede hoje, sem abstração ou opção "para o futuro".
- **Responsabilidade única**: cada classe e função tem um só motivo para mudar.
- **Dependa de abstrações nas integrações externas**: siga o exemplo do storage, que troca entre local e S3 sem afetar as features.
- **Sem duplicação (DRY)**: cada regra de negócio existe em um só lugar. Código parecido por coincidência não precisa ser unificado.
- **Nomes claros**: o nome diz a intenção. Comentário explica o porquê, não o quê.
- **Erros explícitos**: não engula exceções. Trate o erro ou deixe subir para o handler global.
- **Testes**: correção de bug e regra de negócio nova vêm com teste. Veja [quando e como testar](./TESTES.md).
- **Consistência**: siga o padrão do código ao redor e o formatador do projeto.
- **Idioma**: nomes de código em inglês; mensagens ao usuário e documentação em português.
- **Codificação**: arquivos em UTF-8. Se aparecer texto como `Ã§`, a codificação foi corrompida.

## Git

### Branches

- Todo trabalho novo começa em uma branch nova, criada a partir da `main` atualizada.
- Nunca faça commit nem push direto na `main`. A mudança entra por PR.
- Ajustes em um PR ainda aberto continuam na branch dele.

### Conventional Commits

Commits seguem o [Conventional Commits 1.0.0](https://www.conventionalcommits.org/pt-br/v1.0.0/). A especificação não trata de branches; por convenção nossa, elas usam os mesmos tipos.

| | Formato | Exemplo |
|---|---|---|
| Branch | `tipo/descricao-curta` | `fix/listagem-produtos` |
| Commit | `tipo(escopo opcional): descrição` | `fix(products): corrige listagem sem busca` |
| Título do PR | igual ao commit | `fix(products): corrige listagem sem busca` |

| Tipo | Quando usar |
|---|---|
| `feat` | funcionalidade nova |
| `fix` | correção de bug |
| `docs` | só documentação |
| `refactor` | mudança interna, sem alterar comportamento |
| `perf` | ganho de desempenho |
| `test` | só testes |
| `style` | só formatação |
| `build` | dependências e build |
| `ci` | pipelines |
| `chore` | manutenção que não cabe nos demais |
| `revert` | desfaz um commit anterior |

- Tipo em minúsculas; descrição em português. Na branch, use minúsculas, hífens e nenhum acento.
- Mudança incompatível leva `!` antes dos dois-pontos, como em `feat(api)!: remove campo do pagamento`, ou o rodapé `BREAKING CHANGE: descrição`.
- Um assunto por commit e por PR. A descrição do PR segue o [modelo](../.github/pull_request_template.md).
