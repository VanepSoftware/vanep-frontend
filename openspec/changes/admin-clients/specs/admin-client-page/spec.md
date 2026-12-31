## Purpose

A página de um cliente no painel (`/admin/clients/[token]`), só de consulta. Canvas: página "Clientes", seção "Página do cliente".

## ADDED Requirements

### Requirement: Só consulta

A página SHALL mostrar os dados do responsável, os dependentes, os contratos e os motoristas, nessa ordem, e SHALL NOT ter nenhuma ação que mude dados.

#### Scenario: Ordem das seções

- **WHEN** a página abre
- **THEN** as seções são "Dados do responsável", "Dependentes", "Contratos" e "Motoristas"

### Requirement: O que falta para o contrato

Quando falta dado, uma faixa no topo SHALL dizer quantos são e de quem, e o campo SHALL mostrar "Falta informar". Um dado opcional vazio SHALL mostrar "Não informado" (design D6).

#### Scenario: Faltam dados do responsável e do dependente

- **WHEN** falta o telefone de Bianca e a escola, os dias e os turnos de Lucas
- **THEN** a faixa diz "Faltam 3 dados para fechar um contrato" e "Bianca: telefone. Lucas: escola, dias e turnos."

#### Scenario: Nenhum dependente

- **WHEN** Diego não tem telefone, endereço nem dependente
- **THEN** a faixa diz "Telefone, endereço e pelo menos um dependente."

#### Scenario: Nada falta

- **WHEN** o cadastro está completo
- **THEN** a faixa não aparece

### Requirement: Dados sensíveis mascarados

CPF e telefone, do responsável e dos dependentes, SHALL abrir mascarados e SHALL aparecer inteiros só ao tocar no olho, um por vez.

#### Scenario: Abrir outro dado

- **WHEN** o CPF está aberto e a pessoa abre o telefone
- **THEN** o telefone aparece inteiro, e o CPF volta a ficar mascarado

### Requirement: E-mail verificado

Um ícone ao lado de "E-mail" SHALL dizer se o e-mail foi verificado, com um texto ao passar o mouse, ao receber o foco e para o leitor de tela.

#### Scenario: E-mail não verificado

- **WHEN** o e-mail não foi verificado
- **THEN** o ícone diz "E-mail não verificado"

### Requirement: Dependentes, contratos e motoristas

Cada dependente SHALL mostrar os dados, a escola, o endereço de embarque, os dias e turnos e o chip do próprio contrato. Cada contrato SHALL ter "Ver contrato", que abre a página dele. Cada motorista SHALL abrir a página dele e mostrar a origem, a data e o estado do vínculo.

#### Scenario: O responsável é o aluno

- **WHEN** o dependente é o próprio responsável
- **THEN** ele aparece com o rótulo "O próprio responsável"

#### Scenario: Vínculo bloqueado

- **WHEN** o vínculo foi bloqueado em 03/12/2026
- **THEN** o estado diz "Bloqueado em 03/12/2026"

### Requirement: Suspender abre um aviso

O botão "Suspender" SHALL ser vermelho e preenchido e SHALL só abrir o diálogo "Suspender ainda não está disponível", sem chamar a API (design D7).

#### Scenario: Tocar em Suspender

- **WHEN** a pessoa toca em "Suspender"
- **THEN** o diálogo abre com "Entendi", e nada muda no cliente

### Requirement: Estados da página

A página SHALL ter os estados de carregando, erro com "Tentar novamente" e "Cliente não encontrado" com a volta para a lista.

#### Scenario: Token inexistente

- **WHEN** a API responde `client.profile.not_found`
- **THEN** a página mostra "Cliente não encontrado" e "Voltar para clientes"

### Requirement: Ver cliente no contrato

"Ver cliente", na página do contrato, SHALL abrir a página daquele cliente.

#### Scenario: Da página do contrato

- **WHEN** a pessoa toca em "Ver cliente" no contrato de Helena Costa
- **THEN** abre a página de Helena Costa
