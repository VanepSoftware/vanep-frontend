# Tasks: clientes do painel (VAN-181)

Cada tarefa vira um ou mais commits, com lint e testes verdes e revisão antes de seguir.

## 0. Spec (`vanep-frontend`, `feat/VAN-181-clients-spec`)

- [x] 0.1 `proposal.md`, `design.md` e os três specs
- [x] 0.2 `openspec validate admin-clients --strict`

## 1. API (`vanep-api-java`, `feat/VAN-181-clients-api`)

- [ ] 1.1 `ClientContractState`: a regra do D3
- [ ] 1.2 `POST /api/clients/search`: filtro, consulta, contagem e linha (D2)
- [ ] 1.3 `GET /api/clients/{token}/details` (D4)
- [ ] 1.4 Remover `PATCH` e `DELETE /api/clients/{token}`
- [ ] 1.5 Testes: busca, filtros, permissão por tipo de usuário e número de consultas

## 2. Front (`vanep-frontend`, `feat/VAN-181-clients`)

- [ ] 2.1 Tipos, URLs e proxies
- [ ] 2.2 Regras puras da lista: filtros, busca, corpo da consulta e linha
- [ ] 2.3 Tela da lista
- [ ] 2.4 Regras puras da página: formatos, o que falta e rótulos
- [ ] 2.5 Tela da página e o aviso do "Suspender"
- [ ] 2.6 "Ver cliente" do contrato abre a página
- [ ] 2.7 Remover o código e os textos de edição
- [ ] 2.8 Testes e cobertura acima de 85%
