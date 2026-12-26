# Registros de decisão

Cada registro explica **por que** uma escolha foi feita, para que ninguém, inclusive a IA, a desfaça sem querer.

## Quando registrar

Registre escolhas difíceis de reverter ou que parecem estranhas para quem não conhece o motivo: arquitetura, banco, autenticação, dependência importante ou diferença proposital entre as duas APIs. Escolhas óbvias ou fáceis de desfazer não precisam.

## Como registrar

1. Copie o modelo abaixo para `NNNN-titulo-curto.md`, com o próximo número livre.
2. Inclua o registro no mesmo PR da mudança e adicione-o ao índice.
3. Não reescreva uma decisão aceita. Crie outra e marque a antiga como `substituída por NNNN`.

A IA pode redigir um registro, mas não inventa o motivo: se não souber, pergunta. Antes de contrariar uma decisão aceita, pede autorização.

## Modelo

```markdown
# NNNN: título da decisão

- Status: proposta | aceita | substituída por NNNN
- Data: AAAA-MM-DD

## Contexto
Qual problema existia e quais limites pesaram.

## Decisão
O que foi escolhido.

## Alternativas
O que foi descartado e por quê.

## Consequências
O que melhora, o que piora e do que é preciso cuidar.
```

## Índice

Nenhum registro ainda.
