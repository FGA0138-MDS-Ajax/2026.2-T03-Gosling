# Execução e evidências de testes

Relatório atualizado em **02/12/2026** com a `developer` no commit [`0e6deea`][snapshot-atual]. A [execução de integração][ci-atual] aprovou **801 testes de backend no MySQL 8.4**, **330 de frontend** e **21 de sistema**. A cobertura de linhas do backend foi de **94,98%** (4.690 de 4.938 linhas), conforme o XML publicado pelo CI.

O [roteiro CT01–CT14](#rastreabilidade-do-roteiro-ct01-a-ct14) liga o resultado conhecido de cada caso à evidência de API, navegador ou observação manual. O CT07 teve uma primeira sessão acompanhada, com uma candidatura concluída em **67,15 s**. [Relatório de usabilidade](testes/usabilidade.md)

## Relatórios e prints por entrega

| Relatório | Roteiro e evidências disponíveis |
| --- | --- |
| [Autenticação e acesso](testes/autenticacao.md) | Login/JWT, segurança, três perfis e prints das PRs #57/#59. |
| [Cadastros e perfis](testes/cadastros-perfis.md) | Backend, cadastro da ONG, consulta/salvamento/recarga do perfil e integração do voluntário; PRs #65/#67/#69/#72. |
| [Publicação e gestão de vagas](testes/vagas.md) | Publicação, painel, edição, encerramento e proteção de horários, com as evidências da integração com MySQL. |
| [Regressões da revisão](testes/regressoes.md) | Defeitos de sessão/mídia, reparos, resultados finais e prints históricos da #88. |
| [Testes de sistema](testes/sistema.md) | Os 21 cenários da developer e o histórico dos 8 cenários da execução de 20/11. |
| [Evidências visuais das PRs](testes/evidencias-prs.md) | 116 capturas com legenda e fonte, incluindo anexos de reviews e da conversa das PRs. |
| [Usabilidade com participante](testes/usabilidade.md) | Protocolo, tempo observado, captura do cronômetro e interpretação da M6. |

As imagens foram incorporadas ao repositório e podem ser ampliadas por clique. Cada legenda informa a origem. As contagens do print, da descrição da PR e do CI são diferenciadas quando representam execuções distintas.

[![Relatório Playwright do CI com oito testes de sistema aprovados](assets/testes/sistema-fe69315/relatorio-playwright.png){ loading=lazy width="1280" height="1000" }](testes/sistema.md)

*Relatório de testes de sistema do commit fe69315. Fonte: [GitHub Actions](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/actions/runs/44835433519). [Abrir roteiro e capturas](testes/sistema.md).*

## Escopo e ambientes

| Camada / nível | Ferramentas e ambiente | O que é verificado | Responsabilidade e momento |
| --- | --- | --- | --- |
| Backend, unidade/contrato | pytest; testes de serviços, schemas e rotas, com dublês quando necessário | Validações, autenticação, respostas e erros isolados | Autor da funcionalidade durante a implementação; outro integrante revisa a PR. |
| Backend, integração | pytest, SQLAlchemy e banco de teste; SQLite local ou MySQL 8.4 migrado | Persistência, transações, autenticação, perfis e isolamento nos testes que realmente utilizam o banco | Autor e qualidade antes do merge; o job `backend` executa no MySQL. A suíte inclui listagem, edição e concorrência de RF09/RF10. |
| Frontend, componente/integração | Vitest e React Testing Library, em jsdom | Formulários, navegação, sessão, carregamento, erros e integração com serviços simulados | Autor antes da PR; job `frontend` no CI. API simulada neste nível não comprova persistência. |
| Sistema | Playwright/Chromium contra o sistema em Docker Compose: React, Nginx, FastAPI e MySQL | Login, cadastro/perfis, busca, vagas, sessões, favoritos, notificações, moderação, triagem, indicadores e troca de senha | Autor e qualidade por incremento; job `fluxo-autenticacao` após backend/frontend. Algumas requisições de login usam a API direta para isolar cenários; o limite real do proxy tem teste próprio. |
| Acessibilidade e responsividade | axe-core, teclado e viewports de 360, 768 e 1280 px | Violações automatizáveis e comportamento dos fluxos inspecionados | Durante os testes de sistema; não comprova conformidade integral de todas as páginas. |
| Usabilidade com participantes | Roteiro de tarefas e registro da métrica M6 | Se pessoas concluem busca/candidatura sem treinamento, com sucesso ≥ 80% | Equipe de UX/qualidade. Primeira observação registrada com um participante. |

O [workflow versionado][workflow] mantém os três jobs. Os artefatos previstos são `cobertura-backend` (`coverage.xml`) e `evidencias-autenticacao` (`test-results` e `playwright-report`). O nome do último job é histórico: a suíte percorre catálogo, candidatura, vagas e os demais fluxos descritos em [Sistema](testes/sistema.md#execucao-da-developer).

## Resultados históricos nas PRs

Os números abaixo são os resultados **relatados nas respectivas PRs**, com os escopos e datas de cada entrega. Não devem ser somados nem apresentados como execuções realizadas no encerramento das sprints anteriores. O relatório atual recupera essas evidências; não cria relatórios contemporâneos que não existiam.

| PR e momento de integração | Resultado informado / evidência | Relação com as sprints |
| --- | --- | --- |
| [#57][pr57] · 02/11 | 62 testes de backend, cobertura de 99,63%; 31 de frontend; 4 de sistema com Docker/navegador; prints na PR. Os 5 testes de hash são subconjunto da validação descrita. | Sprint 7, entrega de autenticação originalmente prevista na 6. |
| [#59][pr59] · 02/11 | 33 testes de frontend, lint/build e prints; inclui acesso ao cadastro, teclado, restauração e logout da ONG. | Sprint 7. |
| [#61][pr61] · 03/11 | 39 testes de frontend no total, incluindo 6 do login de projeto social. | Sprint 7. |
| [#65][pr65] · 09/11 | 113 testes de backend; cobertura aproximada de 90,8%; migração e MySQL relatados como verificados. | Sprint 8; cadastro e perfil institucional. |
| [#69][pr69] · 09/11 | Testes de frontend, lint/build, consulta/edição com API real e persistência após recarga, com imagens na PR. | Sprint 8. |
| [#72][pr72] · 11/11 | 218 testes de backend, 87,84% de cobertura; 99 de frontend; integração de cadastro/perfil. Merge desta PR em `test/fluxos-isolamento`. | Sprint 9; consolidação posterior na `developer` pela #68. |
| [#68][pr68] · 13/11 | 283 testes de backend, 88,90% de cobertura; 140 de frontend; 7 de navegador contra Docker/MySQL. A [execução do commit final][ci68] concluiu com sucesso. | Sprint 9; publicação e integração de cadastro/perfil. |
| [#88][pr88] · aberta em 16/11, encerrada sem merge na consulta de 20/11 | A descrição original registrava 341 testes de backend, 89,73% de cobertura, 169 de frontend e 8 Playwright. A contagem mudou após integração da `developer` e os reparos de revisão. | Sprint 9/10; evidência do commit da branch, sem comprovação de integração na `developer`. Resultado abaixo. |

| [#98][pr98] · 25/11 | 478 testes de backend e 226 de frontend relatados em execução local, mais CI aprovado em MySQL. Reúne candidatura, comprovante, agenda e conflito. | Sprint 11. |
| [#110][pr110] · 27/11 | Edição e encerramento com teste manual no Compose e disputas reais com MySQL. | Sprint 11. |
| [#112][pr112] · 29/11 | 639 testes no MySQL (93,65%), 269 de frontend e 13 de sistema no CI da PR. | Sprint 11, atomicidade e conflito. |
| [#114][pr114] a [#120][pr120] · 01/12 | Integração da busca, projeto social, moderação, indicadores e QA. No CI da #119, 783 testes no MySQL (94,80%), 311 de frontend e 20 de sistema. | Sprint 11. |
| [#121][pr121] · 01/12 | Oito testes focados de troca de senha da API e um de navegador na rodada anexada. | Sprint 11. |
| [#122][pr122] · 02/12 | Correções de candidatura, agenda, triagem e moderação de voluntários. No CI do merge, 801/330/21 testes aprovados (API/frontend/sistema). | Após a janela da Sprint 11. |

Os relatórios em PDF de [JWT](TESTS_REFERENTES_A_JWT.pdf), [cadastro de voluntários](TESTES_REFERENTES_A_VOLUNTARIOS.pdf) e [perfil — issue #20](Documentação%20de%20Testes%20-%20Issue%20%2320%20(Volunjá%20API).pdf) também existem. Parte deles descreve módulos legados ou contratos anteriores; são evidência histórica e precisam ser lidos junto ao código da aplicação ativa, sem assumir que validam os endpoints atuais.

Na #68, os prints exibem 246 testes de backend/88,75% de cobertura e 129 de frontend, enquanto a descrição final relata 283/140 e o CI final registra 307/140. A [conferência por execução](testes/vagas.md#execucoes-e-versoes-das-evidencias) apresenta cada fonte separadamente.

## Validação das correções da PR 88

Execução de **20/11/2026**, sobre o [commit `fe69315`][correcao88], após incorporar a `developer` no commit `4bc26f2`. Os ambientes foram separados: SQLite efêmero, banco `volunja_test` no MySQL 8.4 e sistema Docker para o navegador. Foram usados dados fictícios.

| Verificação | Resultado observado |
| --- | --- |
| Backend com SQLite | **391 aprovados**, cobertura de **90,50%** de `app`. |
| Backend com MySQL 8.4, após Alembic | **391 aprovados**, cobertura de **90,50%** de `app`. |
| Frontend com Vitest | **171 aprovados**, em 16 arquivos. |
| Playwright contra Docker/MySQL/Nginx | **8 aprovados**. |
| Ruff, lint do frontend e build de produção | Aprovados. Formatação dos arquivos de mídia novos/alterados conferida. |

O [GitHub Actions do commit `fe69315`][ci88] também concluiu com **sucesso nos três jobs**: `backend`, `frontend` e `fluxo-autenticacao`, incluindo migrações no MySQL e publicação dos artefatos de cobertura/navegação.

A sessão temporária de uma segunda conta passou a preservar a sessão lembrada da primeira. O [teste de armazenamento][teste-sessao] cobre persistência, expiração atualizada, logout e restauração em nova aba; o [cenário Playwright][e2e-integracao] inclui login sem persistência em outra aba, recarga e logout sem apagar a conta lembrada.

Os [testes de limpeza de mídia][teste-limpeza] verificam upload abandonado, upload recente, preservação de fotos em todos os estados da vaga, avatar e modelo vinculado, rollback da publicação, rejeição de imagem já removida, indisponibilidade do banco e retomada periódica após falha. A coleta verifica os vínculos a cada hora e remove somente uploads sem vínculo com mais de 24 horas. A coordenação atual considera o único worker da API.

Em 20/11, a suíte de aprovação ainda simulava as consultas de RF09/RF10. A validação adicional com MySQL, fora daquela suíte, confirmou o problema:

| Requisição no sistema isolado com MySQL migrado | Esperado | Observado em 20/11 |
| --- | --- | --- |
| `POST /api/v1/vagas`, ONG fictícia autenticada | 201 | 201 |
| `GET /api/v1/organizacoes/me/vagas` | 200 com lista | **500**; consulta depende de estruturas ausentes do esquema. |
| `PUT /api/v1/vagas/{id}`, com `estado_vaga=ENCERRADA` | Atualização válida conforme contrato acordado | **500**; coluna `estado_vaga` inexistente. |
| `PUT /api/v1/vagas/{id}`, alterando `data_inicio` | Validar encontros/candidaturas | **500**; tabela `candidaturas` inexistente. |

Os logs registraram os erros MySQL 1054 (`Unknown column 'estado_vaga'`) e 1146 (`Table 'volunja.candidaturas' doesn't exist`). O problema ficou registrado como **DT01/DT02**. A edição, o encerramento e a listagem foram corrigidos e validados depois na #110 e nas integrações de vagas da Sprint 11. [Evidência da correção](testes/vagas.md#retorno-com-mysql-na-developer)

## Rastreabilidade do roteiro CT01 a CT14

O nível da execução aparece junto ao resultado e à fonte. Os totais das suítes não indicam o número de ciclos de cada CT.

| CT | Resultado e nível | Evidência |
| --- | --- | --- |
| CT01 · Cadastro de voluntário | **Sistema.** Cadastro em três etapas cria sessão. O perfil persistiu após recarregar e permaneceu isolado entre contas. | [Sistema](testes/sistema.md#execucao-da-developer) e [prints da #119](testes/evidencias-prs.md#pr-119). |
| CT02 · Publicação | **Sistema.** Vaga persistida e visível no catálogo. Validações por campo, carga decimal e múltiplos encontros. | [Sistema](testes/sistema.md#execucao-da-developer) e [publicação](testes/vagas.md). |
| CT03 · Busca com filtros | **Sistema e integração.** Navegação consulta a API real, combina causas e distância e restaura os filtros. A API cobre filtros de modalidade, local, período, carga e agenda. | [#116][pr116] e [suíte da busca][teste-busca]. |
| CT04 · Candidatura com documentos | **Integração e sistema.** API valida PDF/imagem, registra a candidatura e entrega comprovante privado. O fluxo de sistema cobre candidatura na triagem e nas notificações. A #122 descreve a conferência manual do download para triagem. | [#98][pr98], [#112][pr112], [#122][pr122] e [teste de criação][teste-criacao]. |
| CT05 · Triagem e conexão | **Integração, sistema e conferência manual.** Aceite altera capacidade. Contatos reservados são liberados aos dois lados depois do aceite e os documentos ficam restritos às partes. | [#118][pr118], [#122][pr122] e [testes de triagem][teste-triagem]. |
| CT06 · Controle de acesso | **Integração e sistema.** Login e permissões por perfil, isolamento de dados privados, acesso restrito a anexos e decisões de moderação. | [Sistema](testes/sistema.md#execucao-da-developer) e [#122][pr122]. |
| CT07 · Usabilidade | **Sistema, observação manual.** O participante encontrou uma vaga e concluiu a candidatura sem instruções, em 67,15 s. Uma conclusão em uma tentativa. | [Relatório com cronômetro](testes/usabilidade.md). |
| CT08 · Calendário | **Integração e conferência manual.** A agenda lista ocorrências de candidaturas pendentes/aceitas, preserva compromissos de vagas encerradas e representa dias sem atividades. A interface direciona ao dia do encontro. | [#98][pr98], [#122][pr122] e [testes da agenda][teste-agenda]. |
| CT09 · Conflito | **Integração e componente.** Sobreposição em qualquer encontro ativo retorna conflito com vaga e intervalo e preserva a agenda, sem nova candidatura, documento ou comprovante. A interface apresenta o conflito. | [#98][pr98] e [#112][pr112]. |
| CT10 · Intervalos permitidos | **Integração.** Candidaturas em horários consecutivos foram aceitas. A suíte cobre sobreposição atravessando meia-noite e datas distintas. | [#112][pr112] e [testes de conflitos][teste-conflitos]. |
| CT11 · Liberação de horário | **Integração.** Recusa e cancelamento liberam o horário. O aceite mantém a ocupação da agenda. | [#118][pr118] e [testes da gestão][teste-gestao]. |
| CT12 · Candidaturas simultâneas | **Integração MySQL 8.4.** Disputas sobrepostas e duplicadas aceitam um registro. Horários consecutivos válidos podem coexistir. Falha controlada reverte banco e novos arquivos. | [#112][pr112] e [captura da rodada concorrente](testes/evidencias-prs.md#pr-112). |
| CT13 · Proteção da agenda | **Integração.** A consulta retorna apenas compromissos do voluntário autenticado. Testes cobrem outro perfil e ausência de sessão. | [#109][pr109] e [testes da agenda][teste-agenda]. |
| CT14 · Ocorrências e edição | **Sistema, integração e conferência manual.** Encontros inválidos são rejeitados. Atividades com candidaturas ativas têm horários bloqueados. MySQL cobre a disputa entre editar, encerrar e candidatar. | [#110][pr110], [#112][pr112] e [#122][pr122]. |

A responsividade e a acessibilidade automatizada foram exercitadas nos estados de login, erro e carregamento e nos fluxos descritos em [Sistema](testes/sistema.md#execucao-da-developer). A observação do CT07 é a primeira coleta de M6. O RNF06 segue sem uma execução cronometrada da API com a massa e a carga previstas no DA.

## Como executar e registrar

No backend, após instalar `requirements-dev.txt`, os comandos usados são:

```powershell
python -m ruff check app tests migrations
python -m pytest
```

Sem `TEST_DATABASE_URL`, os testes usam SQLite efêmero. Para a integração MySQL, usar **um banco exclusivo de testes**: definir `DATABASE_URL` e `TEST_DATABASE_URL` apontando para ele, aplicar `python -m alembic upgrade head` e executar pytest. O job `backend` configura esse ambiente automaticamente. Esses comandos não devem apontar para uma base de uso real.

No frontend:

```powershell
npm ci
npm run lint
npm test
npm run build
```

Para sistema, iniciar o Compose e criar as contas fictícias conforme o [README][readme], instalar o Chromium do Playwright e executar:

```powershell
$env:DEMO_PASSWORD = '<senha das contas fictícias do seu ambiente>'
$env:E2E_BASE_URL = 'http://127.0.0.1:8080'
npm run test:e2e
```

Na validação de 20/11 foi usado um projeto Compose isolado, porta web 8082 e MySQL de testes separado; isso não altera a porta padrão do projeto.

Em cada execução futura, registrar sprint, commit, ambiente, comando, esperado/obtido, número de aprovados/falhos, CTs relacionados e link do CI/artefato. Se houver falha, abrir ou relacionar o defeito, registrar o reparo e a reexecução. Um check aprovado só sustenta os testes que efetivamente foram coletados e executados.

[workflow]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/0e6deea/.github/workflows/backend.yml
[readme]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/0e6deea/README.md
[pr57]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/57
[pr59]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/59
[pr61]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/61
[pr65]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/65
[pr68]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/68
[pr69]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/69
[pr72]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/72
[pr88]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/88
[ci68]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/actions/runs/43507230528
[correcao88]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/commit/fe69315
[teste-sessao]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/fe69315/src/frontend/src/services/sessionStore.test.js
[teste-limpeza]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/fe69315/src/backend/tests/vagas/test_limpeza_midia.py
[e2e-integracao]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/fe69315/src/frontend/e2e/integracao.spec.js
[ci88]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/actions/runs/44835433519

[snapshot-atual]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/commit/0e6deea19e9b5b270fc05b87ebebbd56a5561e49
[ci-atual]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/actions/runs/46804186921
[pr98]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/98
[pr109]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/109
[pr110]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/110
[pr112]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/112
[pr114]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/114
[pr116]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/116
[pr118]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/118
[pr120]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/120
[pr121]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/121
[pr122]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/122
[teste-busca]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/0e6deea/src/backend/tests/vagas/test_busca_avancada.py
[teste-criacao]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/0e6deea/src/backend/tests/candidaturas/test_criar_candidatura.py
[teste-triagem]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/0e6deea/src/backend/tests/candidaturas/test_triagem_documentos.py
[teste-agenda]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/0e6deea/src/backend/tests/candidaturas/test_calendario_qa.py
[teste-conflitos]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/0e6deea/src/backend/tests/candidaturas/test_atomicidade_conflitos.py
[teste-gestao]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/0e6deea/src/backend/tests/indicadores/test_gestao_participacoes.py
