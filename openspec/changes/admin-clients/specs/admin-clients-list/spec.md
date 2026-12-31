## Purpose

A lista de clientes do painel (`/admin/clients`). Canvas: página "Clientes", seção "Lista".

## ADDED Requirements

### Requirement: Colunas e linha

A lista SHALL ter as colunas Responsável, E-mail, Dependentes, Cidade e Contrato, com 20 linhas por página e o cadastro mais recente primeiro. Dependentes SHALL mostrar os primeiros nomes, "O próprio" quando o responsável é o único aluno e "-" sem dependentes. Contrato SHALL mostrar um chip pela tabela do design D3. A linha inteira SHALL abrir a página do cliente.

#### Scenario: Linha de um cliente

- **WHEN** Helena Costa tem Pedro e Sofia, mora em Brasília e tem um contrato em vigor
- **THEN** a linha mostra "Helena Costa", o e-mail, "Pedro e Sofia", "Brasília, DF" e "Com contrato"

#### Scenario: Sem endereço

- **WHEN** o cliente não tem endereço
- **THEN** a coluna Cidade mostra "-"

### Requirement: Texto cortado

O texto que não cabe na coluna SHALL terminar em "..." e mostrar o texto inteiro num tooltip ao passar o mouse. O texto que cabe SHALL NOT ter tooltip. Clicar no texto SHALL abrir a página do cliente.

#### Scenario: E-mail longo

- **WHEN** a pessoa passa o mouse num e-mail cortado
- **THEN** um tooltip mostra o e-mail inteiro

### Requirement: Copiar o e-mail

O botão ao lado do e-mail SHALL copiar o endereço, mostrar que copiou por 2 segundos e SHALL NOT abrir a página do cliente.

#### Scenario: Copiar

- **WHEN** a pessoa toca no botão de copiar de uma linha
- **THEN** o e-mail vai para a área de transferência, e a lista continua aberta

### Requirement: Busca sem deixar dado na URL

A busca SHALL rodar 300 ms depois da última tecla e voltar à primeira página. O texto SHALL NOT ir para a URL. Voltar da página do cliente SHALL manter a busca.

#### Scenario: Busca por CPF

- **WHEN** a pessoa busca um CPF
- **THEN** a URL não muda, e a consulta vai por `POST`

#### Scenario: Busca sem resultado

- **WHEN** a busca "Joaquim" volta vazia
- **THEN** a tela mostra "Ninguém encontrado para “Joaquim”" e "Limpar busca"

### Requirement: Filtros

"Filtrar" SHALL abrir um painel com Contrato (marca vários) e Cliente desde (Qualquer data, Últimos 7 dias, Últimos 30 dias). Só "Aplicar filtros" SHALL mudar a lista. Os filtros aplicados SHALL ficar na URL, com um chip cada, e o botão SHALL mostrar quantos são e um × que limpa todos.

#### Scenario: Dois contratos marcados

- **WHEN** estão aplicados "Com contrato" e "Em assinatura"
- **THEN** o chip diz "Contrato: Com contrato +1", e o botão mostra 1

#### Scenario: Fechar sem aplicar

- **WHEN** a pessoa marca um filtro e fecha o painel
- **THEN** a lista e a URL não mudam

### Requirement: Estados

A lista SHALL ter os estados de carregando, erro com "Tentar novamente", nenhum cliente, busca sem resultado e filtros sem resultado.

#### Scenario: Filtros sem resultado

- **WHEN** os filtros aplicados não trazem ninguém
- **THEN** a tela mostra "Nenhum cliente com esses filtros" e "Limpar filtros"
