## Context

A motivação, o escopo e as fases estão no `proposal.md`. Os requisitos estão nos specs desta change.

### O painel hoje (depois da VAN-86 e da VAN-89)

- **Rotas e layout:** as rotas ficam em `src/app/(routes)/admin/*`, e todas as páginas são client components. O `layout.tsx` monta a barra lateral (`AdminNav`) e o `DriverReviewCountsProvider`, de onde vem o contador de "Motoristas".
- **Proxies:** `src/app/api/admin/**/route.ts` repassam para a API pelo `proxyApiRequest` (JSON) e pelo `proxyBinaryDownload` (arquivos, com o `v` do `withMediaVersion`). O token da sessão nunca chega ao navegador.
- **Leitura:**
  - `useJsonResource(url)` dá `loading | error | ready` e o `latest`, para a tela não piscar num `reload`;
  - `fetchJson` lança `ApiProblemError` com o `ApiProblem` (`code`, `detail`, `field`…);
  - `problemMessage(problem, byCode, fallback)` escolhe o texto.
- **Fila de motoristas:**
  - aba, busca e página ficam na URL;
  - a busca espera 300 ms e faz `router.replace`; a página faz `router.push`;
  - a paginação é no servidor, com o `Page` do Spring lido pelo `parseQueuePage`;
  - as regras puras ficam em `src/lib/admin/driver-compliance/*.ts`, e as telas só leem o que elas devolvem.
- **Componentes prontos:** `Chip` (tons `neutral`, `brand`, `success`, `warning`, `danger`…), `ConfirmDialog` sobre o `Modal` do `<dialog>` nativo (com o erro dentro), `Notice`, `LoadError` e os componentes shadcn sobre `radix-ui` (`Popover`, `Select`, `Calendar`…).
- **Formatos de data:** em `driver-compliance/format.ts`, com `formatDate`, `formatDateTime`, `formatShortDateTime` e `daysBetween`, sempre no fuso de São Paulo.
- **Textos:** todos em `src/messages/pt-BR.ts`, lidos por `t("admin")`, com `interpolate` e `plural`.
- **Cobertura:** o `vitest` exige 85% em `src/**/*.ts`. As páginas `.tsx` ficam fora da conta, por isso a lógica precisa morar em `.ts`.
- **Permissões:** a sessão do NextAuth só traz `userType`; as permissões do usuário não chegam ao front.

### A API (vanep-api-java: pilha `VAN-32/*` e a change `contract-listings`, pilha `VAN-125/*`)

- **`GET /api/contracts`:**
  - pede `list_contracts`;
  - é paginado (`Pageable`), com os filtros do D2;
  - cada linha é o `ContractResponseDTO` completo, com os itens, o `document` e a `signature` no mesmo lote.
- **`GET /api/contracts/{token}`:** pede `show_contract` (ou ser parte do contrato). Na lista, no `GET`, no `PATCH` e no `restore`, os campos de diagnóstico e o `refusalNote` só vêm para quem tem `show_contract`.
- **`ContractResponseDTO`:**
  - partes: `clientToken`, `clientName`, `driverToken`, `driverName`;
  - `status` e `situation` (D3);
  - termos: `startsOn`, `endsOn`, `totalAmount`, `installments`, `installmentAmount`, `lastInstallmentAmount`, `dueDay`;
  - `items[]`: aluno, escola, embarque e `slots[]`, cada um com `weekday`, `leg` `OUTBOUND|RETURN`, `shift` `MORNING|AFTERNOON|NIGHT` e `pickupTime`;
  - `document`: `status`, `templateType`, `templateVersion`, `pdfSha256` (só em `READY`), `generatedAt` (o aceite), `failedAt` e `failureCode`;
  - `signature` (`null` sem documento): `status`, `sendRequested`, `sentAt`, `clientSignedAt`, `driverSignedAt`, `finishedAt`, `deadlineAt`, `signedPdfSha256`, `sendFailureCode`, `deliveryFailedAt`, `documentMissingAt`, `cancelReason`, `cancelledAt`, `refusalReason` e `refusalNote`;
  - `createdAt` e `updatedAt`: a última atividade, o maior entre o contrato e o documento (`contract_document.updated_at`, que anda a cada passo do documento e da assinatura, mas não na varredura sem novidade).
- **`signature.status`** (`SignatureStatus.deriveFrom`):
  - `CANCELLED` com o contrato `CANCELLED`;
  - `SIGNED` com qualquer status que não seja `AWAITING_SIGNATURES`;
  - fora isso: `NOT_SENT` ou `SEND_FAILED` sem `sentAt`, `FINISHING` com a assinatura do motorista, `AWAITING_DRIVER` com a do responsável, e `AWAITING_CLIENT` no resto.
