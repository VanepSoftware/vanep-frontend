## Purpose

A lista de contratos do painel (`/admin/contracts`): busca, o toggle "Precisam de ação", painel de filtros, chips, uma coluna Status, ordenação, paginação, estados e o contador "Precisam de ação" no menu (design D3 a D7 e D11). Canvas: "Contratos — lista, filtros e busca" 1 a 12 e a nota s1.

## ADDED Requirements

### Requirement: Um status por contrato

Cada linha SHALL mostrar um único chip de status, sem texto embaixo: o `situation` da API ou, sem ele, o calculado pela tabela do design D3, com o rótulo e o tom de lá.

#### Scenario: Documento com falha

- **WHEN** um contrato `AWAITING_SIGNATURES` tem `document.status` `FAILED`
- **THEN** a linha mostra o chip vermelho "Falha no documento"

#### Scenario: E-mail não entregue não é status

- **WHEN** um contrato `AWAITING_DRIVER` tem `signature.deliveryFailedAt`
- **THEN** a linha mostra "Aguardando motorista"

#### Scenario: Contrato em vigor

- **WHEN** o contrato está `ACTIVE`
- **THEN** a linha mostra o chip verde "Em vigor", mesmo com `signature.status` `SIGNED`

### Requirement: Colunas da lista

A lista SHALL ter as colunas Responsável (nome e "nº" com os 8 primeiros caracteres do token), Motorista, Valor (total no formato curto e "{n}x de {parcela}"), Status e Atualizado (tempo relativo e "dd/mm · hh:mm"). Em "Precisam de ação" sem filtro do painel, a última coluna SHALL se chamar "Desde". A linha inteira SHALL abrir a página do contrato.

#### Scenario: Linha de um contrato

- **WHEN** o contrato `2f9c7a10…` de Aline Prado e Juliana Rocha vale R$ 3.360 em 12x de R$ 280 e foi atualizado há 30 s
- **THEN** a linha mostra "Aline Prado", "nº 2f9c7a10", "Juliana Rocha", "R$ 3.360", "12x de R$ 280" e "agora"

### Requirement: Busca

A busca SHALL procurar por responsável, motorista ou nº do contrato, 300 ms depois da última tecla, com `router.replace` e voltando à página 0. A busca SHALL valer junto com os filtros. Sem filtros, a linha acima da tabela SHALL dizer quantos contratos têm o termo, "em todas as situações".

#### Scenario: Busca com resultado

- **WHEN** a pessoa digita "fernanda" e a API devolve 2 contratos
- **THEN** a tela diz "2 contratos com “fernanda” no nome do responsável ou do motorista, em todas as situações." e o rodapé diz "2 contratos encontrados"

#### Scenario: Busca sem resultado

- **WHEN** a busca "joaquina" volta vazia
- **THEN** a tela mostra "Nenhum contrato encontrado" e o botão "Limpar busca"

### Requirement: Painel de filtros

"Filtrar", no fim da barra da busca, à direita, SHALL abrir um painel lateral com Status (um select que abre a lista e deixa marcar vários dos 9 status filtráveis, nos grupos do design D3; fechado, mostra o primeiro marcado e "+N", ou "Todos os status"), Motorista (busca ao digitar, até 8 nomes) e Atualizado (Qualquer data, Hoje, Últimos 7 dias, Últimos 30 dias). O painel SHALL trabalhar num rascunho: só "Aplicar filtros" muda a URL, uma consulta por aplicação. "Limpar tudo" SHALL zerar o rascunho sem aplicar.

#### Scenario: Marcar e aplicar

- **WHEN** a pessoa marca "Aguardando responsável" e "Assinado", escolhe Fernanda Dias e "Últimos 7 dias" e toca em "Aplicar filtros"
- **THEN** a URL passa a ter `situation=AWAITING_CLIENT&situation=SIGNED&driver=…&driverName=Fernanda%20Dias&updated=7d`, e a lista é lida uma vez

#### Scenario: Fechar sem aplicar

