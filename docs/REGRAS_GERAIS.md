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

- Nunca versione `.env`, chaves, tokens ou certificados. Variável nova entra no `.env.example` sem valor real.
- Toda rota exige autenticação, salvo se for pública de propósito.
- Recursos de um usuário (endereços, pagamentos, arquivos) são sempre buscados pelo id do recurso **e** pelo id do usuário autenticado, que vem do token e nunca do body.
- Valide toda entrada externa, inclusive webhooks.
- Não registre senhas, tokens nem dados de pagamento em log.
- Nunca devolva a senha ou o token de confirmação do usuário na resposta.

## Código

- Nomes de código em inglês; mensagens ao usuário e documentação em português.
- Arquivos em UTF-8. Se aparecer texto como `Ã§`, a codificação foi corrompida.
- Correção de bug e regra de negócio nova vêm com teste.

## Git

- Não faça commit direto na `main`: crie uma branch e abra um PR.
- Branches: `feat/`, `fix/`, `docs/` ou `chore/` mais uma descrição curta.
- Commits: `tipo: descrição` em português, por exemplo `fix: corrige listagem de produtos sem busca`.
- Um assunto por PR. A descrição diz o que mudou, por quê e como foi testado.