- **Rotas de ação:**
  - `PATCH /{token}` `{status}` (`update_contract`):
    - transições pela `ContractTransitionPolicy`: `AWAITING_SIGNATURES → SIGNED|CANCELLED`, `SIGNED → ACTIVE|CANCELLED`, `ACTIVE → SUSPENDED|ENDED|TERMINATED|SUPERSEDED` e `SUSPENDED → ACTIVE|ENDED|TERMINATED`;
    - `SIGNED` num contrato com documento: 409 `contract.signature.required`;
    - `CANCELLED` com documento consulta a Autentique antes: 409 `contract.signature.already_signed`, ou 503 `contract.signature.provider_unavailable`;
    - transição fora da política: 409 `contract.status.invalid_transition`;
    - `SUPERSEDED`: 409 `contract.status.requires_successor`.
  - `DELETE /{token}` (`delete_contract`): 409 `contract.signature.cancel_first` se o contrato foi enviado e ainda aguarda assinaturas.
  - `POST /{token}/restore` (`restore_contract`): devolve o contrato.
  - `POST /{token}/document/retry` (`update_contract`):
    - 202 com o bloco `document`;
    - 409 `contract.document.already_ready` ou `render_in_progress`;
    - 404 `contract.document.not_found`.
  - `POST /{token}/signature/retry` (`update_contract`):
    - 202 sem corpo;
    - 409 `contract.signature.disabled`, `already_sent`, `send_in_progress` ou `not_awaiting`, e `contract.document.not_ready`;
    - 404 `contract.document.not_found`.
  - `GET /{token}/document[?v=]` e `GET /{token}/document/signed[?v=]`: o segundo responde 409 `contract.signature.not_signed` sem arquivo assinado ou quando o contrato está `CANCELLED` (em `CANCELLED`, `signature.signedPdfSha256` vem `null`, mesmo quando os arquivos foram guardados como registro interno em `SLOT_TAKEN`).
- **Busca de motoristas:** `GET /api/drivers/compliance?view=ALL&q=&size=` aceita `q` e o `Pageable` e pede `review_documents` ou `approve_driver`. Hoje só o cargo `ADMIN` vê contratos, e ele tem as duas.
- **`signature.sendRequested`** é o `isSendingRequested()`: há job de envio ou documento na Autentique. Fica `true` depois de uma falha no envio, porque o job fica gravado.

## Goals / Non-Goals

**Goals**

- As 37 telas do canvas, com dados reais da API, no padrão de código das telas de motoristas.
- A regra de cada tela num módulo puro e testado. A página só lê o que ele devolve.
- O front pronto antes do back e, com a change `contract-listings` do back, ligado ao contrato dela sem fallback.

**Non-Goals**

- Esconder ações por permissão: a sessão não traz as permissões (D15).
- Histórico do contrato, financeiro e o resumo das cláusulas (`/summary`).
- Criar contrato pelo painel: a rota saiu do back (`chore/remove-admin-contract-creation`).
- Tempo real: a página consulta de novo nos estados que mudam sozinhos (D8), sem websocket.

## Decisions

### D1. Módulo `src/lib/admin/contracts`, com regras puras e telas que só leem

Arquivos:

- **`types.ts`:** o contrato da API, campo a campo. Os campos da VAN-125 que o back ainda não manda são opcionais (`?: … | null`) e trazem um comentário.
- **`urls.ts`:** as rotas dos proxies e a página do contrato.
- **`situation.ts`:** o status da lista (D3), "Precisam de ação" (D4) e o tom do chip.
- **`filters.ts`:** os filtros como valor (`ContractFilters`), a leitura e a escrita na URL, os chips, a consulta à API e a ordenação (D5).
- **`format.ts`:** dinheiro, parcelas, tempo relativo, prazo, nº curto, endereço, dias e horários (D11).
- **`signature-steps.ts`:** os 5 passos da assinatura (D10).
- **`banner.ts`:** a faixa do topo (D9).
- **`actions.ts`:** "Mais ações" e a ação principal de cada contrato (D12).
- **`messages.ts`:** a mensagem de cada `code` (D13).
- **`spring-page.ts`** (em `src/lib/admin`): o leitor do `Page` do Spring, tirado do `parseQueuePage` para servir às duas listas. O `parseQueuePage` passa a delegar para ele, sem mudar o que devolve.

Cada função recebe o contrato e o "agora" (`now: Date`) quando o resultado depende da hora. Assim, os testes fixam o relógio.

Os componentes ficam em `src/app/(routes)/admin/contracts/**/_components/` e não decidem nada: chamam as funções acima e desenham.

### D2. O contrato com a API

O back entrega tudo na change `contract-listings` (vanep-api-java, branches `VAN-125/1-activity-situation-and-fields` e `VAN-125/2-admin-contract-filters`). O front lê os nomes do back um a um:

| # | O que o back manda | O front usa em |
|---|---|---|
| 1 | Filtros em `GET /api/contracts`: `situation` (repetível; os valores entre si com OU), `needsAction=true` (com OU junto do `situation`), `q` (nome do responsável ou do motorista sem acento, ou começo do nº), `driver` (o `token` do motorista), `updatedFrom` (instante ISO) e `sort=updatedAt,asc\|desc`. Todos opcionais e combinados com E; o `totalElements` conta com os mesmos filtros | a lista, a busca, o painel, "Precisam de ação" e o contador |
| 2 | `situation` em cada contrato, pela mesma regra do filtro (D3) | a coluna Status, a faixa e os passos |
| 3 | `signature.deliveryFailedAt`, `documentMissingAt` e `cancelledAt` (só para `show_contract`, senão `null`) | o e-mail não entregue, o documento sumido e a hora do cancelamento |
| 4 | `document.failedAt` e `failureCode` (só para `show_contract`, senão `null`) | quando e por que o documento falhou |
| 5 | `signature.sendRequested` | "Enviando" contra "Não enviado", e o "Excluir" bloqueado |
| 6 | `signature.finishedAt` | a hora do PDF assinado guardado |

