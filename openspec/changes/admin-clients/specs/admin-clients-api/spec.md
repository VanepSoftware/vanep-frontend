## Purpose

As rotas da API que a área de Clientes lê e os proxies do painel (design D1 a D4).

## ADDED Requirements

### Requirement: Só o admin consulta

`POST /api/clients/search` e `GET /api/clients/{token}/details` SHALL responder só para o usuário do tipo `ADMIN`. Os outros tipos SHALL receber `403 auth.forbidden`, inclusive o dono do cadastro.

#### Scenario: O próprio cliente pede os detalhes

- **WHEN** um cliente chama `GET /api/clients/{token}/details` com o próprio token
- **THEN** a resposta é `403 auth.forbidden`

### Requirement: Busca por qualquer dado do atendimento

A busca SHALL casar o texto com o nome do responsável, de um dependente ou de um motorista vinculado, com o e-mail, com a cidade ou o bairro, com o CPF inteiro e com parte do telefone (design D2), sem diferenciar maiúscula nem acento.

#### Scenario: Nome do dependente

- **WHEN** o admin busca "pedro", e Pedro é dependente de Helena Costa
- **THEN** a resposta traz Helena Costa

#### Scenario: CPF com pontuação

- **WHEN** o admin busca "390.533.447-05"
- **THEN** a resposta traz só o cliente com esse CPF

#### Scenario: Parte do CPF

- **WHEN** o admin busca "390.533"
- **THEN** nenhum cliente volta por causa do CPF

#### Scenario: Caracteres de padrão

- **WHEN** o admin busca "%"
- **THEN** só voltam os clientes que têm "%" num dos campos

### Requirement: Filtros

`contractStates` SHALL aceitar uma ou mais situações, unidas por OU, e `createdFrom` SHALL trazer os clientes cadastrados a partir do instante. A busca e os filtros SHALL valer juntos.

#### Scenario: Contrato assinado e outro cancelado

- **WHEN** um cliente tem um contrato `SIGNED` e um `CANCELLED`, e o admin filtra por `ENDED`
- **THEN** esse cliente não volta

#### Scenario: Duas situações

- **WHEN** o admin filtra por `SIGNING` e `NONE`
- **THEN** voltam os clientes em assinatura e os que nunca tiveram contrato

### Requirement: Consultas não crescem com as linhas

A lista SHALL fazer o mesmo número de consultas com uma ou com várias linhas.

#### Scenario: Página com vários clientes

- **WHEN** a página tem um cliente, e depois tem quatro, cada um com dependentes, endereço e contrato próprios
- **THEN** o número de consultas é o mesmo

### Requirement: Detalhes numa leitura

Os detalhes SHALL trazer os dados do responsável, o que falta para o contrato, os dependentes, os contratos e os motoristas (design D4), e SHALL NOT trazer a avaliação.

#### Scenario: Cliente inexistente

- **WHEN** o token não existe
- **THEN** a resposta é `404 client.profile.not_found`

### Requirement: O painel não muda o cliente

A API SHALL NOT ter `PATCH /api/clients/{token}` nem `DELETE /api/clients/{token}`, e o painel SHALL NOT ter proxies que mudem o cliente.

#### Scenario: Chamada à rota antiga

- **WHEN** um admin chama `DELETE /api/clients/{token}`
- **THEN** a resposta é `405 request.method_not_allowed`, e o cliente continua no lugar