- **WHEN** a pessoa marca um status e fecha o painel pelo X
- **THEN** a lista e a URL não mudam

### Requirement: Filtros aplicados

Com filtro aplicado, o botão "Filtrar" SHALL mostrar quantos são (Status conta 1, Motorista 1, Atualizado 1) e um × que limpa todos. Embaixo SHALL aparecer um chip por filtro; o chip reabre o painel e o × do chip tira só aquele. O chip de Status com mais de um marcado SHALL mostrar o primeiro e "+N".

#### Scenario: Status com dois marcados

- **WHEN** estão aplicados "Aguardando responsável" e "Assinado"
- **THEN** o chip diz "Status: Aguardando responsável +1"

#### Scenario: Tirar o último filtro

- **WHEN** a pessoa tira o único filtro aplicado
- **THEN** a URL vira `/admin/contracts` e a lista mostra todos os contratos

### Requirement: Toggle "Todos" e "Precisam de ação"

Ao lado da busca, a lista SHALL ter um toggle com "Todos" e "Precisam de ação", este com o mesmo número do menu lateral (sem número quando é zero ou não carregou). A lista aberta sem parâmetros SHALL mostrar "Todos". "Precisam de ação" SHALL ficar na URL como `needsAction=1`, sem contar no botão "Filtrar" e sem chip. Ele SHALL valer junto com a busca, o Motorista e o Atualizado, e SHALL NOT valer junto com status: escolhê-lo tira os status marcados, e aplicar um status volta para "Todos".

#### Scenario: Abrir a lista

- **WHEN** a pessoa abre `/admin/contracts` e o contador é 3
- **THEN** a lista mostra todos os contratos, com "Todos" marcado e "Precisam de ação 3" ao lado

#### Scenario: Ligar "Precisam de ação" com status marcado

- **WHEN** está aplicado "Assinado" e a pessoa toca em "Precisam de ação"
- **THEN** a URL vira `?needsAction=1` e o chip de Status some

### Requirement: Ordenação e paginação

Em "Precisam de ação", a lista SHALL pedir `sort=updatedAt,asc`, do mais antigo para o mais novo; nos outros casos, `sort=updatedAt,desc`. A lista SHALL pedir 20 por página. O rodapé SHALL dizer o total, e "Anterior" e "Próxima" SHALL ficar desabilitados nas pontas. Uma página que deixou de existir SHALL levar à última.

#### Scenario: Rodapé de "Precisam de ação"

- **WHEN** 5 contratos precisam da equipe
- **THEN** o rodapé diz "5 contratos precisam da equipe"

#### Scenario: Rodapé da lista inteira

- **WHEN** a lista sem filtro tem 128 contratos
- **THEN** o rodapé diz "128 contratos" e "Página 1 de 7"

### Requirement: Estados da lista

A lista SHALL ter os estados:

- carregando, com linhas-esqueleto;
- erro, com "Não foi possível carregar os contratos.", "Tentar novamente" e o título "A lista não carregou";
- nenhum contrato ainda, sem filtro nem busca;
- nada precisa da equipe, em "Precisam de ação" sem busca nem filtro, com "Ver todos os contratos";
- busca sem resultado, com "Limpar busca";
- filtros sem resultado, com "Limpar filtros".

#### Scenario: Nada precisa da equipe

- **WHEN** "Precisam de ação" está aplicado e a API devolve zero contratos
- **THEN** a tela mostra "Nada precisa da equipe agora" e "Ver todos os contratos", que volta para "Todos"

### Requirement: Contador no menu

O item "Contratos" do menu lateral SHALL mostrar o número de contratos em "Precisam de ação" (`totalElements` de `needsAction=true&size=1`), sem número quando é zero, sem permissão ou com erro. O número SHALL ser lido de novo depois de cada ação na página do contrato, ao abrir a lista (se tiver mais de 15 s) e ao voltar para a aba do navegador.

#### Scenario: Depois de gerar o documento de novo

- **WHEN** a pessoa gera o documento de novo e a API responde 202
- **THEN** o contador é lido de novo