Os tipos (`types.ts`) têm cada campo como o DTO: obrigatório, e `| null` onde o back pode mandar `null`.

A assinatura desligada não ganha campo: o aviso vem do 409 `contract.signature.disabled` (D16).

A busca de motoristas não muda: só o cargo `ADMIN` vê contratos, e ele tem `review_documents` e `approve_driver`. Decisão do dono em 05/12/2026.

### D3. Um status por contrato (`situation`)

O status de uma linha é o `contract.situation` da API (`situationOf`). O back usa a mesma regra no filtro, então a coluna e o filtro nunca discordam. A regra abaixo, nesta ordem, também mora no front (`computeSituation`): só vale se a API mandar um valor que o front ainda não conhece.

| Condição | `situation` | Rótulo | Tom |
|---|---|---|---|
| contrato `CANCELLED` | `CANCELLED` | Cancelado | `neutral` |
| contrato `SUPERSEDED` | `SUPERSEDED` | Substituído | `neutral` |
| contrato `ENDED` | `ENDED` | Encerrado | `neutral` |
| contrato `TERMINATED` | `TERMINATED` | Rescindido | `neutral` |
| contrato `SUSPENDED` | `SUSPENDED` | Suspenso | `warning` |
| contrato `ACTIVE` | `ACTIVE` | Em vigor | `success` |
| contrato `SIGNED` | `SIGNED` | Assinado | `success` |
| sem `document` | `AWAITING_SIGNATURES` | Aguardando assinaturas | `brand` |
| `document.status` `PENDING` | `GENERATING_DOCUMENT` | Gerando documento | `info` |
| `document.status` `FAILED` | `DOCUMENT_FAILED` | Falha no documento | `danger` |
| sem `signature`, ou `signature.status` `NOT_SENT` | `AWAITING_SEND` | Aguardando envio | `info` |
| `signature.status` `SEND_FAILED` | `SEND_FAILED` | Falha no envio | `danger` |
| `signature.status` `AWAITING_CLIENT` | `AWAITING_CLIENT` | Aguardando responsável | `brand` |
| `signature.status` `AWAITING_DRIVER` | `AWAITING_DRIVER` | Aguardando motorista | `brand` |
| `signature.status` `FINISHING` | `FINISHING` | Finalizando | `brand` |

O tom segue o momento do contrato: falha (`danger`), preparação (`info`), assinaturas (`brand`), valendo (`success`), suspenso (`warning`) e encerrado (`neutral`).

O painel de filtros oferece só os 9 status em que um contrato fica. Os outros 6 aparecem na coluna, mas não no filtro: os de passagem (`AWAITING_SIGNATURES`, `GENERATING_DOCUMENT` e `FINISHING`), as falhas (`DOCUMENT_FAILED` e `SEND_FAILED`, que estão em "Precisam de ação", D4) e `SUPERSEDED`. A ordem dos grupos vem do canvas:

- **Em andamento:** `AWAITING_SEND`, `AWAITING_CLIENT` e `AWAITING_DRIVER`;
- **Assinados:** `SIGNED`, `ACTIVE` e `SUSPENDED`;
- **Encerrados:** `ENDED`, `TERMINATED` e `CANCELLED`.

Um `situation` que o front não conhece vira o calculado: a API pode ganhar um valor antes do front.

### D4. "Precisam de ação"

Um contrato precisa da equipe quando:

- está `DOCUMENT_FAILED` ou `SEND_FAILED`;
- ou está `AWAITING_CLIENT` ou `AWAITING_DRIVER` com `signature.deliveryFailedAt` ou `signature.documentMissingAt` preenchido.

Quem filtra é o back (`needsAction=true`). O front tem a mesma regra em `needsAction(contract)` só para a faixa da página (D9) e para os testes.

E-mail não entregue e documento sumido **não são status**. O contrato continua "Aguardando responsável" ou "Aguardando motorista", e a página explica.

### D5. Filtros e URL

`ContractFilters` é o valor que a tela aplica:

```ts
type ContractFilters = {
  q: string;                          // busca, sem espaços nas pontas
  needsAction: boolean;               // o toggle "Precisam de ação"
  situations: ContractSituation[];    // na ordem do D3, sem repetir
  driver: { token: string; name: string } | null;
  updated: "any" | "today" | "7d" | "30d";
  page: number;                       // a partir de 0
};
```

