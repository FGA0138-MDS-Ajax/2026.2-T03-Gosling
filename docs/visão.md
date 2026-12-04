**Gosling - VolunJá**

# Visão do Produto e do Projeto

**Versão 0.5**

Arquivos de referência: [PDF](documento%20de%20visao.pdf) · [Word](documento%20de%20visao.docx).

A revisão de **02/12/2026** registra o incremento na `developer`, commit [`0e6deea`][snapshot-atual], após o fechamento da janela da Sprint 11. O VolunJá oferece cadastro de voluntários, ONGs e projetos sociais, publicação e busca de vagas, candidatura com documentos, triagem, agenda e moderação. [Acompanhamento das sprints](sprints.md) · [Documento de Arquitetura](arquitetura.md)

Este documento registra as informações gerais do produto e do projeto desenvolvidos pelo grupo Gosling na disciplina de Métodos de Desenvolvimento de Software (MDS), no semestre 2026.2. Trata-se de um artefato vivo: ele é refinado e atualizado ao longo de todo o ciclo de vida do produto, e cada revisão é registrada no Histórico de Revisões (Tabela 2). Adotam-se os padrões da ABNT para a numeração de figuras, tabelas e quadros e para as referências bibliográficas.

## Tabela 1 – Integrantes do Grupo

| **Mat.** | **Nome** | **Função (responsabilidade)** | **Pontos de participação na elaboração** |
|----|----|----|----|
| 231026661 | Cauã Henrique Moura Rodrigues | Dev Frontend/Backend | 25 |
| 232027529 | Juan Yuri Gabriel Brito Silva | Scrum Master | 25 |
| 232005432 | Miguel Tobias de Lima Galvão | Dev Frontend/Backend | 25 |
| 222026528 | Rafael Rodrigues Alencar | Dev Frontend/Backend | 25 |
| **Total de pontos** |  |  | **100** |

Fonte — Elaborado pela equipe Gosling (2026).

## Tabela 2 – Histórico de Revisões

| **Data** | **Versão** | **Descrição** | **Autor** |
|----|----|----|----|
| 17/09/2026 | 0.0 | Criação da estrutura inicial dos documentos de visão e arquitetura | Cauã Henrique Moura Rodrigues |
| 17/09/2026 | 0.1 | Estruturação do documento conforme template da disciplina; registro do problema, da declaração de posição do produto, dos objetivos, do escopo inicial e do backlog preliminar | Equipe Gosling |
| 21/09/2026 | 0.2 | Preenchimento completo do documento no template da disciplina (seções 1 a 7), com espaços reservados para as informações pendentes | Equipe Gosling |
| 30/09/2026 | 0.3 | Preenchimento dos campos de pesquisa bem como alinhamento de sprints definidas conforme o andamento do projeto | Equipe Gosling |
| 18/10/2026 | 0.4 | Inclusão do calendário do voluntário (RF26) e do bloqueio de conflitos de horário (RF27); detalhamento dos horários das vagas, regras de negócio e critérios de aceitação. | Equipe Gosling |
| 02/12/2026 | 0.5 | Fechamento das 11 sprints com percentuais de conclusão, situação do backlog, resultados CT01–CT14 e observação de usabilidade. | Equipe Gosling |

Fonte: Histórico do projeto e da PR #95.

## 1 VISÃO GERAL DO PRODUTO

### 1.1 Problema

#### 1.1.1 Contexto de negócio

O trabalho voluntário é um dos principais insumos do terceiro setor brasileiro. Organizações Não Governamentais (ONGs), associações e projetos sociais atrelados a essas organizações dependem de pessoas dispostas a doar tempo e competências para executar suas atividades-fim - acolhimento, educação, saúde, assistência, cultura, meio ambiente e defesa de direitos. Do outro lado, existe um contingente de pessoas interessadas em atuar como voluntárias, mas que não sabe onde procurar oportunidades.

Hoje, a divulgação de vagas de voluntariado é **descentralizada e informal**: acontece em perfis de redes sociais, grupos de mensagens, cartazes, sites próprios de cada organização e pelo boca a boca. Assim, a oferta (vagas das ONGs) e a demanda (pessoas dispostas a se voluntariar) não se encontram de forma sistemática e, quando se encontram, frequentemente há incompatibilidade de **interesse, disponibilidade de horário, localização e tipo de atividade**. O Quadro 1 sintetiza o tema, o problema e a questão-problema que orientam este documento.

**Quadro 1 –** Síntese do tema, problema e questão-problema

| **Item** | **Descrição** |
|----|----|
| **Tema** | Desenvolvimento de uma plataforma de voluntariado para conectar voluntários e ONGs, com foco em UX. |
| **Problema** | Pessoas interessadas em realizar trabalho voluntário e organizações que necessitam de voluntários têm dificuldade para se encontrar e identificar oportunidades compatíveis quanto a interesse, disponibilidade, localização e necessidades das atividades. |
| **Questão-problema** | Como facilitar o encontro entre pessoas interessadas em trabalho voluntário e organizações que necessitam de voluntários, considerando suas necessidades e disponibilidades? |

Fonte — Elaborado pela equipe Gosling (2026).

#### 1.1.2 Problema encontrado

Atualmente as ONGs e os trabalhadores voluntários têm dificuldade de centralizar suas publicações de vagas, bem como dificuldade de saber onde buscar todas as vagas de trabalho voluntário disponíveis. O problema tem duas perspectivas:

- **ONG:** pouca visibilidade das vagas fora da própria rede de contatos, triagem manual de candidatos e ausência de registro organizado das candidaturas (IBGE, 2018).

- **Voluntário:** Dificuldade de descobrir e utilizar canais de busca (IBGE, 2018).

**Figura 1 –** Diagrama de Ishikawa do problema

[![Diagrama de Ishikawa: causas da dificuldade de conectar voluntários e ONGs.](assets/visao/figura1-ishikawa.png)](assets/visao/figura1-ishikawa.png)

Fonte: Elaborado por Miguel Tobias com o auxílio da IA Claude.

A Figura 1 tem como efeito o fato de que **voluntários e ONGs não se encontram de forma eficiente**, com causas agrupadas em cinco categorias interligadas. A dispersão da **informação** torna o **processo** de triagem manual e caro para a ONG; esse custo faz com que organizações com equipes pequenas (**pessoas**) invistam pouco em captação, o que realimenta a baixa visibilidade. Já a ausência de um canal digital adequado (**tecnologia**) impede que critérios de **compatibilidade** (turno, carga horária, modalidade e localização) sejam aplicados antes do contato humano.

#### 1.1.3 Solução de software proposta

