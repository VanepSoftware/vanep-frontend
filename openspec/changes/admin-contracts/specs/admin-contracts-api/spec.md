## Purpose

Liga o painel às rotas de contratos da API sem expor o token da sessão, e fixa o contrato de tipos que a tela lê, campo a campo como o `ContractResponseDTO` do back (design D1 e D2).

## ADDED Requirements

### Requirement: Proxies de contratos

O painel SHALL falar com a API de contratos só por estes proxies, cada um repassando para a rota de mesmo nome em `/api/contracts`:

| Proxy | Método | API |
|---|---|---|
| `/api/admin/contracts` | GET | `/api/contracts` |
| `/api/admin/contracts/{token}` | GET, PATCH, DELETE | `/api/contracts/{token}` |
| `/api/admin/contracts/{token}/restore` | POST | `…/restore` |
| `/api/admin/contracts/{token}/document` | GET (arquivo) | `…/document` |
| `/api/admin/contracts/{token}/document/signed` | GET (arquivo) | `…/document/signed` |
| `/api/admin/contracts/{token}/document/retry` | POST | `…/document/retry` |
| `/api/admin/contracts/{token}/signature/retry` | POST | `…/signature/retry` |

O token do contrato SHALL ir codificado no caminho. Os arquivos SHALL passar pelo `proxyBinaryDownload`, com o `v` repassado.

#### Scenario: Mudança de status

- **WHEN** a página manda `PATCH /api/admin/contracts/abc` com `{"status":"SUSPENDED"}`
- **THEN** o proxy manda `PATCH /api/contracts/abc` com o mesmo corpo

#### Scenario: PDF assinado com versão

- **WHEN** o navegador abre `/api/admin/contracts/abc/document/signed?v=f00`
- **THEN** o proxy baixa `/api/contracts/abc/document/signed?v=f00` e repassa o arquivo com o tipo e o cache da API

### Requirement: Filtros repassados na lista

O proxy da lista SHALL repassar só `documentStatus`, `situation`, `needsAction`, `q`, `driver`, `updatedFrom`, `page`, `size` e `sort`, nessa ordem. O `situation` SHALL ser repassado uma vez por valor. Um parâmetro vazio ou desconhecido SHALL ficar de fora.

#### Scenario: Vários status

- **WHEN** a lista pede `?situation=AWAITING_CLIENT&situation=SIGNED&page=0&size=20&sort=updatedAt,desc`
- **THEN** o proxy chama `/api/contracts?situation=AWAITING_CLIENT&situation=SIGNED&page=0&size=20&sort=updatedAt%2Cdesc`

#### Scenario: Parâmetro desconhecido

- **WHEN** a lista pede `?q=&foo=bar`
- **THEN** o proxy chama `/api/contracts`, sem parâmetros

### Requirement: Campos da VAN-125 como o back manda

Os tipos SHALL ter `situation` e `signature.sendRequested` obrigatórios, e `signature.deliveryFailedAt`, `signature.documentMissingAt`, `signature.cancelledAt`, `signature.finishedAt`, `document.failedAt` e `document.failureCode` obrigatórios e anuláveis, como o DTO do back (design D2). O status da linha SHALL ser o `situation` da API; a regra do D3 no front SHALL valer só para um valor que o front não conhece.

#### Scenario: Status da API

- **WHEN** a API devolve um contrato com `situation` `SEND_FAILED`
- **THEN** a lista mostra "Falha no envio"

#### Scenario: Diagnóstico mascarado

- **WHEN** a API devolve um contrato `AWAITING_CLIENT` com `deliveryFailedAt` `null`, para quem não tem `show_contract`
- **THEN** a página não mostra a faixa de e-mail não entregue

### Requirement: Página do Spring nas duas listas

A lista de contratos e a fila de motoristas SHALL ler a página da API pelo mesmo `parseSpringPage`, que aceita o `Page` direto (`number`, `totalPages`) e o DTO (`page: {…}`).

#### Scenario: Página como DTO

- **WHEN** a API devolve `{content: [...], page: {number: 1, totalPages: 2, totalElements: 30}}`
- **THEN** a tela lê página 1 de 2, com 30 contratos