- **URL:** `?q=…&needsAction=1&situation=A&situation=B&driver=tok&driverName=…&updated=7d&page=2`. Fica de fora o que está no padrão. O `driverName` vai junto para o chip mostrar o nome sem outra chamada. Um valor inválido é ignorado (um `situation` fora dos 9 do filtro sai; um `updated` desconhecido vira `any`; a página volta a 0).
- **Toggle:** ao lado da busca, "Todos" ou "Precisam de ação" com o número do contador (D7). Aberta sem parâmetros, a lista mostra "Todos". O back une `needsAction` e `situation` com OU, então os dois não convivem: ligar o toggle tira os `situations`, aplicar um status desliga o toggle, e uma URL com os dois vale só o toggle.
- **Consulta à API** (`listQuery(filters, now)`):
  - `page`, `size=20`;
  - `sort`: `updatedAt,asc` em "Precisam de ação", e `updatedAt,desc` nos outros casos;
  - `q`, `needsAction=true`, um `situation` por valor e `driver`, quando preenchidos;
  - `updatedFrom`: o início do dia em São Paulo, de hoje (`today`) ou de 6 e de 29 dias atrás (`7d` e `30d`, contando hoje), em ISO-8601 com fuso.
- **Painel:**
  - abre com uma cópia dos filtros aplicados (rascunho). Só "Aplicar filtros" muda a URL, e volta à página 0. "Limpar tudo" zera o rascunho, sem aplicar;
  - fecha com o X, com Esc e com um toque fora, e aí o rascunho se perde;
  - a busca fica fora do painel e não muda com ele.
- **Contagem de filtros e chips:** Status, Motorista e Atualizado. O toggle não conta nem vira chip, e "Limpar filtros" não mexe nele.
  - O chip de Status mostra o primeiro rótulo marcado, na ordem do painel, e "+N" com o resto.
  - O × do chip tira só aquele filtro. O chip reabre o painel.
- **Paginação:** "Anterior" e "Próxima" fazem `router.push`. Se a página pedida passou da última (a lista mudou), a tela faz `router.replace` para a última.

### D6. Busca

- O campo de busca segue o padrão da fila de motoristas: espera 300 ms depois da última tecla, faz `router.replace` (a busca não entra no histórico) e volta à página 0.
- O × limpa o campo.
- O placeholder é "Responsável, motorista ou nº do contrato".
- A busca vale junto com os filtros. Sem filtro, a linha acima da tabela diz: "{n} contratos com “{q}” no nome do responsável ou do motorista, em todas as situações."

### D7. O contador do menu

O `ContractActionCountProvider` segue o desenho do `DriverReviewCountsProvider`:

- uma leitura de `GET /api/admin/contracts?needsAction=true&size=1` para o painel todo, guardando só o `totalElements`;
- `refresh()` depois de cada ação na página do contrato, e `ensureFresh()` (15 s) ao abrir a lista e ao voltar para a aba do navegador;
- sem permissão ou com a API fora do ar, `null`: o menu e o toggle ficam sem número;
- a leitura abortada quando os efeitos são desmontados não conta para os 15 s, senão o número nunca chega em desenvolvimento, onde o React os monta duas vezes.

O número aparece no item "Contratos" do menu (`AdminNav`) e no toggle "Precisam de ação" da lista. O provider entra no `layout.tsx`, ao lado do de motoristas.


### D8. A página do contrato e a atualização sozinha

- **Leitura:** a página lê só o `GET /api/admin/contracts/{token}` (`useJsonResource`) e usa o `latest` para não piscar. Não chama o `/summary` nem nada da Autentique, e nunca mostra o link de assinatura (S5 da VAN-32).
- **Atualização sozinha:** a página lê de novo a cada 5 s enquanto:
  - o status é `GENERATING_DOCUMENT` ou `FINISHING`;
  - ou o status é `AWAITING_SEND` com `signature.sendRequested === true` ("enviando");
  - ou uma ação acabou de responder 202, ou o cancelar respondeu 409 `already_signed`. Nesse caso, a atualização dura até o status mudar ou passarem 2 minutos.
- **Aba escondida:** a consulta para (`document.visibilityState`) e volta ao reabrir a aba, com uma leitura na hora.
- **404 `contract.not_found`:** a página mostra "Contrato não encontrado". Outro erro mostra o `LoadError` com "Tentar novamente".

### D9. A faixa do topo

Aparece no máximo uma faixa, a primeira que valer nesta ordem (`contractBanner`):

| # | Quando | Tom e papel | Título | Ações |
|---|---|---|---|---|
| 1 | `DOCUMENT_FAILED` | vermelha, `alert` | Falha ao gerar o documento | Gerar documento de novo (principal) |
| 2 | `SEND_FAILED` | vermelha, `alert` | Falha no envio para assinatura | Enviar de novo (principal); com e-mail recusado, também Ver cliente e/ou Ver motorista |
| 3 | `AWAITING_SEND` e a assinatura desligada (D16) | cinza, `status` | Assinatura eletrônica desligada neste ambiente | Enviar para assinatura (desabilitado) |
| 4 | `AWAITING_SEND` sem `sendRequested` | âmbar, `status` | Contrato não enviado para assinatura | Enviar para assinatura (principal), Cancelar contrato |
| 5 | aguardando uma parte e `documentMissingAt` | vermelha, `alert` | Documento não encontrado na Autentique | Cancelar contrato |
| 6 | aguardando uma parte e `deliveryFailedAt` de quem está na vez | âmbar, `status` | E-mail de assinatura não entregue | Ver motorista, ou Ver cliente |