Propõe-se uma **aplicação web** que centraliza a publicação e a busca de vagas de voluntariado, atuando como ponte entre ONGs e voluntários. A solução ataca as causas da Figura 1 em quatro frentes: reúne as vagas em um catálogo único com campos padronizados (*informação*); transforma esses campos em filtros de busca (*compatibilidade*); estrutura a candidatura, do envio de documentos ao comprovante e ao contato com o responsável (*processo*); e oferece às ONGs um canal de divulgação sem exigir infraestrutura própria (*tecnologia*).

A solução também oferece um calendário pessoal com as vagas em que o voluntário possui candidatura ativa e os horários de cada dia (RF26). Antes de registrar uma nova candidatura, verifica a agenda e impede sobreposição com outra vaga, identificando o conflito para o usuário (RF27).

O **foco em UX** faz parte da solução: como o público é heterogêneo em idade e familiaridade digital, uma interface confusa reproduziria dentro do sistema a mesma barreira que existe fora dele. Por isso, usabilidade e acessibilidade são requisitos do backlog (seção 4.4) e são medidas conforme a seção 5.1.

### 1.2 Declaração de Posição do Produto

O Quadro 2 apresenta a declaração de posição do produto no formato proposto pela disciplina.

**Quadro 2 –** Declaração de posição do produto

| **Para:** | Pessoas interessadas em realizar trabalho voluntário e organizações do terceiro setor (ONGs e associações) que necessitam de voluntários. |
|----|----|
| **Necessidade:** | Encontrar, de forma centralizada e confiável, oportunidades de voluntariado e voluntários compatíveis quanto a interesse, disponibilidade, localização e necessidades da atividade. |
| **O VolunJá** | É uma aplicação web de conexão entre voluntários e organizações do terceiro setor. |
| **Que:** | Reúne em um só lugar as vagas de voluntariado, permite buscá-las por filtros que refletem a disponibilidade real do voluntário e conduz a candidatura até o contato com o responsável pela vaga, com emissão de comprovante. |
| **Ao contrário:** | Da divulgação dispersa em redes sociais, grupos de mensagens e sites de cada organização. Sem o produto, a conexão continua dependendo do acaso: a ONG não preenche suas vagas e o voluntário desiste por não encontrar uma oportunidade compatível. |
| **Nosso produto:** | Estrutura a busca sobre os mesmos campos que a ONG preenche ao publicar a vaga e tem a interface projetada e avaliada com foco em UX, para ser utilizável por pessoas com diferentes níveis de familiaridade digital. |

Fonte — Elaborado pela equipe Gosling (2026).

O diferencial declarado no Quadro 2 se apoia em dois pontos: a padronização dos campos da vaga, que viabiliza a busca por compatibilidade, e o cuidado com a experiência de uso.

#### 1.2.1 Usuários-alvo e clientes

**Quadro 3 –** Usuários-alvo e clientes do produto

| **Usuário-alvo** | **Características** | **Por que o produto é importante para ele** |
|----|----|----|
| **Voluntário** | Pessoa física interessada em doar tempo a causas sociais; possui disponibilidade limitada e específica (turnos, dias, carga horária); perfil heterogêneo em idade, formação e familiaridade digital - de estudantes a aposentados. | Passa a ter um ponto único de busca, com filtros que respeitam sua agenda e sua localização, além de um registro formal da candidatura e um comprovante da atividade. |
| **ONG / Organização** | Organização do terceiro setor, frequentemente com equipe reduzida e sem área dedicada à captação de voluntários; possui demandas recorrentes e sazonais por mão de obra voluntária. | Ganha visibilidade para suas vagas além da própria rede de contatos e recebe candidaturas já organizadas segundo os critérios que ela mesma definiu, reduzindo o esforço de triagem. |
| **Cliente / P.O.** | Professor da disciplina, que acompanha o histórico de commits e o desenvolvimento do projeto; tem como ponto de contato com a equipe o monitor responsável pelo grupo Gosling. | Avalia se o produto atende aos seus usuários-alvo e se cumpre os requisitos previamente delimitados pelo escopo do problema, sendo quem valida e homologa as entregas da equipe. |

Fonte — Elaborado pela equipe Gosling (2026).

Como mostra o Quadro 3, voluntários e ONGs são os usuários diretos e representam as duas pontas da conexão; o cliente valida se a solução atende ao escopo.

#### 1.2.2 Alternativas competitivas

O Quadro 4 compara o produto às plataformas já existentes que conectam pessoas a oportunidades de trabalho, voluntário ou não.

**Quadro 4 –** Análise de alternativas competitivas

| **Plataforma** | **O que oferece** | **Limitações para o problema** | **Proposta considerada para o VolunJá** |
|----|----|----|----|
| **LinkedIn** | Oferta de trabalhos remunerados e posts como mídias sociais | Dificuldade de ONGs se cadastrarem e manterem trabalhos não remunerados pois não são destacados na plataforma | Nosso produto será destinado especificamente para trabalhos voluntários sem fins lucrativos, mantendo um pé de igualdade na visibilidade das vagas |
| **InfoJobs** | Oferta de trabalhos remunerados | Dificuldade de ONGs se cadastrarem e manterem trabalhos não remunerados pois não são destacados na plataforma pois não possuem valores significativos de bonificação | Nosso produto será destinado especificamente para trabalhos voluntários sem fins lucrativos, mantendo um pé de igualdade na visibilidade das vagas |
| **Atados** | Oferta de trabalhos voluntários | Não há uma credibilidade por perfil de voluntários ou FAQ das ONGs | O VolunJá inclui agenda de candidaturas, filtros de compatibilidade e histórico de horas validadas pela instituição. |

Fonte — Elaborado pela equipe Gosling (2026).

### 1.3 Objetivos do Produto

**Objetivo geral:** desenvolver uma aplicação web que facilite o encontro entre pessoas interessadas em trabalho voluntário e organizações que necessitam de voluntários, considerando as necessidades e as disponibilidades de ambas as partes.

**Objetivos específicos:**

1. Permitir que organizações se cadastrem e publiquem vagas com informações padronizadas.
2. Permitir que voluntários se cadastrem e mantenham um perfil com seus interesses e sua disponibilidade.
3. Oferecer busca de vagas por filtros de causa, modalidade, local, carga horária e período.
4. Estruturar a candidatura, com envio de documentação e emissão de comprovante.
5. Conectar o responsável pela vaga na ONG ao voluntário candidato.
6. Entregar uma interface acessível e fácil de usar para pessoas com diferentes níveis de familiaridade digital.
7. Permitir que o voluntário consulte sua agenda de vagas e impedir candidaturas com horários sobrepostos (RF26 e RF27).

Os filtros e os campos padronizados ajudam a comparar as oportunidades. A candidatura, a triagem e o contato após o aceite organizam o processo das instituições. A agenda auxilia o voluntário a evitar sobreposições, e o teste CT07 avalia a jornada de uso.

