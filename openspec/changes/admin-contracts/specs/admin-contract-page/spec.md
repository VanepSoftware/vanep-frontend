## Purpose

A página de um contrato no painel (`/admin/contracts/[token]`): cabeçalho, faixa do topo, assinatura em 5 passos, alunos e trajetos, resumo, partes e documentos, com a atualização sozinha nos estados que mudam sem a equipe (design D8 a D11). Canvas: "Contrato — documento e assinaturas em andamento" 1 a 9, "Contrato — depois da assinatura" 1 a 7 e as notas s2 e s3.

## ADDED Requirements

### Requirement: Uma leitura só

A página SHALL ler só o `GET /api/admin/contracts/{token}`. Ela SHALL NOT chamar o `/summary`, a Autentique ou o link de assinatura, e SHALL NOT mostrar o link de assinatura.

#### Scenario: Abrir um contrato

- **WHEN** a pessoa abre um contrato
- **THEN** a página faz uma leitura do contrato e mostra todas as seções com ela

### Requirement: Cabeçalho

O cabeçalho SHALL mostrar a trilha "Contratos / {responsável} e {motorista}", o título "{responsável} e {motorista}", o chip do status (design D3), o nº completo com o botão "Copiar nº do contrato", "gerado no aceite da proposta em {data}" (ou "criado pela equipe em {data}" sem documento) e o botão "Mais ações".

#### Scenario: Copiar o nº

- **WHEN** a pessoa toca em "Copiar nº do contrato"
- **THEN** o token inteiro vai para a área de transferência e o botão avisa "Copiado"

### Requirement: Faixa do topo

A página SHALL mostrar no máximo uma faixa, a primeira que valer na ordem do design D9, com o tom, o papel (`alert` ou `status`), o título, o texto e as ações de lá. Sem nenhuma, a página SHALL NOT mostrar faixa.

#### Scenario: Envio falhou pelo e-mail do responsável

- **WHEN** o status é `SEND_FAILED` com `sendFailureCode` `INVALID_CLIENT_EMAIL`
- **THEN** a faixa vermelha "Falha no envio para assinatura" diz que o serviço recusou o e-mail do responsável, pelo nome, e tem "Enviar de novo" e "Ver cliente"

#### Scenario: Envio falhou pelo e-mail do motorista

- **WHEN** o status é `SEND_FAILED` com `sendFailureCode` `INVALID_DRIVER_EMAIL`
- **THEN** a faixa diz que o serviço recusou o e-mail do motorista, pelo nome, e tem "Enviar de novo" e "Ver motorista"

#### Scenario: Envio falhou sem saber de quem é o e-mail

- **WHEN** o status é `SEND_FAILED` com `sendFailureCode` `INVALID_SIGNER_EMAIL`
- **THEN** a faixa diz que o serviço recusou os e-mails das partes, ou não disse qual, e tem "Enviar de novo", "Ver cliente" e "Ver motorista"

#### Scenario: Não enviado

- **WHEN** o status é `AWAITING_SEND` e `sendRequested` não é verdadeiro
- **THEN** a faixa âmbar "Contrato não enviado para assinatura" tem "Enviar para assinatura" e "Cancelar contrato"

#### Scenario: Enviando

- **WHEN** o status é `AWAITING_SEND` com `sendRequested` verdadeiro
- **THEN** a página não mostra faixa e o passo 2 mostra "Enviando para assinatura"

#### Scenario: E-mail não entregue ao motorista

- **WHEN** o status é `AWAITING_DRIVER` e `deliveryFailedAt` é depois de `clientSignedAt`
- **THEN** a faixa âmbar "E-mail de assinatura não entregue" cita o motorista e tem "Ver motorista"

#### Scenario: E-mail do responsável que já assinou

- **WHEN** o status é `AWAITING_DRIVER` e `deliveryFailedAt` é antes de `clientSignedAt`
- **THEN** a página não mostra a faixa de e-mail não entregue

#### Scenario: Documento sumiu

- **WHEN** o status é `AWAITING_CLIENT` com `documentMissingAt`
- **THEN** a faixa vermelha "Documento não encontrado na Autentique" tem "Cancelar contrato"

### Requirement: Assinatura em 5 passos

A seção "Assinatura" SHALL mostrar "48 h para cada parte: o responsável conta do envio, o motorista da assinatura do responsável." e os 5 passos do design D10 (documento, envio, responsável, motorista, contrato assinado), cada um com o estado, o título e o detalhe de lá. À direita do título SHALL aparecer "Começa em {startsOn}" no contrato assinado e "Até {endsOn}" no em vigor ou suspenso. Sem documento, a seção SHALL mostrar só que o contrato foi criado pela equipe.