- **De quem é o e-mail não entregue.** A coluna é uma só e não diz a parte. A Autentique manda o e-mail ao responsável no envio, e ao motorista depois da assinatura do responsável. Então:
  - sem `clientSignedAt`, ou com `deliveryFailedAt` antes dele, o e-mail é do responsável;
  - nos outros casos, é do motorista.

  A faixa só aparece quando o e-mail é de quem está na vez. Um e-mail do responsável que já assinou não precisa mais da equipe.
- **Texto da falha no envio:** depende do `sendFailureCode`. O back diz de quem é o e-mail recusado, e o front não deduz nada:
  - `INVALID_CLIENT_EMAIL`: o serviço recusou o e-mail do responsável, pelo nome; a faixa tem "Ver cliente";
  - `INVALID_DRIVER_EMAIL`: o serviço recusou o e-mail do motorista, pelo nome; a faixa tem "Ver motorista";
  - `INVALID_SIGNER_EMAIL`: recusou os dois, ou não disse qual; a faixa tem "Ver cliente" e "Ver motorista";
  - os outros códigos: o serviço de assinatura não aceitou o envio.

  Todos os textos terminam lembrando que as partes não foram avisadas e que o prazo só começa no envio.
- **Texto da falha no documento:** quando o `failureCode` existe, a faixa diz o motivo e a hora: "erro ao gravar o arquivo (STORAGE_FAILED) · 02/12 às 14:35".
- **"Ver motorista"** abre `/admin/drivers/{driverToken}`. **"Ver cliente"** abre `/admin/clients`: a tela de clientes ainda não tem página por cliente.

### D10. A assinatura em 5 passos

`signatureSteps(contract, now)` devolve 5 passos. Cada um tem um estado, um título, um detalhe (texto com partes em destaque), uma nota opcional dentro do passo e uma caixa opcional (a nota do "Outro").

- **Estados:** `done` (verde, ✓), `current` (azul, relógio), `failed` (vermelho, ✕), `missed` (cinza, ✕, "não aconteceu") e `pending` (cinza, círculo vazio).
- **Contrato sem `document`** (criado pela equipe): os passos não aparecem. No lugar, uma linha diz que o contrato foi criado pela equipe e é assinado fora da Vanep.

| Passo | Estado e texto |
|---|---|
| 1. Documento | `GENERATING_DOCUMENT`: current, "Documento sendo gerado", "Leva poucos segundos; a página se atualiza sozinha." · `DOCUMENT_FAILED`: failed, "Documento não gerado", "{falha} · {quando}" (D9), ou "O PDF não foi gerado" sem os campos · outros: done, "Documento gerado", "Modelo de contrato v{n} · {gerado em}" |
| 2. Envio | antes do documento: pending, "Envio para assinatura", "Logo depois do documento" · `AWAITING_SEND` enviando: current, "Enviando para assinatura" · `AWAITING_SEND` não enviado: missed, "Não enviado", "O documento ficou pronto com a assinatura eletrônica desligada." · `SEND_FAILED`: failed, "Envio para assinatura falhou", "{motivo} ({code}). Nenhuma parte recebeu o link." · com `sentAt`: done, "Enviado para assinatura", "{sentAt} · as partes assinam pelo app ou pelo e-mail do serviço de assinatura" |
| 3. Responsável | com `clientSignedAt`: done, "Responsável assinou", "{nome} · {quando}" · `AWAITING_CLIENT` com `documentMissingAt`: failed, "Documento não existe mais na Autentique", "Desde {quando}. A Vanep consulta de novo a cada 6 h; se ele voltar, o contrato segue normalmente." · `AWAITING_CLIENT`: current, "Aguardando o responsável", "{nome} tem até **{prazo}** ({faltam}). Sem assinatura até lá, o contrato é cancelado e as duas partes são avisadas." · recusa do responsável: failed, "Recusado pelo responsável", "{nome} recusou{ em {quando}} · motivo: {motivo}", e a nota do "Outro" · prazo vencido na vez dele: missed, "Responsável não assinou a tempo", "O prazo terminou sem a assinatura" · cancelado antes: missed, "Responsável não assinou", "O contrato foi cancelado antes" · senão: pending, "Responsável assina", "Depois do envio" |
| 4. Motorista | com `driverSignedAt`: done, "Motorista assinou", "{nome} · {quando}" · `AWAITING_DRIVER` com `documentMissingAt`: failed, como no passo 3 · `AWAITING_DRIVER`: current, "Aguardando o motorista", "{nome} tem até **{prazo}** ({faltam}). O motorista recebeu um push quando chegou a vez dele." · recusa do motorista: failed, "Recusado pelo motorista", "{nome} recusou…" e a nota · prazo vencido na vez dele: missed, "Motorista não assinou a tempo" · cancelado antes da vez: missed, "Motorista não assinou", "O contrato foi cancelado antes da vez do motorista" · senão: pending, "Motorista assina", "Depois do responsável" |
| 5. Contrato assinado | `FINISHING`: current, "Finalizando o contrato", "Guardando o PDF assinado e conferindo a vaga dos alunos. Leva cerca de 1 minuto; a página se atualiza sozinha." · assinado (qualquer status que já passou da assinatura): done, "Contrato assinado", "PDF assinado guardado e vaga confirmada{ · finishedAt}" · `CANCELLED` com `SLOT_TAKEN`: failed, "Contrato cancelado: vaga já preenchida", "{quando} · outro contrato de {aluno}, para os mesmos dias e trechos, foi concluído antes. As duas partes foram avisadas.", e a nota "As duas assinaturas aconteceram, então o PDF assinado fica guardado como registro interno, sem download pela API, mesmo com o contrato cancelado." · `CANCELLED` (outros motivos): failed, "Contrato cancelado", com o texto do motivo (recusa: "a assinatura foi bloqueada na Autentique e a outra parte foi avisada"; prazo: "prazo para assinar terminou · as duas partes foram avisadas. Para contratar de novo, a família faz uma nova solicitação."; equipe: "cancelado pela equipe Vanep · as partes foram avisadas") · senão: pending, "Contrato assinado", "Quando as duas partes assinarem" |

