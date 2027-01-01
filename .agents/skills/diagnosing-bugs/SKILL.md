---
name: diagnosing-bugs
description: Use diante de bug, erro 500, status inesperado, teste falhando ou intermitente, build ou CI quebrados, aplicação que não sobe ou dado errado no banco, no NestJS, no Spring Boot ou no front, antes de propor qualquer correção.
---

# Diagnosticar bugs

Só corrija depois de conseguir explicar a causa: qual entrada ou estado, em qual linha, produz o erro. Se o usuário pediu só o diagnóstico, pare no passo 4 e relate.

## 1. Reproduzir

- Anote o pedido exato (rota, método, corpo, usuário), o esperado e o que aconteceu.
- Leia a mensagem inteira, até a última `Caused by`, que costuma ser a origem.
- Transforme o caso no menor teste que falha. Use como base:

| Onde | NestJS | Spring Boot |
|---|---|---|
| Regra no service | `products.service.spec.ts` | `MercadoPagoServiceTest` |
| Rota, validação, permissão | `payments.controller.spec.ts` | `ApiRegressionIntegrationTest` |
| Banco | não há teste com banco real: reproduza com a aplicação no ar | `IntegrationTest`, com PostgreSQL real |

No front, use a skill `component-testing`. Veja na aba de rede se o erro é da tela ou da resposta da API.

Não conseguiu reproduzir? Diga isso e levante mais dados. Não corrija no palpite.

## 2. Localizar

- Siga o dado pelas camadas: controller, validação, service, repository, banco ou serviço externo. Ache o primeiro ponto em que ele já está errado.
- Funcionava antes? `git log --oneline -- <arquivo>` mostra o que mudou. Com um teste que falha, `git bisect` acha o commit; use um worktree separado.
- Compare com o que funciona: a mesma rota na outra API ou uma feature parecida. As diferenças conhecidas estão em `docs/CONTEXTO.md`.
- Só falha na CI ou em uma máquina? Compare versão, variável de ambiente, chaves e `node_modules` antes de culpar o código.

## 3. Testar uma hipótese por vez

Escreva "a causa é X, porque Y" e o resultado que provaria o contrário. Mude uma coisa só e observe. Se a hipótese cair, desfaça a mudança antes da próxima. Depois de três hipóteses derrubadas, pare e reveja o que você deu como certo desde o passo 1.

Log temporário ajuda, mas nunca com senha, token ou dado de pagamento, e sai antes do commit.

## 4. Confirmar a causa

A causa está confirmada quando explica **todos** os sintomas e você consegue ligar e desligar o erro mexendo só nela. Depois, procure o mesmo erro em outros lugares: quem mais chama a função, as rotas parecidas e a outra API.

## 5. Corrigir

1. Mantenha o teste que falha pelo motivo certo.
2. Corrija na origem, com a menor mudança. Um `try/catch`, um valor padrão ou um `if` no ponto em que o erro aparece costuma só escondê-lo.
3. Veja o teste passar. Desfaça a correção por um instante e veja-o falhar de novo.
4. O mesmo erro em outro lugar entra na correção se a causa for a mesma. Problema diferente: relate, sem corrigir junto.
5. Siga `pre-commit-validation`.

## Causas que já aconteceram aqui

São pistas, não respostas: confirme antes de usar. `git show <commit>` mostra a correção.

| Sintoma | Causa | Commit |
|---|---|---|
| 500 no NestJS com dado inválido | o Zod 4 expõe os erros em `issues`, não em `errors` | `bda0082` |
| 500 ao listar sem filtro no Spring Boot | parâmetro nulo na query: o PostgreSQL deduz o tipo errado; exige `CAST` | `75be40a` |
| Todo `INSERT` falha no Spring Boot | coluna `NOT NULL` na migração que a entidade não tem | `957fc54` |
| 500 no lugar de 4xx no Spring Boot | exceção do cliente sem tratamento no `GlobalExceptionHandler` | `4458c9c` |
| Requisição presa enquanto o email é enviado | `@Async` sem efeito ou SMTP dentro da transação | `9bc8aff`, `54b27ec` |
| Porta ou número de configuração ignorado no NestJS | variável de ambiente chega como texto | `54b27ec` |
| Valor `0` tratado como ausente | teste com `!valor` ou `\|\|` no lugar de `=== undefined` ou `??` | `3648f17` |
| Usuário vê ou altera dado de outro | consulta só pelo id do recurso, sem o do usuário | `12dc0f4`, `92ff656` |
| 401 em rota que deveria ser pública no Spring Boot | falta em `publicEndpoints`, ou `/api` repetido | `d834890`, `8702b16` |
| Acento corrompido | texto lido em `latin1` ou arquivo salvo com codificação errada | `c24562f`, `e771a98` |

Bug novo com causa que pode se repetir? Acrescente uma linha.

## Relatório

1. **Sintoma** e como reproduzir.
2. **Causa**, com `arquivo:linha`, e a evidência que a confirma.
3. **Correção** feita ou sugerida, e o teste que a cobre.
4. **Outros lugares** verificados.
5. **O que não foi confirmado.** Se a causa ainda é hipótese, diga que é.
