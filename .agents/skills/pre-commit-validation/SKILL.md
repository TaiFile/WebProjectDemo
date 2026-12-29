---
name: pre-commit-validation
description: Use antes de fazer commit, push ou abrir PR neste repositório, e antes de dizer que uma mudança está pronta, concluída ou passando.
---

# Validar antes do commit

Só afirme que algo passou depois de rodar o comando nesta versão do código e ler o resultado.

## 1. Conferir a branch e o conteúdo

```bash
git branch --show-current     # nunca main
git status --short            # inclui arquivos novos
git diff HEAD
```

- Há mudança que você não fez? Pare e pergunte.
- A mudança tem um assunto só? Se não, separe em commits ou branches.

## 2. Rodar o que a mudança afeta

| Arquivos alterados | O que rodar |
|---|---|
| `NestJs/` (código, dependências ou configuração) | "Verificação" em `NestJs/docs/IA.md` |
| `SpringBoot/` (código, dependências ou configuração) | "Verificação" em `SpringBoot/docs/IA.md` |
| `Frontend/` | "Validação" em `Frontend/README.md` |
| `SpringBoot/Dockerfile` | `docker build SpringBoot` |
| `.claude/` ou `.agents/` | confira se o JSON é válido, execute o hook alterado e abra os caminhos citados |
| Só documentação | confira links, comandos e nomes citados; não precisa das suítes |

Durante o trabalho, rode só os testes afetados. Antes do commit, a suíte inteira de cada projeto alterado; as duas podem rodar em paralelo.

Se algo falhar, descubra a causa. Falha que já existia na `main` ou que vem do ambiente precisa ser demonstrada, não suposta. Casos conhecidos:

- `ApplicationTests` falha ao carregar o contexto: faltam as chaves em `SpringBoot/src/main/resources/certs/`. É comum em worktree novo. Veja o guia do projeto.
- Playwright com 429 no login: passou do limite de 10 por minuto. Espere um minuto.
- Playwright sem produtos na tela: API parada ou banco sem o seed.
- Erro do Testcontainers: o Docker está parado.
- Erro de versão ou de tipos do Prisma: `node_modules` antigo. Rode `npm ci` e `npx prisma generate`.

## 3. Revisar o diff

Siga os itens de `pr-review` sobre o próprio diff. Além deles, confira:

- log de depuração, código comentado, arquivo temporário ou `yarn.lock` alterado sem querer;
- teste para o que `docs/TESTES.md` exige;
- mudança equivalente na outra API, ou pendência anotada para o PR;
- documentação, `.env.example` e `docs/CONTEXTO.md` atualizados, se o comportamento mudou.

## 4. Preparar e procurar segredos

Adicione os arquivos pelo nome, não com `git add .`. Depois:

```bash
git diff --cached --stat
git diff --cached | docker run --rm -i ghcr.io/gitleaks/gitleaks:v8.30.1 stdin --redact -v
```

Se o Gitleaks acusar um segredo real, tire-o do código e avise o usuário. Não crie exceção para passar.

## 5. Commit

Formato em [Conventional Commits](../../../docs/REGRAS_GERAIS.md#conventional-commits), em português e sem crédito à IA. Só faça commit, push ou PR se o usuário pediu.

## Relatório

Informe, nesta ordem:

1. **Passou**: comando e resultado, com o número de testes.
2. **Falhou**: o quê e por quê.
3. **Não executado**: o quê e o motivo.