- **O e-mail não entregue** (D9) vira uma nota âmbar dentro do passo de quem está na vez: "O e-mail de assinatura não chegou a {primeiro nome} em {quando}. A pessoa ainda assina pelo app."
- **O "faltam"** (`timeLeft`):
  - "faltam N h" em horas cheias, arredondando para baixo;
  - "falta 1 h";
  - "falta menos de 1 h";
  - "prazo vencido" depois do prazo (a varredura do back ainda não passou).
- **À direita do título "Assinatura":** "Começa em {startsOn}" quando o contrato está assinado, e "Até {endsOn}" quando está em vigor ou suspenso.
- **Com `cancelledAt` ou `finishedAt` em `null`** (sem `show_contract`, ou um contrato antigo), a frase sai sem a hora.
- **Os nomes** vêm completos (`clientName`, `driverName`). O texto nunca usa pronome com gênero ("ela", "dele"): a API não guarda gênero.

### D11. Formatos

- **Valor:**
  - na lista, "R$ 3.600", sem centavos quando o valor é inteiro, e "R$ 3.612,50" quando não é;
  - na página, sempre com centavos ("R$ 3.600,00");
  - tudo com `Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })`.
- **Parcelas:**
  - "12x de R$ 300,00";
  - quando a última é diferente: "11x de R$ 300,00 + 1x de R$ 290,00";
  - na lista, só "12x de R$ 300", no formato curto.
- **Outros termos:** o vencimento é "todo dia {dueDay}", e o período é "{startsOn} a {endsOn}".
- **Atualizado (lista):**
  - "agora" com menos de 1 min;
  - "há N min" com menos de 1 h;
  - "há N h" com menos de 24 h;
  - depois, em dias do calendário de São Paulo: "ontem" ou "há N dias";
  - embaixo, "04/12 · 14:02" (`formatShortDateTime`).
- **Nº do contrato:** na lista, os 8 primeiros caracteres do token; na página, o token inteiro, com "Copiar" (`navigator.clipboard`).
- **Embarque:** "{rua}, {número}{, complemento} · {bairro}, {cidade}". Uma parte vazia sai, com o separador dela.
- **Dias e horários:** sempre uma tabela "Dia · Ida · Volta" por aluno, mesmo com o mesmo horário de segunda a sexta:
  - segunda a sexta sempre têm linha; sábado e domingo, só quando têm horário;
  - a hora sai sem os segundos, e um trecho sem horário no dia mostra "—";
  - um trecho com horas diferentes no mesmo dia mostra as horas distintas, separadas por " / ".
- **Escola e turno:** "{escola} · {turnos}", com os turnos dos horários na ordem manhã, tarde, noite, ligados por " e ".
- **Datas e horas:** "02/12 às 14:31" para eventos deste ano, e "02/12/2025 às 14:31" para os de outro ano. Tudo no fuso de São Paulo.

### D12. "Mais ações" e as ações

`contractActions(contract)` devolve os itens do menu, cada um com `kind`, rótulo, descrição e, quando bloqueado, o motivo.

| Contrato | Itens (além de "Copiar nº do contrato") |
|---|---|
| `AWAITING_SIGNATURES` com documento | Cancelar contrato ("Avisa as partes e bloqueia a assinatura", ou "Avisa as partes" antes do envio); Excluir contrato |
| `AWAITING_SIGNATURES` sem documento | Marcar como assinado ("Assinado fora da Vanep"); Cancelar contrato; Excluir contrato |
| `SIGNED` | Colocar em vigor ("Libera o contrato para a rota a partir do início"); Cancelar contrato ("Avisa as partes"); Excluir (bloqueado: "Cancele antes") |
| `ACTIVE` | Suspender contrato ("Pausa o contrato até ser reativado"); Encerrar contrato ("Fim combinado do período"); Rescindir contrato ("Fim antes do período"); Excluir (bloqueado) |
| `SUSPENDED` | Reativar contrato; Encerrar; Rescindir; Excluir (bloqueado) |
| `CANCELLED`, `ENDED`, `TERMINATED` e `SUPERSEDED` | Excluir contrato |

