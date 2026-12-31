## Why

A área de Clientes do painel é do começo do projeto. A lista só pagina: não tem busca, não tem filtro e não mostra dependentes nem contratos. Os detalhes ficam num modal com nome, e-mail, endereço e nota. E o admin pode editar, desativar e excluir a pessoa, o que não deveria acontecer: quem cuida dos próprios dados é ela, pelo app.

Esta change refaz a lista e cria a página do cliente, só de consulta. A issue no Genwork é a **VAN-181**.

A referência de design é a página "Clientes" do canvas "Telas Front Vanep" (https://claude.ai/artifact/Y1eyyqGkDtUGATPeMxfSnn), seções "Lista" e "Página do cliente". Onde o canvas e o `design.md` discordam, vale o `design.md`.

## What Changes

- **Lista** (`/admin/clients`):
  - uma busca só, por nome do responsável ou do dependente, e-mail, telefone, CPF, motorista, cidade ou bairro;
  - painel "Filtrar", com Contrato (vários) e Cliente desde, e um chip por filtro aplicado;
  - colunas Responsável, E-mail (com copiar), Dependentes, Cidade e Contrato;
  - a linha inteira abre a página do cliente;
  - paginação no servidor e os estados de carregando, erro, vazio e sem resultado.
- **Página do cliente** (`/admin/clients/[token]`):
  - dados do responsável, dependentes, contratos e motoristas;
  - faixa com o que falta para fechar um contrato;
  - CPF e telefone mascarados, abertos um por vez;
  - botão "Suspender", que por enquanto só abre um aviso.
- **API** (`vanep-api-java`): `POST /api/clients/search` e `GET /api/clients/{token}/details`, só para o admin.
- **BREAKING:** saem da API `PATCH /api/clients/{token}` e `DELETE /api/clients/{token}`. Só o painel usava os dois.
- Saem do painel: editar, trocar a foto, desativar, excluir e a avaliação do responsável.
- "Ver cliente", na página do contrato, abre a página do cliente.

### Branches

| Repositório | Branch | Conteúdo |
|----|----|----|
| `vanep-frontend` | `feat/VAN-181-clients-spec` | só esta change |
| `vanep-frontend` | `feat/VAN-181-clients` | a implementação, criada da branch da spec |
| `vanep-api-java` | `feat/VAN-181-clients-api` | a implementação da API |

O back e o front entram em staging juntos: sem o back novo a lista não carrega, e sem o front novo a tela antiga perde a edição e a exclusão.

## Capabilities

### New Capabilities

- `admin-clients-api`: as duas rotas da API, os proxies do painel e quem pode chamar.
- `admin-clients-list`: a lista, com busca, filtros, colunas, paginação e estados.
- `admin-client-page`: a página de um cliente e o aviso do "Suspender".

### Modified Capabilities

Nenhuma.

## Impact

- **Front, código novo:** `src/lib/admin/clients/`, `src/app/(routes)/admin/clients/` e os proxies `search` e `[token]/details`.
- **Front, código removido:** `client-patch.ts`, `client-photo.ts`, os textos de edição e os proxies antigos de clientes.
- **Back, código novo:** a feature `clientlookup`.
- **Back, código removido:** o `update` e o `delete` do `ClientController`, o DTO e os textos deles.
- **Fora do escopo:**
  - suspender, reativar, conta em encerramento ou encerrada, o filtro Conta e o selo do estado da conta: VAN-90;
  - tirar a avaliação do responsável da API e do app: VAN-179;
  - corrigir o e-mail antes da verificação: VAN-180.