### 1.4 Tecnologias utilizadas

**Quadro 5 –** Tecnologias, ferramentas e métodos adotados

| **Categoria** | **Tecnologia / ferramenta** | **Uso no projeto** |
| --- | --- | --- |
| Versionamento | Git, GitHub e pull requests | A `developer` recebe a integração. A `main` é a branch prevista para releases e permanece no commit inicial. |
| Documentação | MkDocs Material e GitHub Pages | A branch `docs` aciona o workflow de publicação. |
| Frontend | JavaScript, React, React Router, Vite e Axios | Aplicação web responsiva e serviços HTTP. |
| Backend | Python 3.12, FastAPI, Pydantic e SQLAlchemy | API REST, validações, regras de negócio e persistência. |
| Banco e implantação | MySQL 8.4, Alembic, Nginx e Docker Compose | Esquema versionado, serviços da aplicação e persistência em volumes. |
| Interface | Figma | Protótipos e referência para o redesign integrado pela #97. |
| Gestão e comunicação | GitHub Issues/PRs, Discord e Teams | Backlog e evidências no GitHub, comunicação conforme a matriz do projeto. |
| Testes | pytest, Vitest, Playwright, axe-core e GitHub Actions | Suítes automatizadas, com avaliação de usabilidade por observação. |
| Métodos | Scrum, XP, MoSCoW, GQM e Ishikawa | Processo, priorização, métricas e análise do problema. |

Fonte: Repositório e plano do projeto. [Documento de Arquitetura](arquitetura.md) · [CI da developer][ci-atual]

## 2 VISÃO GERAL DO PROJETO

### 2.1 Ciclo de vida do projeto de desenvolvimento de software

O projeto adota um **ciclo de vida iterativo e incremental**, em sprints de 7 dias, de quarta a terça-feira. A Figura 2 instancia esse ciclo conforme o modelo apresentado na disciplina.

**Figura 2 –** Ciclo de vida adotado no projeto

[![Ciclo de vida do projeto: metodologia ágil, Scrum, XP, métodos e ferramentas.](assets/visao/figura2-ciclo-de-vida.png)](assets/visao/figura2-ciclo-de-vida.png)

Fonte: Elaborado por Miguel Tobias com o auxílio da IA Claude.

- **Metodologia:** ágil, baseada em Scrum e XP.

- **Processo:** sprints com planejamento, desenvolvimento, revisão e retrospectiva (seção 3).

- **Procedimentos:** cerimônias do Scrum, conceito de preparado (DoR) e conceito de pronto (DoD).

- **Métodos:** MoSCoW, GQM, diagrama de Ishikawa e testes de usabilidade.

- **Ferramentas:** as listadas no Quadro 5.

A escolha se justifica pelo contexto: um projeto acadêmico de um semestre, com equipe de quatro pessoas, prazo fixo e requisitos que ainda dependem de pesquisa com usuários. Iterações curtas permitem validar a interface com usuários a cada incremento, o que é indispensável para o foco em UX, e antecipam a detecção de problemas de escopo e de inexperiência com as tecnologias (riscos R2 e R3 do Quadro 8).

### 2.2 Organização do Projeto

O Quadro 6 distribui os papéis do projeto, sem relação de hierarquia entre eles; um mesmo integrante pode acumular papéis.

**Quadro 6 –** Papéis e responsabilidades

| **Papel** | **Atribuições** | **Responsável** | **Participantes** |
|----|----|----|----|
| **Desenvolvedor** | Codificar o produto e os testes unitários, refatorar e revisar código. | Grupo | Cauã, Juan, Miguel, Rafael |
| **Dono do Produto (P.O.)** | Manter e priorizar o backlog, organizar o escopo das sprints e validar as entregas. | Professor e Monitores | Ajax, Sophia |
| **Scrum Master** | Facilitar as cerimônias e remover impedimentos. | Líder do Grupo | Juan |
| **Analista de Qualidade** | Garantir o conceito de pronto, inspecionar o código e revisar os testes. | Grupo | Cauã, Juan, Miguel, Rafael |
| **Designer / UX** | Elaborar protótipos e conduzir os testes de usabilidade. | Grupo | Cauã, Juan, Miguel, Rafael |
| **Cliente** | Validar requisitos, participar das revisões e homologar as entregas. | Professor da disciplina | Monitor responsável pelo grupo Gosling |

Fonte — Elaborado pela equipe Gosling (2026).

### 2.3 Planejamento das Fases e/ou Iterações do Projeto

Em **02/12/2026**, a equipe confirmou **100% de conclusão nas 11 sprints**. O percentual registra a conclusão das entregas previstas até o fechamento consolidado, incluindo integrações que ocorreram após a janela planejada de cada sprint.

**Tabela 3 –** Planejamento e conclusão das sprints

| **Sprint** | **Produto (Entrega)** | **Data início** | **Data fim** | **Entregável(eis)** | **Responsáveis** | **% conclusão** |
|----|----|----|----|----|----|----|
| Sprint 1 | Definição do produto | 16/09/2026 | 22/09/2026 | DV (versão inicial) e Ishikawa | Grupo | **100%** |
| Sprint 2 | Conclusão do Documento de Visão | 23/09/2026 | 29/09/2026 | DV (entrega em 30/09) e BLP | Grupo | **100%** |
| Sprint 3 | Documento de Arquitetura | 30/09/2026 | 06/10/2026 | DA (entrega em 07/10) | Grupo | **100%** |
| Sprint 4 | Protótipo e apresentação do DV | 07/10/2026 | 13/10/2026 | PROTO; apresentação do DV (14/10) | Grupo | **100%** |
| Sprint 5 | Apresentação do DA e preparação do ambiente | 14/10/2026 | 20/10/2026 | Apresentação do DA (19/10); ambiente configurado | Grupo | **100%** |
| Sprint 6 | Kick-off do desenvolvimento: cadastro e autenticação (CN01) | 21/10/2026 | 27/10/2026 | Incremento e RT | Grupo | **100%** |
| Sprint 7 | Perfis de voluntário e de organização (CN02 e CN03) | 28/10/2026 | 03/11/2026 | Incremento e RT | Grupo | **100%** |
| Sprint 8 | Publicação e gestão de vagas (CN04) | 04/11/2026 | 10/11/2026 | Incremento e RT; ponto de controle (09/11 ou 11/11) | Grupo | **100%** |
| Sprint 9 | Busca, candidatura e calendário (CN05, CN06 e CN10) | 11/11/2026 | 17/11/2026 | Incremento e RT; inspeção (16/11) | Grupo | **100%** |
| Sprint 10 | Triagem, conexão e comprovante (CN07 e CN08); correção dos defeitos da inspeção | 18/11/2026 | 24/11/2026 | Incremento e RT | Grupo | **100%** |
| Sprint 11 | Ajustes de UX e entrega final | 25/11/2026 | 01/12/2026 | Incremento e RU; apresentação do software (30/11 ou 02/12) | Grupo | **100%** |