- **Assinado:** o back aceita `SIGNED` → `CANCELLED` (`ContractTransitionPolicy`), então o menu oferece "Cancelar contrato", e "Excluir" pede o cancelamento antes. "Encerre ou rescinda antes" vale só em vigor e suspenso, que são os status que aceitam encerrar e rescindir (decisão do dono em 05/12/2026).
- **Excluir num contrato `AWAITING_SIGNATURES`** fica liberado só antes de pedir o envio: sem `sentAt`, sem `sendRequested` e com o status de assinatura em `NOT_SENT`. É a mesma regra do back, que responde 409 `cancel_first` com o envio pedido. Com `sentAt`, fica bloqueado com "Cancele antes: ele já foi enviado para assinatura". Com o envio só pedido (na fila, ou `SEND_FAILED`, em que o `sendRequested` continua `true`), fica bloqueado com "Cancele antes: o envio para assinatura já foi pedido".
- **A ação principal fica na faixa (D9), não no cabeçalho.** O cabeçalho só tem "Mais ações". É o mesmo desenho do canvas.
- **Confirmações:** toda ação que muda o contrato confirma antes. As exceções são "Gerar documento de novo", que não avisa ninguém, e "Copiar".

| Ação | Título | Texto | Botão (tom) |
|---|---|---|---|
| Cancelar | Cancelar este contrato? | As duas partes serão notificadas, e a assinatura será bloqueada na Autentique, inclusive para quem já abriu o link. Esta ação não pode ser desfeita: para contratar novamente, a família precisa fazer uma nova solicitação. | Cancelar contrato (danger) |
| Cancelar um assinado | Cancelar este contrato? | As duas partes serão notificadas. Esta ação não pode ser desfeita: para contratar novamente, a família precisa fazer uma nova solicitação. | Cancelar contrato (danger) |
| Excluir | Excluir este contrato? | O contrato deixa de aparecer nas listas e na busca. Os documentos continuam armazenados, e a exclusão pode ser desfeita logo em seguida. | Excluir contrato (danger) |
| Enviar | Enviar para assinatura? | As partes recebem o e-mail do serviço de assinatura, e o prazo de 48 h do responsável começa agora. | Enviar para assinatura (brand) |
| Colocar em vigor | Colocar este contrato em vigor? | O contrato passa a valer e entra na rota a partir de {startsOn}. Embaixo, um card amarelo com o ícone de alerta, "Ação provisória": a ação vai deixar de existir; existe porque o back ainda não põe o contrato assinado em vigor sozinho na data de início (job da fase 8, `contract-lifecycle`). | Colocar em vigor (brand) |
| Reativar | Reativar este contrato? | O contrato volta a valer. | Reativar (brand) |
| Suspender | Suspender este contrato? | O contrato fica pausado até ser reativado. | Suspender (danger) |
| Encerrar | Encerrar este contrato? | Fim combinado do período. Não pode ser desfeito. | Encerrar (danger) |
| Rescindir | Rescindir este contrato? | Fim antes do período. Não pode ser desfeito. | Rescindir (danger) |
| Marcar como assinado | Marcar como assinado? | Use só para contrato criado pela equipe e assinado fora da Vanep. | Marcar como assinado (brand) |

- **Respostas do cancelar:**
  - 409 `already_signed`: o diálogo mostra "O contrato não foi cancelado porque as duas partes já assinaram. Ele será finalizado em até 1 minuto, e a página será atualizada automaticamente." e fica só com "Fechar". A página relê o contrato e entra na atualização sozinha (D8);
  - 503 `provider_unavailable`: o diálogo mostra "Não foi possível verificar as assinaturas na Autentique. Nenhuma alteração foi feita. Tente novamente em instantes.", e o botão vira "Tentar de novo".
- **Depois de uma ação que deu certo:**
  - a página relê o contrato e o contador (D7);
  - "Gerar documento de novo" e "Enviar" mostram um aviso curto ("Gerando o documento novamente. Isso leva alguns segundos." e "Enviando para assinatura. Isso leva alguns segundos.") e entram na atualização sozinha.

### D13. Mensagens de erro

O `contractProblemMessage(problem)` escolhe o texto pelo `code`, usando um mapa próprio em `messages/pt-BR.ts`:

- `contract.not_found`;
- `contract.active_conflict`: restaurar ou colocar em vigor quando o vínculo já tem outro contrato ativo;
- `contract.document.*`: `not_found`, `not_ready`, `already_ready` e `render_in_progress`;
- `contract.signature.*`: `disabled`, `already_sent`, `send_in_progress`, `not_awaiting`, `required`, `already_signed`, `provider_unavailable`, `cancel_first` e `not_signed`;
- `contract.status.*`: `invalid_transition` e `requires_successor`;
- `auth.forbidden`.

Sem `code` conhecido, vale o `detail` da API e, por fim, um texto genérico. Os códigos entram no `ApiErrorCodes`.

