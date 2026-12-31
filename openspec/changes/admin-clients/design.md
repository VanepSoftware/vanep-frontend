## Context

- O painel já tem o padrão a seguir: a lista e a página de contratos (change `admin-contracts`). Filtros na URL, painel com rascunho, chips, `ListPager`, `LoadError`, regras puras em `src/lib/admin/**` e textos em `src/messages/pt-BR.ts`.
- A API já tem o caso parecido da busca de usuários: `POST /api/users/search`, por `POST` para o CPF não ir para a URL nem para o log de acesso.
- `GET /api/clients` só pagina, e o que a página precisa está espalhado em rotas sem filtro por cliente: `GET /api/dependent` devolve os dependentes de todos, os dias de aula são uma chamada por dependente, e `GET /api/client-drivers` devolve todos os vínculos.

## Goals / Non-Goals

**Goals**

- Achar um cliente por qualquer dado que a pessoa informe no atendimento.
- Ver numa página tudo o que a Vanep sabe do cliente, sem mudar nada.

**Non-Goals**

- Mudar dados do cliente pelo painel.
- Filtrar por cadastro completo ou incompleto: a página mostra o que falta.
- O estado da conta (VAN-90).

## Decisions

### D1. Duas rotas novas, só para o admin

`POST /api/clients/search` e `GET /api/clients/{token}/details`, na feature `clientlookup`, com `hasRole('ADMIN')`. A página lê uma rota só, com tudo dentro: um cliente tem poucos dependentes e poucos contratos, e assim há um carregamento e um erro. A alternativa, um filtro por cliente em cada rota que já existe, daria quatro ou mais leituras por página e quatro contratos para manter.

`GET /api/clients/{token}` continua como está, porque o próprio cliente também pode ler.

### D2. A busca

Corpo de `POST /api/clients/search`:

```json
{ "page": 0, "size": 20, "q": "helena", "contractStates": ["CONTRACTED"], "createdFrom": "2026-12-25T03:00:00Z" }
```

- `page` e `size` (1 a 100) são obrigatórios. `q` tem até 100 caracteres.
- `q` casa com qualquer um destes, sem diferenciar maiúscula nem acento:
  - parte do nome do responsável, de um dependente ou de um motorista vinculado;
  - parte do e-mail;
  - parte da cidade ou do bairro do endereço do responsável;
  - o CPF inteiro do responsável, com ou sem pontuação;
  - parte do telefone, quando o texto só tem dígitos e pontuação e pelo menos 8 dígitos.
- O bairro entra porque no DF a cidade é sempre Brasília: quem procura "Águas Claras" procura um bairro.
- A ordem é fixa: o cadastro mais recente primeiro.

Cada linha:

```json
{
  "token": "…", "name": "Helena Costa", "email": "helena.costa@email.com",
  "dependents": [{ "name": "Pedro Costa", "isSelf": false }],
  "cityName": "Brasília", "stateUf": "DF",
  "contractState": "CONTRACTED", "createdAt": "…"
}
```

A resposta é um `PagedModel` (`content` e `page`). O número de consultas não cresce com o número de linhas.

### D3. A situação do contrato do cliente

Um rótulo por cliente, o primeiro que servir. O filtro usa a mesma regra.

| `contractState` | Quando | Rótulo |
|----|----|----|
| `CONTRACTED` | tem contrato `SIGNED`, `ACTIVE` ou `SUSPENDED` | Com contrato |
| `SIGNING` | tem contrato `AWAITING_SIGNATURES` | Em assinatura |
| `ENDED` | só tem contratos fechados (`ENDED`, `TERMINATED`, `CANCELLED`, `SUPERSEDED`) | Encerrado |
| `NONE` | nunca teve | Sem contrato |

Na página, cada dependente tem o próprio `contractState`, pelos contratos em que ele aparece.

### D4. A página

`GET /api/clients/{token}/details` responde `404 client.profile.not_found` ou:

- `token`, `name`, `email`, `emailVerified`, `phone`, `document`, `birthDate`, `gender`, `address`, `lastLoginAt`, `termsAcceptedAt`, `createdAt`;
- `missing[]`: o que a `ContractReadinessPolicy` diz que falta, do responsável e de cada dependente (`subject`, `dependentToken`, `field`);
- `dependents[]`: `token`, `name`, `isSelf`, `birthDate`, `gender`, `document`, `phone`, `email`, `school`, `address`, `schoolDays[]` e `contractState`;
- `contracts[]`, o que começa por último primeiro: `token`, `dependentNames[]`, `driverToken`, `driverName`, `startsOn`, `endsOn` e `situation`;
- `drivers[]`, o vínculo mais novo primeiro: `driverToken`, `driverName`, `status`, `origin`, `blockedAt` e `createdAt`.

A resposta não traz a avaliação do responsável.

### D5. O texto da busca não fica na URL

Os filtros e a página ficam na URL, como em contratos. O texto da busca não: ele pode ser CPF, e-mail ou telefone. Ele fica no `sessionStorage`, para voltar da página do cliente sem perder a busca, e some quando a aba fecha.

### D6. "Falta informar" e "Não informado"

"Falta informar", em âmbar, só no dado que impede o contrato, ou seja, no que veio em `missing`. O que é opcional e está vazio fica "Não informado". Sem nenhum dependente, a faixa também conta "pelo menos um dependente", que a política do back não cobre.

### D7. "Suspender" abre um aviso

O botão já entra no lugar e na cor finais, mas só abre um diálogo que diz que a suspensão está em construção. Nenhuma chamada é feita. A VAN-90 troca o diálogo pelo fluxo de verdade.

### D8. Diferenças para o canvas

- Sem os selos "Ativo", "Suspenso" e "Encerrando", sem a linha "Usuário removido" e sem o filtro Conta: são da VAN-90.
- A coluna Cidade e o cabeçalho mostram a cidade e a UF do endereço. No DF isso é "Brasília, DF", e o bairro aparece no endereço completo.

## Risks / Trade-offs

- **Back e front fora de ordem em staging** quebram a tela de clientes. Os dois PRs entram juntos.
- **Busca por parte do texto não usa índice.** Com a base de hoje não pesa. Se pesar, o caminho é um índice de trigramas no Postgres.
- **A página expõe dados pessoais, inclusive de menores.** Só o admin lê, e CPF e telefone abrem mascarados.
