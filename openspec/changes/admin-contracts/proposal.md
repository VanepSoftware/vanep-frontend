## Why

Na VAN-31, o PDF do contrato passou a ser gerado por um job, e esse job pode falhar. Na VAN-32, o contrato passou a ser assinado na Autentique. Com isso, o envio pode falhar, o e-mail de assinatura pode não chegar e o documento pode sumir de lá. Além disso, os contratos que ficaram com o PDF pronto antes de a assinatura ser ligada não são enviados sozinhos. Quem resolve todos esses casos é a equipe Vanep, e o painel ainda não tem nenhuma tela de contratos: hoje a única saída é chamar a API à mão.

Esta change cria a parte de contratos do painel (`/admin/contracts`), no padrão das telas de motoristas da VAN-86, e antecipa a parte de contratos da VAN-27. A issue no Genwork é a **VAN-125**.

O front inteiro sai agora, contra o contrato da API descrito no `design.md`. O back ainda vai ganhar os filtros e alguns campos (D2). Até lá, esses campos ficam opcionais nos tipos e a tela funciona sem eles. Os fallbacks estão marcados e saem quando o back entrar. Pode quebrar enquanto o back não tem as rotas: a lista com filtro, por exemplo, depende dos filtros novos.

A referência de design é o canvas "Telas Front Vanep" (https://claude.ai/artifact/Y1eyyqGkDtUGATPeMxfSnn), versão `1796508117-a461`, com 37 telas:

- **Contratos — lista, filtros e busca:** 12 telas;
- **Contrato — documento e assinaturas em andamento:** 9 telas;
- **Contrato — depois da assinatura:** 7 telas;
- **Ações e confirmações:** 9 telas;
- as notas `s1` a `s5` ao lado de cada seção.

Onde o canvas e o back discordam, vale o back. Onde o canvas e o `design.md` discordam, vale o `design.md`.

## What Changes

- **Lista de contratos** (`/admin/contracts`):
  - busca por responsável, motorista ou nº do contrato;
  - painel lateral "Filtrar", com Status (vários, mais o atalho "Precisam de ação"), Motorista e Atualizado;
  - chips com os filtros aplicados;
  - uma coluna Status, com um rótulo por contrato;
  - paginação no servidor;
  - estados de carregando, erro e vazios;
  - abre em "Precisam de ação" quando há algo nela.
- **Página do contrato** (`/admin/contracts/[token]`):
  - cabeçalho com as partes, o status, o nº e "Mais ações";
  - faixa no topo quando a equipe precisa agir;
  - a assinatura em 5 passos;
  - alunos e trajetos, resumo, partes e documentos;
  - atualização sozinha enquanto o documento está sendo gerado, o contrato está sendo enviado ou está finalizando.
- **Ações:**
  - cancelar, com os erros 409 e 503 dentro do diálogo;
  - excluir, com "Desfazer";
  - gerar o documento de novo;
  - enviar para assinatura;
  - mudar o status (colocar em vigor, suspender, reativar, encerrar, rescindir, marcar como assinado).
- **Menu lateral:** "Contratos", com o contador de "Precisam de ação".
- **Proxies** em `src/app/api/admin/contracts/`: lista, contrato, restore, os dois PDFs e as duas rotas de retry.
- **O que o back ainda precisa** (D2): os filtros da lista, o `situation` e os campos novos de `signature` e `document`.

### Branches empilhadas

- A primeira é a branch da spec, `feat(VAN-125)/spec-admin-contracts`, criada da `main` e só com esta change do openspec.
- Cada fase `feat(VAN-125)/fase<n>-<nome>` nasce da branch anterior, e o PR dela aponta a anterior como base.
- A pilha entra na `main` depois da change do back.

```
main ─ spec ─ fase1 ─ fase2 ─ fase3 ─ fase4 ─ fase5
```

> [!IMPORTANT]
> **A spec mora numa branch só.** Se o texto da spec mudar durante uma fase, a mudança vai para a `feat(VAN-125)/spec-admin-contracts`, nunca para a branch da fase. Depois, a pilha inteira é rebaseada em cima dela, na ordem.

### Entrega fatiada

| Fase | Conteúdo | Depende de |
|----|----------|------------|
| Spec | Só esta change do openspec | `main` |
| 1 | Contrato da API: tipos, URLs, proxies, códigos de erro e o leitor de página do Spring compartilhado | Spec |
| 2 | Regras puras: status e "Precisam de ação", filtros e URL, consulta à API, formato (valor, datas, horários) e textos | Fase 1 |
| 3 | Lista: página, busca, painel de filtros, chips, estados e o contador no menu | Fase 2 |
| 4 | Página do contrato: cabeçalho, faixa, passos da assinatura, alunos, resumo, partes, documentos e atualização sozinha | Fase 3 |
| 5 | Ações: "Mais ações", confirmações, retries, mudar status, excluir com "Desfazer" | Fase 4 |

Cada fase leva os próprios testes e termina com `npm run lint`, `npx tsc --noEmit` e `npm test` verdes.

## Capabilities

### New Capabilities

- `admin-contracts-api`: proxies do painel para as rotas de contratos e o contrato de tipos que a tela lê.
- `admin-contracts-list`: a lista, com busca, filtros, status, ordenação, paginação, estados e o contador do menu.
- `admin-contract-page`: a página de um contrato, com cabeçalho, faixa, passos da assinatura e as seções.
- `admin-contract-actions`: "Mais ações" e cada ação, com as confirmações e as respostas da API.

### Modified Capabilities

Nenhuma.

## Impact

- **Código novo:** `src/lib/admin/contracts/`, `src/app/(routes)/admin/contracts/` e `src/app/api/admin/contracts/`.
- **Código mudado:**
  - `src/components/admin-nav.tsx`, com o item e o contador;
  - `src/app/(routes)/admin/layout.tsx`, com o provider do contador;
  - `src/messages/pt-BR.ts`;
  - `src/lib/admin/api-problem.ts`, com os códigos `contract.*`;
  - `src/lib/admin/driver-compliance/queue.ts`, que passa a usar o leitor de página compartilhado.
- **API** (vanep-api-java): consome as rotas de contratos da VAN-31 e da VAN-32 e depende dos itens do D2, a entrar numa change do back.
- **Fora do escopo:**
  - o histórico de eventos (`contract_event`) e o financeiro, que ficam na VAN-27;
  - o alerta automático de documento com falha, que é a VAN-126;
  - o resumo das cláusulas (`/summary`), que as telas não usam.