### D14. Excluir e "Desfazer"

1. Depois do 204, a página guarda `{token, label}` no `sessionStorage` (`vanep.admin.contracts.deleted`) e vai para `/admin/contracts`.
2. A lista lê a chave uma vez, apaga e mostra um aviso fixo embaixo: "Contrato de {responsável} e {motorista} excluído." com "Desfazer".
3. "Desfazer" chama `POST …/restore`:
   - deu certo: abre a página do contrato;
   - deu erro: o aviso mostra a mensagem do `code`.
4. O aviso some sozinho em 10 s ou com o ×.

O `sessionStorage` evita pôr o nome das partes na URL e sobrevive à navegação do App Router.

### D15. Permissões

A sessão não traz as permissões. O front mostra todas as ações que fazem sentido para o status, a API valida, e o 403 `auth.forbidden` aparece como mensagem ("Você não tem permissão para realizar esta ação."), no diálogo ou na faixa.

Esconder por permissão fica para quando a sessão trouxer as permissões. Não há task para isso hoje.

### D16. Assinatura desligada

A tela não sabe de antemão se a assinatura está ligada no ambiente (decisão do dono em 05/12/2026).

1. "Enviar para assinatura" fica habilitado.
2. Um 409 `contract.signature.disabled` fecha o diálogo e liga um estado local da página (`signingDisabled`).
3. Esse estado troca a faixa pela de número 3 do D9, que diz "Novos contratos não são enviados para assinatura enquanto `VANEP_SIGNATURE_ENABLED` estiver desligada", com o botão desabilitado.

O estado vale até a página ser recarregada.

### D17. Componentes

- **"Mais ações":** `DropdownMenu` do `radix-ui`, com teclado, foco e `role="menu"` prontos. Um item bloqueado fica `disabled` e mostra o motivo na descrição.
- **Painel de filtros:** `Dialog` do `radix-ui`, como folha lateral à direita (`max-w-md`, altura toda), com o título "Filtros", o número de filtros e o X. O rodapé tem "Limpar tudo" e "Aplicar filtros". O Status é um select (`Popover` com `listbox` `aria-multiselectable`), não uma lista de checkboxes. O botão "Filtrar" fica no fim da barra, à direita, e a busca à esquerda.
- **Motorista:** um `Popover` com a lista, aberto pelo campo:
  - busca a partir de 2 letras, com 300 ms de espera;
  - mostra até 8 nomes;
  - escolher um guarda o token e o nome; o × tira o motorista;
  - erro na busca: "Não foi possível buscar motoristas.";
  - nenhum resultado: "Nenhum motorista com “{q}”.".
- **Confirmações:** o `ConfirmDialog` ganha duas props opcionais. `cancelLabel` muda o texto do botão de voltar ("Voltar" ou "Fechar"). `confirmHidden` esconde o botão de confirmar, para o 409 do cancelar. Os usos de hoje não mudam.
- **Aviso com "Desfazer":** um componente novo, `UndoToast`, fixo embaixo, com `role="status"`.
- **Tabela:** o mesmo grid da fila de motoristas (`ROW_GRID`, linha inteira clicável, chevron). Enquanto carrega, 6 linhas-esqueleto (`animate-pulse`).

### D18. Textos

Todos os textos ficam em `src/messages/pt-BR.ts`, em `admin.contracts` (lista, filtros, página, passos, faixa, ações, erros) e `admin.sidebar.contracts`. Plurais pelo `plural`. Nenhum texto fica no componente.

### D19. Testes

- **Regras puras:** `__tests__/admin-contracts-*.test.ts`, um arquivo por módulo, com fixtures em `__tests__/fixtures/contracts.ts`. Uma fábrica `contract(overrides)` monta o contrato de cada tela do canvas.
- **Proxies:** `__tests__/admin-contracts-routes.test.ts`, no padrão do `admin-driver-compliance-routes.test.ts`, com o `proxyApiRequest` mockado.
- **Componentes:** o que tem estado e não está no `.ts` (o painel de filtros, o menu) ganha testes de componente com `happy-dom`, como o `admin-review-panel.test.tsx`.
- **Cobertura:** os `.ts` novos ficam acima dos 85% exigidos.

## Risks / Trade-offs

- **[A regra do status duplicada no front]** → O `computeSituation` só vale quando a API manda um `situation` que o front não conhece. Os testes garantem a mesma tabela do `ContractSituation.deriveFrom` do back.
- **[E-mail não entregue atribuído à parte errada]** → A dedução do D9 erra se a Autentique reenviar o e-mail ao responsável depois de ele assinar. Isso não acontece no fluxo atual. Se acontecer, o back passa a dizer a parte.
- **[Ações que a pessoa não pode fazer]** → Sem as permissões na sessão, o menu mostra ações que podem dar 403. Hoje só o `ADMIN` entra no painel, e ele tem todas.
- **[Polling]** → A cada 5 s, só nos estados que mudam sozinhos, e para com a aba escondida. A leitura é um `GET` do contrato, já usado pelo app.

## Open Questions

Nenhuma. As decisões do dono em 05/12/2026 estão no D2 e no D16.
