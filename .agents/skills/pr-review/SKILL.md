---
name: pr-review
description: Use ao revisar um PR, uma branch ou o diff local deste repositório, inclusive o próprio trabalho antes de abrir o PR.
---

# Revisar mudanças

A revisão procura problemas concretos. Não altere arquivos nem publique comentários no PR sem que peçam.

## Levantar o diff

```bash
git fetch origin
git diff origin/main...HEAD   # commits da branch
git diff HEAD                 # mudanças ainda não commitadas
git status --short            # arquivos novos não aparecem no diff
```

Para um PR do GitHub, use `gh pr view <n>` e `gh pr diff <n>`, ou as ferramentas do GitHub disponíveis se o `gh` não estiver instalado. Leia também o código em volta e quem chama o que mudou.

## O que procurar

1. **Acesso**: a rota nova está protegida? A busca usa o id do recurso **e** o do usuário do token?
2. **Entrada**: há `ZodValidationPipe` ou `@Valid`? Uploads e listagens têm limite?
3. **Vazamento**: senha, token ou dado de pagamento em resposta, log ou commit.
4. **Falha parcial**: várias escritas seguidas sem transação. O que sobra no banco se a segunda falhar?
5. **Pagamentos**: webhook repetido, fora de ordem ou com o MercadoPago fora do ar.
6. **Contrato**: rota, campo ou status alterado quebra clientes? A outra API acompanhou ou a pendência está no PR?
7. **Banco**: migração existente editada, dados atuais ignorados, entidade diferente do schema.
8. **Testes**: seguem `docs/TESTES.md`? Falhariam se a mudança fosse desfeita?
9. **Decisões**: contraria algo em `docs/decisoes/`?

Exemplo do item 4, a partir de `setAsDefault` em `addresses.service.ts`:

```ts
await this.addressesRepository.clearDefaultForUser(userId);
// se a próxima linha falhar, o usuário fica sem endereço padrão
await this.addressesRepository.update(addressId, { isDefault: true });
```

## Confirmar antes de relatar

Para cada suspeita, encontre a entrada ou o estado que causa o erro e siga o código até o resultado. Sem esse cenário, descarte ou apresente como dúvida. Problema que já existia antes do diff vai separado. Formatação fica com o Prettier e o ESLint.

## Resultado

Liste os problemas do mais grave ao menos grave, cada um com:

- `arquivo:linha`;
- o que está errado;
- o cenário que causa a falha e a consequência;
- a correção sugerida.

Termine com o que foi executado e o que não foi verificado. Se não encontrou problemas, diga isso.
