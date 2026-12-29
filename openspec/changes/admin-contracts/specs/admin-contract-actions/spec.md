## Purpose

O que a equipe faz num contrato pelo painel: o menu "Mais ações", cancelar, excluir com "Desfazer", gerar o documento de novo, enviar para assinatura e mudar o status, com as confirmações e cada resposta da API (design D12 a D16). Canvas: "Ações e confirmações" 1 a 9 e a nota s4.

## ADDED Requirements

### Requirement: Itens de "Mais ações"

"Mais ações" SHALL mostrar "Copiar nº do contrato" e os itens da tabela do design D12 para o status do contrato. Um item bloqueado SHALL aparecer desabilitado, com o motivo no lugar da descrição.

#### Scenario: Aguardando responsável

- **WHEN** a pessoa abre "Mais ações" num contrato `AWAITING_CLIENT`
- **THEN** o menu tem "Copiar nº do contrato", "Cancelar contrato" ("Avisa as partes e bloqueia a assinatura") e "Excluir contrato" desabilitado ("Cancele antes: ele já foi enviado para assinatura")

#### Scenario: Falha no envio

- **WHEN** a pessoa abre "Mais ações" num contrato `SEND_FAILED`, com `sendRequested` verdadeiro
- **THEN** "Excluir contrato" aparece desabilitado ("Cancele antes: o envio para assinatura já foi pedido")

#### Scenario: Assinado

- **WHEN** a pessoa abre "Mais ações" num contrato `SIGNED`
- **THEN** o menu tem "Colocar em vigor", "Cancelar contrato" ("Avisa as partes") e "Excluir contrato" desabilitado ("Cancele antes")

#### Scenario: Em vigor

- **WHEN** a pessoa abre "Mais ações" num contrato `ACTIVE`
- **THEN** o menu tem "Suspender contrato", "Encerrar contrato", "Rescindir contrato" e "Excluir contrato" desabilitado ("Encerre ou rescinda antes")

#### Scenario: Cancelado

- **WHEN** a pessoa abre "Mais ações" num contrato `CANCELLED`
- **THEN** o menu tem "Excluir contrato" habilitado

### Requirement: Confirmar antes de mudar

Cancelar, excluir, enviar para assinatura e cada mudança de status SHALL abrir uma confirmação com o título, o texto e o botão do design D12. Um erro da API SHALL aparecer dentro do diálogo, com a mensagem do `code` (design D13), sem fechá-lo.

#### Scenario: Sem permissão

- **WHEN** a API responde 403 `auth.forbidden` ao suspender
- **THEN** o diálogo mostra "Você não tem permissão para realizar esta ação." e continua aberto

### Requirement: Cancelar

Cancelar SHALL mandar `PATCH {status: "CANCELLED"}`. No 409 `contract.signature.already_signed`, o diálogo SHALL mostrar que as duas partes já assinaram, ficar só com "Fechar" e a página SHALL entrar na atualização sozinha. No 503 `contract.signature.provider_unavailable`, o diálogo SHALL dizer que nada mudou e trocar o botão por "Tentar de novo".

#### Scenario: As duas partes já assinaram

- **WHEN** a pessoa confirma o cancelamento e a API responde 409 `already_signed`
- **THEN** o diálogo diz "O contrato não foi cancelado porque as duas partes já assinaram. Ele será finalizado em até 1 minuto, e a página será atualizada automaticamente." com só "Fechar"

#### Scenario: Autentique fora do ar

- **WHEN** a pessoa confirma o cancelamento e a API responde 503 `provider_unavailable`
- **THEN** o diálogo diz "Não foi possível verificar as assinaturas na Autentique. Nenhuma alteração foi feita. Tente novamente em instantes." e o botão vira "Tentar de novo"

### Requirement: Excluir com "Desfazer"

Excluir SHALL mandar `DELETE` e, no 204, levar à lista inteira com o aviso "Contrato de {responsável} e {motorista} excluído." e "Desfazer". "Desfazer" SHALL mandar `POST …/restore` e abrir o contrato. O aviso SHALL sumir em 10 s ou pelo ×. O 409 `contract.signature.cancel_first` SHALL aparecer no diálogo.

#### Scenario: Desfazer a exclusão

- **WHEN** a pessoa exclui um contrato cancelado e toca em "Desfazer" no aviso
- **THEN** o painel restaura o contrato e abre a página dele

### Requirement: Gerar o documento de novo

"Gerar documento de novo" SHALL mandar `POST …/document/retry` sem confirmação. No 202, a página SHALL avisar "Gerando o documento novamente. Isso leva alguns segundos.", ler o contrato e o contador de novo e entrar na atualização sozinha. Os 409 `already_ready` e `render_in_progress` SHALL mostrar a mensagem do `code` e ler o contrato de novo.

#### Scenario: Documento já está sendo gerado

- **WHEN** a API responde 409 `contract.document.render_in_progress`
- **THEN** a página mostra "O documento já está sendo gerado." e lê o contrato de novo

### Requirement: Enviar para assinatura

"Enviar para assinatura" e "Enviar de novo" SHALL confirmar e mandar `POST …/signature/retry`. No 202, a página SHALL avisar "Enviando para assinatura. Isso leva alguns segundos." e entrar na atualização sozinha. No 409 `contract.signature.disabled`, a página SHALL trocar a faixa pela de assinatura ainda não liberada para o motorista, com o botão habilitado para tentar de novo depois que a flag `CONTRACT_SIGNATURE` for ligada (design D16).

#### Scenario: Assinatura ainda não liberada

- **WHEN** a pessoa confirma o envio e a API responde 409 `contract.signature.disabled`
- **THEN** o diálogo fecha e a faixa "Assinatura ainda não liberada para este motorista" aparece com "Enviar para assinatura" habilitado

#### Scenario: Envio depois de ligar a flag

- **WHEN** a flag é ligada para o motorista e a pessoa confirma o envio de novo, na mesma página
- **THEN** a API responde 202, a faixa some e a página acompanha o envio

#### Scenario: Envio já na fila

- **WHEN** a API responde 409 `contract.signature.send_in_progress`
- **THEN** o diálogo mostra "Este contrato já está sendo enviado para assinatura." e a página lê o contrato de novo

### Requirement: Mudar o status

Colocar em vigor, suspender, reativar, encerrar e rescindir SHALL mandar `PATCH {status}` com `ACTIVE`, `SUSPENDED`, `ACTIVE`, `ENDED` e `TERMINATED`. O painel SHALL NOT oferecer marcar um contrato como assinado: ele só fica assinado pelo serviço de assinatura. Depois de dar certo, a página SHALL mostrar o contrato devolvido e ler o contador de novo.

#### Scenario: Suspender

- **WHEN** a pessoa confirma "Suspender" num contrato em vigor
- **THEN** a API recebe `{"status":"SUSPENDED"}` e o chip vira "Suspenso"

#### Scenario: Transição recusada

- **WHEN** a API responde 409 `contract.status.invalid_transition`
- **THEN** o diálogo mostra "Esta mudança de status não é permitida para o contrato agora."