Fonte — Planejamento original e fechamento informado pela equipe. [Evidências por sprint](sprints.md#planejado-e-realizado)

Em 02/12, após a janela da Sprint 11, a [PR #122][pr122] integrou triagem com documentos, contato bilateral após o aceite e moderação de voluntários.

### 2.4 Matriz de Comunicação

O Quadro 7 apresenta a estratégia de comunicação usada para acompanhar o progresso do projeto.

**Quadro 7 –** Matriz de comunicação

| **Descrição** | **Área / Envolvidos** | **Periodicidade** | **Produtos gerados** |
|----|----|----|----|
| Acompanhamento das atividades, dos riscos e das pendências | Equipe do projeto | Semanal | Ata de reunião; relatório de situação |
| Planejamento da sprint | Equipe e P.O. | Início de cada sprint | Backlog da sprint |
| Revisão e retrospectiva da sprint | Equipe, P.O. e cliente | Fim de cada sprint | Incremento validado; ações de melhoria |
| Comunicação da situação do projeto | Equipe, professor e monitor | Semanal | Ata de reunião; relatório de situação |

Fonte — Elaborado pela equipe Gosling (2026).

Canais utilizados: Discord.

### 2.5 Gerenciamento de Riscos

Os riscos são identificados, classificados pelo grau de exposição (probabilidade × impacto) e revisados a cada sprint, na retrospectiva. Para cada risco há um plano de mitigação, que busca evitá-lo, e um de contingência, aplicado caso ele ocorra, conforme o Quadro 8.

**Quadro 8 –** Riscos do projeto

| **Risco** | **Exposição** | **Mitigação** | **Contingência** |
|----|----|----|----|
| **R1** - Afastamento ou desistência de um integrante | Alta | Código coletivo, documentação atualizada e programação em par. | Redistribuir tarefas e renegociar o escopo da sprint. |
| **R2** - Inexperiência com as tecnologias escolhidas | Alta | Escolher tecnologias conhecidas pela equipe e reservar tempo de estudo na Sprint 5. | Simplificar a solução técnica e adiar requisitos Could. |
| **R3** - Escopo grande demais para o semestre | Alta | Priorizar com MoSCoW e fechar o MVP apenas com requisitos Must. | Acionar o replanejamento (seção 2.6) e cortar requisitos Should e Could. |
| **R4** - Conflito de agenda entre os integrantes | Média | Fixar horários de reunião e registrar a comunicação assíncrona. | Ajustar a carga da sprint à disponibilidade real. |
| **R5** - Indisponibilidade do cliente para validar entregas | Média | Agendar validações com antecedência e registrar requisitos por escrito. | P.O. valida provisoriamente, com homologação posterior em ata. |
| **R6** - Interface não atender ao foco em UX | Alta | Prototipar antes de codificar e testar a usabilidade a cada incremento. | Usar a Sprint 11 para corrigir os problemas encontrados. |
| **R7** - Requisitos baseados em hipóteses, sem contato direto com ONGs e voluntários | Alta | Basear os requisitos em dados públicos e em vagas reais; testar o protótipo com potenciais voluntários a cada incremento. | Revisar o backlog e reprogramar as funcionalidades cujas hipóteses não se confirmarem. |

Fonte — Elaborado pela equipe Gosling (2026).

### 2.6 Critérios de Replanejamento

O projeto é replanejado quando:

- menos de 70% dos itens comprometidos na sprint são concluídos;

- um risco de exposição alta do Quadro 8 se concretiza;

- a capacidade da equipe diminui, por afastamento ou indisponibilidade de integrantes;

- um requisito Must é incluído, alterado ou removido pelo cliente;

- uma entrega é rejeitada na revisão da sprint ou reprovada em teste de usabilidade.

Todo replanejamento gera uma nova versão deste documento, registrada na Tabela 2.

## 3 PROCESSO DE DESENVOLVIMENTO DE SOFTWARE

O processo segue o **Scrum**, com os papéis do Quadro 6, e incorpora práticas do **XP**. Ele é um guia para a equipe, não uma regra rígida, e instancia o ciclo de vida da seção 2.1. A Figura 3 ilustra o fluxo de trabalho.

**Figura 3 –** Fluxo de trabalho do processo de desenvolvimento

[![Fluxo de desenvolvimento: refinamento, planejamento, design, desenvolvimento, verificação, revisão e retrospectiva.](assets/visao/figura3-processo-de-desenvolvimento.png)](assets/visao/figura3-processo-de-desenvolvimento.png)

Fonte: Elaborado por Miguel Tobias com auxílio da IA Gemini.

### 3.1 Scrum adaptado

Cada sprint percorre as atividades abaixo, cada uma com um responsável:

1. **Refinamento do backlog** (P.O., contínuo): detalhar e priorizar os itens.
2. **Planejamento da sprint** (equipe e P.O.): selecionar os itens e dividi-los em tarefas.
3. **Design de interface** (Designer/UX): prototipar os itens antes de codificar.
4. **Desenvolvimento** (Desenvolvedores): codificar e testar, com integração contínua.
5. **Verificação** (Analista de Qualidade): executar o roteiro de testes e revisar o código.
6. **Revisão da sprint** (equipe, P.O. e cliente): apresentar e validar o incremento.
7. **Retrospectiva** (Scrum Master): avaliar o processo e atualizar riscos e métricas.

### 3.2 Práticas do XP adotadas

- **Programação em par** nas tarefas mais complexas, disseminando conhecimento (riscos R1 e R2).

- **Código coletivo**: qualquer integrante pode alterar qualquer parte do código, mediante revisão.

- **Integração contínua** na branch developer, com *pull requests* revisados antes do *merge*.

- **Refatoração** contínua, sem alterar o comportamento do sistema.

- **Testes automatizados** escritos junto com cada funcionalidade.

- **Ritmo sustentável**: a carga de cada sprint é dimensionada pela velocidade medida.

### 3.3 Conceito de preparado e conceito de pronto

**Preparado (DoR):** o item só entra na sprint se tiver critérios de aceitação claros, prioridade MoSCoW definida e cenário associado (Tabela 5).

**Pronto (DoD):** o item só é concluído quando está integrado à branch developer por *pull request* revisado, tem testes automatizados passando, atende aos critérios de aceitação e passou pelo roteiro de testes da seção 6.2.

## 4 DECLARAÇÃO DE ESCOPO DO PROJETO

O escopo do produto corresponde a uma **aplicação web** na qual será possível:

- realizar o **cadastro de uma ONG**, que poderá cadastrar vagas de trabalho voluntário com as informações: vaga, descrição da vaga, descrição das atividades, área de atuação/causa, modalidade (presencial, remoto ou híbrido), local, carga horária, período (manhã, tarde, noite ou madrugada) e número de vagas;

- realizar o **cadastro de voluntários**, que poderão buscar vagas dentro de seus interesses, a partir de filtros sobre as informações básicas de uma vaga;

- realizar a **candidatura à vaga**, encaminhando a documentação necessária e recebendo um comprovante;

- realizar a **ponte de conexão** entre o responsável pela vaga na ONG e o voluntário, para as demais tratativas.

O escopo inclui o calendário do voluntário e o bloqueio de candidaturas incompatíveis com seus compromissos na plataforma. Cada vaga deve informar datas e horários exatos de início e fim de todas as ocorrências; o período do dia e a carga horária permanecem como informações de busca.

### 4.1 Backlog do produto

O backlog é organizado por perfis (seção 4.2) e cenários (seção 4.3) e detalhado na Tabela 6 (seção 4.4). A priorização usa a técnica MoSCoW, com o seguinte significado para este produto, a ser validado pelo P.O.:

- **Must:** sem o requisito, o produto não responde à questão-problema do Quadro 1; compõe o MVP.

- **Should:** aumenta o valor entregue, mas sua ausência não impede o fluxo principal.

- **Could:** agrega conveniência; só é feito se sobrar capacidade e é o primeiro a sair no replanejamento.

O planejamento inicial usou as fontes indiretas do Quadro 9. As hipóteses foram acompanhadas nas revisões do projeto. O relatório CT07 registra uma primeira sessão de uso com um voluntário. [Usabilidade](testes/usabilidade.md)

**Quadro 9 –** Técnicas de elicitação utilizadas

| **Fonte** | **Técnica de elicitação** | **Justificativa** |
|----|----|----|
| **Voluntário** | Análise documental (dados públicos) e personas | Caracteriza o perfil e a disponibilidade do voluntário sem contato direto; as personas representam esse público nas decisões de interface. |
| **ONG / Organização** | Análise de conteúdo de vagas publicadas | As vagas já divulgadas mostram quais informações as organizações usam e o que costuma faltar, base dos campos padronizados (RF07). |
| **Equipe** | *Brainstorming* e análise de concorrentes | Base do diagrama de Ishikawa (Figura 1) e do Quadro 4. |
| **Usuários representativos** | Prototipação e teste de usabilidade | Valida as hipóteses de interface com potenciais voluntários (colegas e pessoas próximas), conforme a métrica M6. |
| **Cliente / P.O.** | Reuniões de validação | Confirmam as prioridades e o escopo de cada sprint. |

Fonte — Elaborado pela equipe Gosling (2026).

Foram analisadas 5 vagas de voluntariado publicadas nas plataformas <https://www.linkedin.com>; <https://voluntariadoemacao.sejus.df.gov.br/>, entre 17/09/2026 e 30/09/2026.

### 4.2 Perfis

A Tabela 4 apresenta os perfis de acesso do sistema e suas permissões.

**Tabela 4 –** Perfis de acesso

| **\#** | **Nome do perfil** | **Características do perfil** | **Permissões de acesso** |
|----|----|----|----|
| 1 | **Visitante** | Usuário não autenticado. | Ver e buscar vagas; cadastrar-se como voluntário ou organização. |
| 2 | **Voluntário** | Pessoa física autenticada. | Permissões do Visitante; manter o próprio perfil; candidatar-se e enviar documentos; acompanhar candidaturas; emitir comprovante; ver o contato do responsável após o aceite. |
| 3 | **ONG / Organização / Responsável por Projetos Sociais** | Organização autenticada que publica vagas. | Manter o perfil da organização; criar, editar e encerrar vagas; triar, aceitar ou recusar candidaturas; ver o contato dos voluntários aceitos. |
| 4 | **Administrador** | Mantém os perfis de acesso da aplicação. | Manter usuários; homologar organizações; moderar vagas irregulares. |

Fonte — Elaborado pela equipe Gosling (2026).

Os perfis 2 e 3 são exclusivos em uma mesma conta, pois têm fluxos e telas distintos.

### 4.3 Cenários

A Tabela 5 agrupa as funcionalidades em cenários e indica a sprint prevista para cada um.

**Tabela 5 –** Cenários funcionais

**Sistema: VolunJá - Cenários funcionais**

| **Numeração do cenário** | **Nome do cenário** | **Sprints** |
|----|----|----|
| CN01 | Cadastro e autenticação de usuários | Sprint 6 |
| CN02 | Gestão do perfil do voluntário | Sprint 7 |
| CN03 | Gestão do perfil da organização | Sprint 7 |
| CN04 | Publicação e gestão de vagas pela ONG | Sprint 8 |
| CN05 | Busca e visualização de vagas | Sprint 9 |
| CN06 | Candidatura do voluntário à vaga com validação de horários | Sprint 9 |
| CN07 | Triagem de candidaturas e conexão entre ONG e voluntário | Sprint 10 |
| CN08 | Comprovação da atividade voluntária | Sprint 10 |
| CN09 | Administração e moderação da plataforma | Sprints 9 a 11 |
| CN10 | Consulta do calendário do voluntário | Sprint 9 |

Fonte — Elaborado pela equipe Gosling (2026).

### 4.4 Tabela de Backlog do produto

Os requisitos **Must** formam o MVP e cobrem o caminho completo da questão-problema: a ONG publica a vaga (RF08), o voluntário a encontra por filtros (RF13), candidata-se com documentos e sem conflito de horário (RF16, RF17 e RF27), consulta seu calendário (RF26), é triado (RF19), recebe o comprovante (RF22) e é conectado ao responsável (RF21). As histórias US01 a US27 preservam os identificadores do backlog usado no planejamento.

**US26:** Eu, como voluntário, quero visualizar em um calendário as vagas em que estou inscrito e os horários de cada dia, para organizar meus compromissos de voluntariado.

**US27:** Eu, como voluntário, quero ser avisado e impedido de me candidatar a uma vaga com horário conflitante, para não assumir compromissos simultâneos.

**RN01 — Agenda ativa:** candidaturas PENDENTES e ACEITAS ocupam os horários de todas as ocorrências da vaga. RECUSADAS e CANCELADAS não ocupam a agenda. Encerrar o recebimento de candidaturas de uma vaga não cancela os compromissos já assumidos.

**RN02 — Sobreposição:** há conflito quando `início_novo < fim_existente e fim_novo > início_existente`. Horários consecutivos, como 09h–10h e 10h–11h, são permitidos. Basta uma ocorrência em conflito para impedir a candidatura inteira. Datas diferentes só conflitam quando os intervalos efetivamente se cruzam, inclusive ao atravessar a meia-noite.

**RN03 — Datas e horários:** toda ocorrência deve ter início anterior ao fim, com exibição no horário de Brasília. No MVP, a ONG cadastra explicitamente cada ocorrência; regras automáticas de recorrência e integração com calendários externos ficam fora do escopo.

**RN04 — Bloqueio e retorno:** a verificação ocorre no servidor antes do registro. Havendo conflito, não são criados candidatura, comprovante ou notificação de sucesso. A interface informa nome da vaga conflitante, data, início e fim, e oferece acesso ao calendário.

**RN05 — Consistência:** no MVP, a edição dos horários de uma vaga é bloqueada enquanto existir candidatura PENDENTE ou ACEITA. O calendário reflete imediatamente o registro, a recusa ou o cancelamento de uma candidatura após a confirmação do servidor.

**Tabela 6 –** Backlog do produto

**Sistema: VolunJá - Backlog do produto**

| **Requisito e história** | **Sprint** | **Nome** | **Prioridade e tipo** | **Descrição** |
| --- | --- | --- | --- | --- |
| CN01-RF01 (US01) | 6 | Cadastro de voluntário | Must, funcional | Criar conta de pessoa física com nome, e-mail, senha, CPF, localização e contato. |
| CN01-RF02 (US02) | 6 | Cadastro de organização | Must, funcional | Criar conta de ONG com razão social, CNPJ, área de atuação, endereço e responsável. |
| CN01-RF03 (US03) | 6 | Cadastro de Projeto Social | Could, funcional | Criar conta de um responsável por um projeto social. Com campos de nome, CPF, e-mail, localização, área de atuação, causa e endereço responsável |
| CN01-RF04 (US04) | 6 | Autenticação de usuários | Must, funcional | Entrar e sair com e-mail e senha, direcionando o usuário conforme seu perfil. |
| CN01-RF05 (US05) | A definir | Recuperação de senha | Should, funcional | Redefinir a senha por link enviado ao e-mail cadastrado. |
| CN02-RF06 (US06) | 7 | Manter perfil do voluntário | Must, funcional | Editar dados pessoais, áreas de interesse e disponibilidade (dias, período e carga horária). |
| CN03-RF07 (US07) | 7 | Manter perfil da organização | Must, funcional | Editar os dados institucionais, a descrição da ONG e os canais de contato. |
| CN04-RF08 (US08) | 8 | Cadastrar vaga de voluntariado | Must, funcional | Publicar vaga com descrição, atividades, causa, modalidade, local, carga horária, período, nº de vagas e uma ou mais ocorrências com data/hora de início e fim. |
| CN04-RF09 (US09) | 8 | Editar e encerrar vaga | Must, funcional | Alterar os dados da vaga e encerrá-la. No MVP, impedir alteração dos horários enquanto houver candidaturas PENDENTES ou ACEITAS. |
| CN04-RF10 (US10) | 8 | Listar vagas da organização | Must, funcional | Painel da ONG com suas vagas, a situação de cada uma e o número de candidaturas. |
| CN04-RF11 (US11) | A definir | Definir documentação exigida | Should, funcional | Indicar os documentos que o voluntário deve enviar ao se candidatar. |
| CN05-RF12 (US12) | A definir | Listar vagas disponíveis | Must, funcional | Listar publicamente as vagas abertas, com suas informações essenciais. |
| CN05-RF13 (US13) | A definir | Buscar vagas por filtros | Must, funcional | Filtrar vagas por área de atuação/causa, modalidade, local, carga horária e período. |
| CN05-RF14 (US14) | 9 | Visualizar detalhes da vaga | Must, funcional | Exibir a página completa da vaga, a organização e todas as datas e horários de início e fim das atividades. |
| CN05-RF15 (US15) | A definir | Recomendar vagas compatíveis | Could, funcional | Sugerir vagas compatíveis com os interesses e a disponibilidade do voluntário. |
| CN06-RF16 (US16) | 9 | Candidatar-se a uma vaga | Must, funcional | Registrar a candidatura somente após validar ausência de conflito de horário com as candidaturas ativas do voluntário (RF27). |
| CN06-RF17 (US17) | A definir | Enviar documentação da candidatura | Must, funcional | Enviar os documentos exigidos pela organização no ato da candidatura. |
| CN06-RF18 (US18) | A definir | Acompanhar candidaturas | Must, funcional | Consultar a situação das próprias candidaturas e cancelá-las. |
| CN07-RF19 (US19) | A definir | Triar candidaturas recebidas | Must, funcional | Ver os candidatos de uma vaga, com perfil e documentos, e aceitar ou recusar cada um. |
| CN07-RF20 (US20) | A definir | Notificar resultado da candidatura | Should, funcional | Avisar o voluntário do aceite ou da recusa de sua candidatura. |
| CN07-RF21 (US21) | A definir | Disponibilizar contato do responsável | Must, funcional | Após o aceite, liberar ao voluntário o contato do responsável pela vaga, e vice-versa. |
| CN08-RF22 (US22) | A definir | Emitir comprovante de candidatura | Must, funcional | Gerar comprovante do registro da candidatura do voluntário na vaga. |
| CN08-RF23 (US23) | A definir | Registrar histórico de voluntariado | Could, funcional | Manter no perfil o histórico de atividades e de horas de voluntariado. |
| CN09-RF24 (US24) | A definir | Homologar cadastro de organizações | Should, funcional | Validar o cadastro de uma ONG antes de suas vagas serem publicadas. |
| CN09-RF25 (US25) | A definir | Moderar vagas e usuários | Could, funcional | Remover vagas irregulares e suspender contas a partir de denúncias, com um botão de denúncia que alerta o painel do administrador do sistema. |
| CN10-RF26 (US26) | 9 | Consultar calendário do voluntário | Must, funcional | Exibir as vagas com candidatura PENDENTE ou ACEITA em calendário e agenda diária, com nome da vaga, ONG, status e horários de início e fim. |
| CN06-RF27 (US27) | 9 | Impedir candidatura com conflito de horário | Must, funcional | Bloquear nova candidatura quando qualquer horário se sobrepuser ao de uma candidatura PENDENTE ou ACEITA; informar a vaga conflitante, data e horários. |
| RNF01 | A definir | Usabilidade | Must, não funcional | Usuário sem treinamento conclui busca e candidatura, conforme a meta da métrica M6. |
| RNF02 | A definir | Responsividade | Must, não funcional | Adaptar-se a telas de celular, *tablet* e *desktop*. |
| RNF03 | A definir | Acessibilidade | Should, não funcional | Seguir boas práticas de acessibilidade web (contraste, textos alternativos, teclado). |
| RNF04 | A definir | Segurança dos dados | Must, não funcional | Senhas protegidas com hash Argon2 e documentos restritos à organização titular da vaga e ao voluntário. |
| RNF05 | A definir | Controle de acesso por perfil | Must, não funcional | Cada perfil da Tabela 4 acessa apenas as funcionalidades permitidas. |
| RNF06 | A definir | Desempenho da busca | Should, não funcional | Apresentar o resultado da busca com filtros em tempo adequado à interação. |
| RNF07 | A definir | Manutenibilidade | Should, não funcional | Seguir os padrões de código definidos no Documento de Arquitetura. |

Fonte — Elaborado pela equipe Gosling (2026).

As sprints da Tabela 6 são as do plano original. O quadro a seguir registra o que chegou ao incremento, inclusive o trabalho concluído em outra janela.

### 4.5 Situação dos requisitos em 02/12

**Quadro 10 –** Estado do backlog no incremento integrado

| **Requisitos** | **Situação** | **Entrega observada** |
| --- | --- | --- |
| RF01–RF04, RF06–RF07 | Integrados | Cadastro, login e perfis. Projeto social por CPF na #114 e perfil institucional público na #111. |
| RF05 | Backlog | Redefinição por link de e-mail. A #121 oferece a troca de senha para voluntário autenticado. |
| RF08–RF11 | Integrados | Publicação com encontros, rascunhos, edição, encerramento, painel institucional e termos exigidos. Correção de RF09/RF10 em MySQL na #110. |
| RF12–RF15 | Integrados | Catálogo público, detalhes com horários, filtros e recomendações com interesses e disponibilidade. Favoritos persistidos por conta na #100. |
| RF16–RF18, RF26–RF27 | Integrados | Registro e acompanhamento da candidatura, envio de documentos, cancelamento, calendário e conflito transacional. A #98 integrou a candidatura e a agenda. A #112 verificou atomicidade e concorrência. |
| RF19–RF23 | Integrados | Triagem, aviso de resultado no aplicativo, contato após aceite, comprovante em PDF e histórico de horas validadas. A #113 avisa a organização de novas inscrições. A #122 completou o acesso aos documentos e aos contatos na triagem. |
| RF24 | Parcial | Publicação condicionada à aprovação. Cadastros recebem aprovação automática. O fluxo administrativo completo permanece no backlog. |
| RF25 | Integrado no recorte atual | Denúncias de vagas por pessoas autenticadas e de voluntários por suas instituições titulares de vaga, com decisão administrativa e recurso. |
| RNF01 | Primeira observação | 1 de 1 voluntário concluiu busca e candidatura em 67,15 s, com perfil já cadastrado. A avaliação da taxa no público-alvo segue em aberto. |
| RNF02–RNF05 | Verificados no recorte testado | Viewports de 360, 768 e 1280 px, verificações axe-core e por teclado, acesso por perfil e isolamento de dados. |
| RNF06 | Pendente de medição | Medição de latência da API com o volume e a carga definidos no DA. |
| RNF07 | Verificado no CI | Lint e build aprovados, com 94,98% de cobertura de linhas da API no CI de 02/12. |

Fonte: Developer em 02/12, matriz CT01–CT14 e resultados de CI. [Plano de testes](testes.md) · [Galeria das PRs](testes/evidencias-prs.md) · [Débitos](debitos-tecnicos.md)

## 5 MÉTRICAS E MEDIÇÕES

### 5.1 GQM de medições

As medições seguem a abordagem **GQM** (*Goal Question Metric*): cada objetivo do Quadro 11 gera questões, respondidas pelas métricas do Quadro 12.

**Quadro 11 –** Objetivos de medição

|  | **Objetivo 1: acompanhamento do projeto** | **Objetivo 2: qualidade do produto** |
|----|----|----|
| **Analisar** | O andamento das sprints | O produto em construção |
| **Com o propósito de** | Monitorar e controlar | Avaliar |
| **Com respeito a** | Capacidade de entrega e aderência ao planejamento | Testes, defeitos e usabilidade |
| **Do ponto de vista de** | Equipe e Dono do Produto | Analista de Qualidade e usuários finais |
| **No contexto de** | Disciplina MDS, semestre 2026.2, grupo Gosling | Incrementos entregues a cada sprint |

Fonte — Elaborado pela equipe Gosling (2026).

**Quadro 12 –** Questões, métricas e formas de análise

| **Questão** | **Métrica** | **Cálculo e unidade** | **Valor esperado** | **Forma de análise** |
|----|----|----|----|----|
| A equipe entrega o que se comprometeu a entregar? (obj. 1) | M1 - Aderência ao planejado | (Itens concluídos ÷ itens comprometidos) × 100, em % | Maior ou igual a 70% | Abaixo da meta, aciona o replanejamento (seção 2.6). |
| A equipe mantém um ritmo estável? (obj. 1) | M2 - Velocidade | Pontos concluídos por sprint | Variação máxima de 20% a partir da Sprint 7 | Base para dimensionar a sprint seguinte. |
| A participação está equilibrada? (obj. 1) | M3 - Contribuições por integrante | *Commits* e *pull requests* revisados, em contagem | Ninguém abaixo da metade da média | Subsidia a Tabela 1 e o risco R1. |
| O código está coberto por testes? (obj. 2) | M4 - Cobertura de testes | (Linhas cobertas ÷ linhas totais) × 100, em % | Maior ou igual a 80% | Verificada a cada *pull request*. |
| O produto é entregue com defeitos? (obj. 2) | M5 - Densidade de defeitos | Defeitos encontrados ÷ pontos entregues | Decrescente ao longo do projeto | Alta densidade prioriza a correção na sprint seguinte. |
| Os usuários concluem as tarefas principais? (obj. 2) | M6 - Taxa de sucesso em tarefa | (Participantes que concluíram ÷ total) × 100, em % | Maior ou igual a 80% em busca e candidatura | Abaixo da meta, gera ajustes de UX no backlog. |

Fonte — Elaborado pela equipe Gosling (2026).

O Scrum Master acompanha M1 a M3, e a equipe de qualidade acompanha M4 a M6. No CI de 02/12, a M4 ficou em **94,98%**. A primeira observação de M6 registrou **1 de 1 participante** concluindo a tarefa em **67,15 s**. As séries históricas de M1, M2 e M5 dependem dos registros de compromisso e pontos, e a avaliação da meta M6 depende de mais participantes. [Sprints e métricas](sprints.md#metricas-e-interpretacao-dos-resultados) · [Usabilidade](testes/usabilidade.md)

## 6 TESTES DE SOFTWARE

### 6.1 Estratégia de testes

- **Níveis:** unitário (funções e componentes, escrito junto com o código), integração (comunicação entre interface, serviços e banco) e sistema (fluxos completos dos cenários da Tabela 5).

- **Tipos:** funcionais, para os requisitos da Tabela 6, e não funcionais, com destaque para usabilidade (métrica M6), responsividade e controle de acesso por perfil.

- **Ambientes.** Testes locais com pytest e Vitest. O GitHub Actions executa a integração no MySQL 8.4, a suíte de frontend e os cenários Playwright contra Nginx, API e banco em Docker Compose.
- **Ferramentas.** Ruff e Oxlint verificam o código. pytest-cov mede a cobertura do backend. React Testing Library apoia os testes de componentes, e axe-core verifica aspectos de acessibilidade nos cenários de navegador.

**Análise dos resultados.** Divergências entre o resultado esperado e o observado exigem registro, correção e reexecução. Os defeitos confirmados alimentam M5.

### 6.2 Roteiro de teste

A Tabela 7 registra o critério do roteiro e a evidência disponível em 02/12. A [matriz de testes](testes.md#rastreabilidade-do-roteiro-ct01-a-ct14) detalha cada execução. As suítes do CI aprovadas no merge da #122 totalizaram **801 testes de backend, 330 de frontend e 21 de sistema**. [CI da developer][ci-atual]

**Tabela 7 –** Roteiro de testes e resultados

| **Caso** | **Critério de aceite** | **Resultado obtido e nível** |
| --- | --- | --- |
| CT01 · Cadastro de voluntário | Nova conta autenticada, com perfil de voluntário. | Sistema. Cadastro em três etapas, perfil persistido e isolamento entre duas contas. |
| CT02 · Publicação | Vaga da instituição com dados padronizados visível no catálogo. | Sistema. Vaga publicada com encontros e carga decimal, com validações de campos. |
| CT03 · Busca | Resultado compatível com os filtros selecionados. | Sistema e integração. Combinação de causas, distância e restauração dos filtros no navegador. Filtros adicionais na suíte da API. |
| CT04 · Candidatura | Registrar a inscrição, anexar os documentos exigidos e emitir o comprovante. | Integração. Registro e download privado aprovados. Os E2E de triagem e avisos usam candidaturas reais. |
| CT05 · Triagem e conexão | Aceitar a inscrição e liberar os contatos reservados após o aceite. | Integração e conferência manual na #122. Aceite também verificado no E2E de indicadores. |
| CT06 · Acesso por perfil | Acesso restrito aos perfis e titulares previstos. | Integração e sistema. Sessões, permissões, documentos e dados privados. |
| CT07 · Usabilidade | Concluir busca e candidatura sem instruções. Meta de 80% para M6. | Sistema, manual. **1/1** concluiu em **67,15 s**. Primeira observação com perfil já cadastrado. [Relatório](testes/usabilidade.md) |
| CT08 · Calendário | Mostrar os encontros das candidaturas pendentes/aceitas e o estado vazio. | Integração e conferência manual. A interface abre a data do encontro. |
| CT09 · Conflito | Bloquear sobreposição em qualquer encontro das candidaturas ativas e informar vaga e horário. | Integração e componente. HTTP 409 com o intervalo, sem nova inscrição ou anexos. |
| CT10 · Intervalos | Aceitar horários consecutivos e dias sem sobreposição. Detectar sobreposições à meia-noite. | Integração. Limites de intervalo e disputa em horários consecutivos testados. |
| CT11 · Liberação de horário | Recusa ou cancelamento libera o horário. Aceite mantém o compromisso. | Integração. Atualização do calendário e efeitos sobre capacidade testados. |
| CT12 · Simultaneidade | Em inscrições concorrentes para vagas sobrepostas, confirmar uma candidatura. | Integração com MySQL. Disputas testadas com conexões independentes e validação de atomicidade. |
| CT13 · Isolamento da agenda | Exibir a agenda somente ao voluntário titular. | Integração. Acesso do titular, outras contas e perfis, sessão ausente e dados retornados. |
| CT14 · Ocorrências e edição | Rejeitar intervalos inválidos e preservar horários com candidaturas ativas. | Sistema e integração. Publicação, bloqueio de horários e disputa entre candidatura e edição/encerramento no MySQL. |

Fonte: [Resultados históricos e matriz CT01–CT14](testes.md) · [Testes de sistema](testes/sistema.md) · [Relato da #122][pr122]

## REFERÊNCIAS

ASSOCIAÇÃO BRASILEIRA DE NORMAS TÉCNICAS. **NBR 6023**: informação e documentação: referências: elaboração. Rio de Janeiro: ABNT, 2018.

BASILI, Victor R.; CALDIERA, Gianluigi; ROMBACH, H. Dieter. The Goal Question Metric approach. *In*: MARCINIAK, John J. (ed.). **Encyclopedia of Software Engineering**. New York: John Wiley & Sons, 1994.

BECK, Kent. **Extreme Programming Explained**: embrace change. 2. ed. Boston: Addison-Wesley, 2004.

IBGE. **Cerca de 6,5 milhões de pessoas fazem trabalho voluntário no país**. Agência de Notícias, 26 mar. 2018. Disponível em: <https://agenciadenoticias.ibge.gov.br/agencia-noticias/2012-agencia-de-noticias/noticias/20618-cerca-de-6-5-milhoes-de-pessoas-fazem-trabalho-voluntario-no-pais>. Acesso em: 30 set. 2026.

ISHIKAWA, Kaoru. **Guide to Quality Control**. Tokyo: Asian Productivity Organization, 1976.

NIELSEN, Jakob. **Usability Engineering**. San Francisco: Morgan Kaufmann, 1993.

**PESQUISA Voluntariado no Brasil 2021**. Coordenação: Silvia Louzã Naccache. Realização: IDIS e Datafolha, 2022. Disponível em: <https://knowledge.unv.org/sites/default/files/2023-07/Pesquisa-Voluntariado-no-Brasil-2021--Pesquisa-completa_Portuguese.pdf>. Acesso em: 30 set. 2026.

**PESQUISA Voluntariado no Brasil 2026**. Coordenação: Silvia Naccache. Execução: Instituto Datafolha, 2026. Disponível em: <https://pesquisavoluntariado.org.br/wp-content/uploads/2026/09/Pesquisa_Voluntariado_no_Brasil_2026_atualizado-SN_28.08-1.pdf>. Acesso em: 30 set. 2026.

PRESSMAN, Roger S.; MAXIM, Bruce R. **Engenharia de software**: uma abordagem profissional. 8. ed. Porto Alegre: AMGH, 2016.

SCHWABER, Ken; SUTHERLAND, Jeff. **O Guia do Scrum**: o guia definitivo para o Scrum: as regras do jogo. 2020.

SOMMERVILLE, Ian. **Engenharia de software**. 10. ed. São Paulo: Pearson, 2018.

[snapshot-atual]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/commit/0e6deea19e9b5b270fc05b87ebebbd56a5561e49
[ci-atual]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/actions/runs/46804186921
[pr122]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/122
