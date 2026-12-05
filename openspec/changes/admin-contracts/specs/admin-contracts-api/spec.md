## Purpose

Liga o painel às rotas de contratos da API sem expor o token da sessão, e fixa o contrato de tipos que a tela lê, com os campos que o back ainda vai mandar como opcionais (design D1 e D2).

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

### Requirement: Campos da VAN-125 opcionais

Os tipos SHALL ter `situation`, `signature.sendRequested`, `signature.deliveryFailedAt`, `signature.documentMissingAt`, `signature.cancelledAt`, `signature.finishedAt`, `document.failedAt` e `document.failureCode` como opcionais. A tela SHALL funcionar com cada um ausente, como diz o design D2.

#### Scenario: Contrato sem os campos novos

- **WHEN** a API devolve um contrato `AWAITING_CLIENT` sem `situation` nem `deliveryFailedAt`
- **THEN** a lista mostra "Aguardando responsável", calculado pela regra do D3, e a página não mostra a faixa de e-mail não entregue

### Requirement: Página do Spring nas duas listas

A lista de contratos e a fila de motoristas SHALL ler a página da API pelo mesmo `parseSpringPage`, que aceita o `Page` direto (`number`, `totalPages`) e o DTO (`page: {…}`).

#### Scenario: Página como DTO

- **WHEN** a API devolve `{content: [...], page: {number: 1, totalPages: 2, totalElements: 30}}`
- **THEN** a tela lê página 1 de 2, com 30 contratos
