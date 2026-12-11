# Tasks: telas de contratos do painel (VAN-125)

Cada fase é uma branch empilhada na anterior (proposal, "Branches empilhadas"). Cada uma termina com `npm run lint`, `npx tsc --noEmit` e `npm test` verdes, e é commitada local.

> [!IMPORTANT]
> Mudança no texto da spec vai para a `feat(VAN-125)/spec-admin-contracts`, e a pilha é rebaseada em cima dela.

---

## 0. Spec (branch: `feat(VAN-125)/spec-admin-contracts`)

- [x] 0.1 `proposal.md`, `design.md` e os specs `admin-contracts-api`, `admin-contracts-list`, `admin-contract-page` e `admin-contract-actions`
- [x] 0.2 `openspec validate admin-contracts --strict`

---

## 1. Contrato da API (branch: `feat(VAN-125)/fase1-api-proxy`)

- [ ] 1.1 Tipos em `src/lib/admin/contracts/types.ts`, campo a campo como o `ContractResponseDTO` do back (D2)
- [ ] 1.2 `src/lib/admin/spring-page.ts` (`SpringPage`, `parseSpringPage`) e a fila de motoristas passando a usá-lo
- [ ] 1.3 URLs em `src/lib/admin/contracts/urls.ts`
- [ ] 1.4 Proxies em `src/app/api/admin/contracts/` (lista, contrato, restore, os dois PDFs, os dois retries)
- [ ] 1.5 Códigos `contract.*` no `ApiErrorCodes`
- [ ] 1.6 Testes: rotas, `spring-page` e URLs

---

## 2. Regras puras (branch: `feat(VAN-125)/fase2-regras`)

- [ ] 2.1 Fixtures em `__tests__/fixtures/contracts.ts`
- [ ] 2.2 `situation.ts`: status (D3), tom, grupos e "Precisam de ação" (D4)
- [ ] 2.3 `filters.ts`: filtros ↔ URL, abertura em "Precisam de ação", consulta à API, contagem e chips (D5)
- [ ] 2.4 `format.ts`: valor, parcelas, tempo relativo, endereço, dias, horários, turno e datas (D11)
- [ ] 2.5 Textos em `admin.contracts` e `admin.sidebar.contracts` no `pt-BR.ts`, e `messages.ts` com o mapa de erros (D13, D18)
- [ ] 2.6 Testes de cada módulo

---

## 3. Lista (branch: `feat(VAN-125)/fase3-lista`)

- [ ] 3.1 `ContractActionCountProvider` no layout do admin e "Contratos" com o contador no menu (D7)
- [ ] 3.2 Página `/admin/contracts`: busca, tabela, rodapé de páginas e os estados (D5, D6)
- [ ] 3.3 Painel "Filtrar" com rascunho, combobox de motorista e "Aplicar filtros" (D17)
- [ ] 3.4 Botão com contagem e ×, e os chips dos filtros aplicados
- [ ] 3.5 Testes do que ficou em `.ts` e dos componentes com lógica

---

## 4. Página do contrato (branch: `feat(VAN-125)/fase4-pagina`)

- [ ] 4.1 `banner.ts`: a faixa do topo, na ordem do D9
- [ ] 4.2 `signature-steps.ts`: os 5 passos (D10)
- [ ] 4.3 Página `/admin/contracts/[token]`: cabeçalho, faixa, passos, alunos, resumo, partes e documentos
- [ ] 4.4 Atualização sozinha a cada 5 s, parando com a aba escondida (D8)
- [ ] 4.5 Esqueleto, "Contrato não encontrado" e erro
- [ ] 4.6 Testes de `banner` e `signature-steps`

---

## 5. Ações (branch: `feat(VAN-125)/fase5-acoes`)

- [ ] 5.1 `actions.ts`: itens do menu por status, bloqueios e confirmações (D12)
- [ ] 5.2 "Mais ações" com o `DropdownMenu` e `ConfirmDialog` com `cancelLabel` e `confirmHidden`
- [ ] 5.3 Cancelar com o 409 `already_signed` e o 503 `provider_unavailable` no diálogo
- [ ] 5.4 Gerar o documento de novo, enviar para assinatura e a assinatura desligada (D16)
- [ ] 5.5 Mudar o status
- [ ] 5.6 Excluir com "Desfazer" (`UndoToast` e o aviso pela `sessionStorage`, D14)
- [ ] 5.7 Contador do menu lido de novo depois de cada ação
- [ ] 5.8 Testes de `actions` e do fluxo de erros
- [ ] 5.9 Coverage acima de 85%
