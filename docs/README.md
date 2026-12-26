# Documentação

Aqui fica o que vale para o repositório inteiro. O que é específico de uma stack fica no `docs/` do próprio projeto.

| Documento | Conteúdo |
|---|---|
| [REGRAS_GERAIS.md](./REGRAS_GERAIS.md) | Arquitetura, paridade entre as APIs, segurança e git |
| [IA.md](./IA.md) | Como agentes de IA devem trabalhar aqui |
| [TESTES.md](./TESTES.md) | Quando e como criar testes |
| [decisoes/](./decisoes/README.md) | Por que as escolhas importantes foram feitas |
| [NestJs/docs](../NestJs/docs/README.md) | Guias do projeto NestJS |
| [SpringBoot/docs](../SpringBoot/docs/README.md) | Guias do projeto Spring Boot |

## Onde colocar um documento novo

- Vale para mais de um projeto: `docs/`.
- Vale para um só: `<projeto>/docs/`.
- Cada regra fica em um único lugar. Nos demais, use um link.
- Todo documento novo entra no índice (`README.md`) da sua pasta.
- Um projeto novo ganha seu próprio `docs/README.md` e `docs/IA.md`, com link no [AGENTS.md](../AGENTS.md) e na tabela acima.