#### Scenario: Na vez do responsável

- **WHEN** o status é `AWAITING_CLIENT` com o prazo daqui a 23 h 10 min
- **THEN** o passo 3 diz "Aguardando o responsável" e "Helena Costa tem até 05/12 às 14:32 (faltam 23 h)…"

#### Scenario: Recusa com "Outro"

- **WHEN** o contrato foi cancelado por `CLIENT_REFUSED` com `refusalReason` `OTHER` e `refusalNote`
- **THEN** o passo 3 diz "Recusado pelo responsável", o motivo "Outro" e a caixa "Nota de {responsável} · só a equipe Vanep vê" com o texto; o passo 4 diz "Motorista não assinou"; o passo 5, "Contrato cancelado"

#### Scenario: Vaga já preenchida

- **WHEN** o contrato foi cancelado por `SLOT_TAKEN`
- **THEN** os passos 3 e 4 estão feitos e o passo 5 diz "Contrato cancelado: vaga já preenchida", com a nota de que o PDF assinado fica guardado

#### Scenario: Prazo do motorista vencido

- **WHEN** o contrato foi cancelado por `SIGNATURE_EXPIRED` com `clientSignedAt`
- **THEN** o passo 4 diz "Motorista não assinou a tempo"

### Requirement: Seções do contrato

A página SHALL mostrar:

- **Alunos e trajetos:** "{n} aluno(s) · fotos dos dados do aceite: não mudam se o cadastro mudar"; por aluno, o nome, "{escola} · {turno}", o embarque e a tabela "Dia · Ida · Volta" do design D11;
- **Resumo:** valor total, parcelas, vencimento e período;
- **Partes:** responsável com "Ver cliente" e motorista com "Ver motorista";
- **Linhas:** uma linha fina SHALL separar cada aluno, cada item do Resumo, cada parte e cada documento;
- **Documentos:** "Contrato (PDF)" e "Contrato assinado (PDF)", cada um com "Abrir" em nova aba quando existe (exceto contratos `CANCELLED`, cujo PDF assinado não é baixável pela API) e, quando não existe ou está indisponível, o porquê ("Sendo gerado agora", "Não foi gerado", "Fica disponível quando as duas partes assinarem", "Sendo guardado: as duas partes assinaram", "Não existe: o contrato foi cancelado antes das assinaturas", "Indisponível para download: contrato cancelado (guardado apenas como registro interno)").

#### Scenario: Dias e horários

- **WHEN** o aluno tem ida às 06:40 e volta às 12:30, de segunda a sexta, de manhã
- **THEN** o aluno mostra "Colégio Delta · manhã" e a tabela com uma linha de "Seg" a "Sex", cada uma com "06:40" na ida e "12:30" na volta

#### Scenario: PDF assinado

- **WHEN** o contrato não está `CANCELLED` e tem `signedPdfSha256`
- **THEN** "Contrato assinado (PDF)" diz "Com as duas assinaturas e o registro de autenticidade" e "Abrir" leva a `/api/admin/contracts/{token}/document/signed?v={signedPdfSha256}`

#### Scenario: PDF assinado em contrato cancelado após assinaturas

- **WHEN** o contrato está `CANCELLED` com `clientSignedAt` e `driverSignedAt` preenchidos (ex.: `SLOT_TAKEN` ou cancelamento da equipe após assinatura)
- **THEN** "Contrato assinado (PDF)" não mostra "Abrir" e explica "Indisponível para download: contrato cancelado (guardado apenas como registro interno)"

### Requirement: Atualização sozinha

A página SHALL ler o contrato de novo a cada 5 s enquanto o status for `GENERATING_DOCUMENT`, `FINISHING` ou `AWAITING_SEND` com `sendRequested`, e por até 2 minutos depois de uma ação que respondeu 202 ou do 409 `already_signed` do cancelar, até o status mudar. Com a aba escondida, a consulta SHALL parar e voltar com uma leitura ao reabrir.

#### Scenario: Documento gerando

- **WHEN** o contrato está `GENERATING_DOCUMENT` e fica `READY` 8 s depois
- **THEN** a página mostra "Documento gerado" sem a pessoa recarregar

### Requirement: Carregando e não encontrado

A página SHALL mostrar um esqueleto enquanto carrega, "Contrato não encontrado" com "Voltar para contratos" no 404 `contract.not_found`, e a faixa de erro com "Tentar novamente" nos outros erros.

#### Scenario: Contrato excluído

- **WHEN** a API responde 404 `contract.not_found`
- **THEN** a página diz "Contrato não encontrado" e "O nº pode estar errado, ou o contrato foi excluído. Contratos excluídos não aparecem nas listas."
