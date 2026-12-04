# Acompanhamento das sprints

Em **02/12/2026**, a equipe confirmou **100% de conclusão nas 11 sprints**. O percentual registra a conclusão das entregas previstas até o fechamento consolidado, incluindo integrações que ocorreram após a janela planejada de cada sprint. As datas abaixo usam o horário de Brasília. A Sprint 11 encerrou sua janela em **01/12**. [Tabela 3 do Documento de Visão](visão.md#23-planejamento-das-fases-eou-iteracoes-do-projeto)

## Planejado e realizado

| Sprint e período | Planejado | Evidência da entrega e data de integração | % conclusão |
| --- | --- | --- | ---: |
| 1 · 16–22/09 | Definir o produto e iniciar a visão. | Documento iniciado em [16/09][inicializacao], com a [visão inicial][visao-inicial] e o [Ishikawa](visão.md#112-problema-encontrado). | **100%** |
| 2 · 23–29/09 | Concluir visão e backlog. | [Revisão de 29/09][revisao-visao], seguida de ajustes para a entrega de 30/09. [Backlog do produto](visão.md#44-tabela-de-backlog-do-produto) | **100%** |
| 3 · 30/09–06/10 | Elaborar o Documento de Arquitetura. | [DA versionado em 07/10][arquitetura-inicial], após a janela planejada. | **100%** |
| 4 · 07–13/10 | Elaborar protótipo e apresentar a visão. | Site [publicado em 13/10][pages-inicial], [slides da visão][slides-visao] e [redesign baseado no protótipo][pr97]. | **100%** |
| 5 · 14–20/10 | Apresentar a arquitetura e preparar o ambiente. | [Documentos de 19/10][atualizacao-documentos], [slides de arquitetura](Slides%20Documento%20de%20Arquitetura.pdf) e [ambiente Docker][compose-inicial]. | **100%** |
| 6 · 21–27/10 | Iniciar cadastro e autenticação (CN01). | A [ata de 26/10](atas-reuniao/ata-reuniao-2.md) registra a distribuição do trabalho. A autenticação entrou na [#57][pr57] em 02/11. [Relatório de testes](testes/autenticacao.md) | **100%** |
| 7 · 28/10–03/11 | Entregar perfis do voluntário e da organização. | Autenticação e entradas institucionais nas [#57][pr57], [#59][pr59] e [#61][pr61]. Os perfis chegaram depois, pela [#69][pr69] em 09/11 e pela [#68][pr68] em 13/11. [Testes de perfis](testes/cadastros-perfis.md) | **100%** |
| 8 · 04–10/11 | Publicação e gestão de vagas (CN04), ponto de controle. | [Material do ponto de controle de 09/11][ponto-controle]. Publicação na [#68][pr68] em 13/11, painel na [#85][pr85] em 24/11 e correção da edição/encerramento na [#110][pr110] em 27/11. [Testes de vagas](testes/vagas.md) | **100%** |
| 9 · 11–17/11 | Busca, candidatura, calendário, conflito e inspeção. | [Inspeção de 16/11](inspecao.md). Candidatura e agenda entraram na [#98][pr98] em 25/11 e a busca avançada na [#120][pr120] em 01/12, na Sprint 11. [Matriz de testes](testes.md#rastreabilidade-do-roteiro-ct01-a-ct14) | **100%** |
| 10 · 18–24/11 | Triagem, conexão, comprovante e correções da inspeção. | Reparos de sessão e mídia na [#97][pr97] em 24/11. Comprovante entregue na [#98][pr98] em 25/11. Triagem e liberação de contatos nas [#120][pr120] e [#122][pr122], em 01/12 e 02/12. [Regressões](testes/regressoes.md) | **100%** |
| 11 · 25/11–01/12 | Ajustes de UX e entrega final. | Candidatura, agenda, gestão de vagas, projeto social, busca, indicadores, moderação, QA e troca de senha. Os commits de UX e QA chegaram pelas [#120][pr120] e [#121][pr121] em 01/12. [Teste de usabilidade](testes/usabilidade.md) · [CI do incremento final][ci-atual] | **100%** |

Em **02/12**, após a janela da Sprint 11, a [#122][pr122] completou a triagem com perfil e anexos, a liberação dos contatos nos dois sentidos após o aceite e a moderação de contas de voluntários. O [CI do merge][ci-atual] aprovou a versão documentada.

A `main` permanece no commit inicial [`65f451c`][main]. O incremento está na `developer` e o workflow do GitHub Pages publica a partir de `docs`. Os links da tabela registram as evidências disponíveis de cada entrega. As apresentações fazem parte do fechamento informado pela equipe, com os materiais versionados nos links acima.

## Entregas e validação

| Janela | Resultado |
| --- | --- |
| Sprint 7 | Login, sessão, autorização por perfil, contêineres e primeiro CI. [Autenticação](testes/autenticacao.md) |
| Sprint 8 | Cadastro e edição de ONG com persistência. As telas de Rafael para cadastro/perfil do voluntário foram incorporadas mais tarde no fluxo integrado. [Cadastro e perfis](testes/cadastros-perfis.md) · [Atribuição na #72][integracao-atribuicao] |
| Sprint 9 | Cadastro/perfil do voluntário e publicação com validações e múltiplos encontros. A gestão de vagas tinha defeitos de integração, registrados no acompanhamento da inspeção. [Vagas](testes/vagas.md) · [Inspeção](inspecao.md) |
| Sprint 10 | Revisão de sessão e uploads, redesign e detalhes testados, suíte histórica com oito cenários de navegador. A #88 foi encerrada e a #97 levou os reparos à developer. [Regressões](testes/regressoes.md) |
| Sprint 11 | O MySQL validou a disputa entre candidatura, edição e encerramento da #110 e a atomicidade da #112. A #108 incorporou localização e rascunhos das #103/#106. As #116–#119 chegaram pela #120, com busca, moderação, indicadores e QA. [Evidências das PRs](testes/evidencias-prs.md) |
| 02/12 | A integração da #122 aprovou 801 testes de backend, 330 de frontend e 21 de sistema. [Execução da developer](testes/sistema.md#execucao-da-developer) |

A avaliação de usabilidade teve uma observação com um voluntário e perfil já cadastrado. A busca e a candidatura foram concluídas em **67,15 s** sem instruções. A data da sessão ficou sem registro no relato. [Protocolo e cronômetro](testes/usabilidade.md)

## Desvios e pendências

- A candidatura e a agenda planejadas para a Sprint 9 chegaram na Sprint 11. Triagem com a liberação bilateral de contatos, prevista para a Sprint 10, foi completada pela #122 em 02/12.
- O incremento oferece troca de senha para voluntário autenticado. A recuperação via e-mail (RF05) e a homologação administrativa completa (RF24) continuam no backlog.
- A sessão de usabilidade permite descrever um caso observado. A validação da meta M6 com mais participantes, o ensaio de desempenho RNF06 e o registro formal de release seguem em aberto. [Débitos e acompanhamento](debitos-tecnicos.md)

## Métricas e interpretação dos resultados

| Métrica do DV | Dado disponível em 02/12 | Interpretação |
| --- | --- | --- |
| M1 · Aderência | O fechamento consolidado registra 100% das entregas das sprints. | A série histórica de aderência ao prazo depende do número de itens comprometidos e concluídos dentro de cada janela. As datas de integração registram os desvios. |
| M2 · Velocidade | Série de pontos comprometidos/concluídos indisponível. | Os dados do Git medem contribuições e datas. |
| M3 · Contribuições | Commits por autoria na tabela abaixo. Em 31 merges para `developer` até esta data, há 16 com review formal e 12 com aprovação anterior ao merge de outra conta. | A [auditoria](inspecao.md#revisoes-das-prs) mantém a amostra original e a atualização. |
| M4 · Cobertura | **94,98%** de linhas do backend no CI de `0e6deea`. | 4.690 de 4.938 linhas registradas no XML, acima da meta de 80% do DA. [CI e artefato][ci-atual] |
| M5 · Densidade de defeitos | Falta o total de pontos entregues, denominador da métrica. | A [inspeção](inspecao.md#tratamento-dos-apontamentos) descreve as ocorrências e seu tratamento. |
| M6 · Sucesso em tarefa | **1/1** concluiu busca e candidatura sem instruções. Tempo observado de **67,15 s**. | Primeira medição descritiva. A meta de sucesso para o público-alvo requer mais sessões. [CT07](testes/usabilidade.md) |

### Autoria de commits nas sprints

Contagem na ancestralidade de `0e6deea`, por data de autoria em Brasília, com exclusão de merges. As grafias de Cauã foram agrupadas e `notkazui` foi associado a Juan. A inclusão tardia de branches pode alterar a contagem de uma sprint anterior. A tabela mede commits, complementados pelos registros de revisão e atribuição.

| Sprint | Cauã | Juan (`notkazui`) | Miguel | Rafael |
| --- | ---: | ---: | ---: | ---: |
| 1 | 3 | 0 | 0 | 0 |
| 2 | 0 | 0 | 1 | 0 |
| 3 | 4 | 0 | 0 | 0 |
| 4 | 3 | 0 | 0 | 0 |
| 5 | 3 | 0 | 0 | 0 |
| 6 | 2 | 0 | 0 | 0 |
| 7 | 4 | 1 | 27 | 1 |
| 8 | 7 | 3 | 11 | 2 |
| 9 | 4 | 1 | 23 | 0 |
| 10 | 47 | 3 | 25 | 5 |
| 11 | 13 | 8 | 0 | 0 |

O commit de inicialização de Sophia na ancestralidade da `developer` é de 12/09, antes da Sprint 1. [Identificação de autoria](inspecao.md#autoria-e-identificacao-dos-integrantes)

## Registro das próximas sprints

O protocolo definido no Documento de Visão pede que o planejamento registre objetivo, itens comprometidos, estimativas e responsáveis. O fechamento registra entregas integradas, aprovações, evidências de teste, mudanças de escopo e decisões da equipe. [Documento de Visão](visão.md#26-criterios-de-replanejamento)

[snapshot]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/tree/0e6deea19e9b5b270fc05b87ebebbd56a5561e49
[main]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/commit/65f451c
[inicializacao]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/commit/80083eb
[visao-inicial]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/commit/8044d0a
[revisao-visao]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/commit/bbd6160
[arquitetura-inicial]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/commit/f373966
[pages-inicial]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/commit/da90b60
[atualizacao-documentos]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/commit/d8f70fc
[estrutura]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/commit/0fd0772
[integracao-atribuicao]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/72#issuecomment-6809131855
[ci-atual]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/actions/runs/46804186921
[pr57]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/57
[pr59]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/59
[pr61]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/61
[pr65]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/65
[pr67]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/67
[pr68]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/68
[pr69]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/69
[pr72]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/72
[pr84]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/84
[pr85]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/85
[pr86]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/86
[pr88]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/88
[pr92]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/92
[pr93]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/93
[pr94]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/94
[pr97]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/97
[pr98]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/98
[pr100]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/100
[pr101]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/101
[pr102]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/102
[pr108]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/108
[pr110]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/110
[pr111]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/111
[pr112]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/112
[pr113]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/113
[pr114]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/114
[pr120]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/120
[pr121]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/121
[pr122]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/122

[slides-visao]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/0e6deea/docs/Slides%20Documento%20de%20Visao.pptx
[compose-inicial]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/9711c9a/compose.yml
[ponto-controle]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/0e6deea/apresentacao/VolunJa_Ponto_de_Controle_2026-11-09.pptx
