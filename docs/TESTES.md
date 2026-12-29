# Testes

Vale para pessoas e para IA. Os comandos e padrões de cada stack estão no guia do projeto: [NestJS](../NestJs/docs/IA.md#testes), [Spring Boot](../SpringBoot/docs/IA.md#testes) e [front](../.agents/skills/component-testing/SKILL.md).

## Quando criar teste

| Mudança | Teste |
|---|---|
| Correção de bug | Obrigatório: um teste que falha antes da correção e passa depois |
| Regra de negócio nova ou alterada | Obrigatório: caso de sucesso e casos de erro |
| Autenticação, permissão, pagamento ou dado pessoal | Obrigatório, incluindo a tentativa de acesso indevido |
| Rota nova ou contrato alterado | Obrigatório: status, corpo da resposta e entrada inválida |
| Tela nova ou alterada | Obrigatório se há comportamento: sucesso, vazio, falha da API e o que é enviado |
| Query ou migração | Obrigatório no Spring Boot, com banco real; no NestJS, descreva no PR como testou |
| Refatoração | Os testes existentes devem continuar passando. Se não houver, crie antes de refatorar |
| Documentação, texto, formatação ou código sem lógica | Não precisa |

Na dúvida, pergunte: se isto quebrar, alguém percebe antes do usuário? Se não, crie o teste.

## Que tipo usar

Use o mais simples que pegaria o erro:

- **Unitário**: regra de negócio no service, com as dependências simuladas.
- **Integração**: rotas, validação, permissões e banco.
- **Tela**: o que a pessoa vê e faz, com a API simulada.
- **Navegador**: só os fluxos principais, com a API real.

## Como escrever

- Teste o comportamento, não a implementação.
- O nome descreve o resultado esperado: `só o dono altera ou apaga o produto`.
- Cada teste roda sozinho, em qualquer ordem, e cria os próprios dados.
- Nunca chame serviços externos reais (MercadoPago, Google Maps, S3, email): simule-os.
- Nunca use dados pessoais ou credenciais reais.
- Não persiga porcentagem de cobertura. Teste primeiro o que causa mais dano se quebrar.

## Regras para a IA

- Entregue o teste junto com a mudança, sem esperar que alguém peça.
- Em correção de bug, rode o teste antes de corrigir e confirme que ele falha pelo motivo certo.
- Rode a suíte inteira do projeto alterado antes de concluir.
- Se um teste existente falhar, descubra o motivo. Só altere o teste se o comportamento mudou de propósito, e explique isso no PR.
- Nunca apague, pule ou enfraqueça um teste para a suíte passar.
- Se um teste necessário não puder ser criado ou executado, diga isso e o motivo no PR.
