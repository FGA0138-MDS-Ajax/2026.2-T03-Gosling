# Acompanhamento das sprints

Situação em **02/12/2026**, com base no [calendário do Documento de Visão](visão.md#23-planejamento-das-fases-eou-iteracoes-do-projeto) e na `developer` em [`0e6deea`][snapshot]. O plano prevê 11 sprints de sete dias, de quarta a terça. A Sprint 11 encerrou sua janela em **01/12**. As datas de merge abaixo usam o horário de Brasília. A confirmação da apresentação e do aceite acadêmico cabe aos registros da disciplina.

## Planejado e realizado

| Sprint e período | Planejado | Entrega verificável e desvio |
| --- | --- | --- |
| 1 · 16–22/09 | Definir o produto e iniciar a visão. | Documento iniciado em [16/09][inicializacao] e revisto em [21/09][visao-inicial]. |
| 2 · 23–29/09 | Concluir visão e backlog. | [Revisão de 29/09][revisao-visao], seguida de ajustes para a entrega de 30/09. |
| 3 · 30/09–06/10 | Elaborar o Documento de Arquitetura. | Ajustes na visão em 30/09. Primeiros commits do [DA em 07/10][arquitetura-inicial]. |
| 4 · 07–13/10 | Elaborar protótipo e preparar apresentação da visão. | DA versionado em 07/10 e site [publicado em 13/10][pages-inicial]. A apresentação consta no planejamento. |
| 5 · 14–20/10 | Apresentação do DA e preparação do ambiente. | [Documentos e slides de 19/10][atualizacao-documentos]. O histórico comprova a produção dos materiais. |
| 6 · 21–27/10 | Iniciar cadastro e autenticação (CN01). | A [ata de 26/10](atas-reuniao/ata-reuniao-2.md) registra a distribuição de trabalho. Autenticação integrada na Sprint 7. |
| 7 · 28/10–03/11 | Perfis do voluntário e da organização. | Estrutura do sistema em [28/10][estrutura], autenticação em 02/11 e entradas institucionais pelas [#57][pr57], [#59][pr59] e [#61][pr61]. Perfis avançaram nas sprints seguintes. |
| 8 · 04–10/11 | Publicação e gestão de vagas (CN04), ponto de controle. | Cadastro e perfil de ONG em 09/11 pelas [#65][pr65], [#67][pr67] e [#69][pr69]. A publicação chegaria na Sprint 9. |
| 9 · 11–17/11 | Busca, candidatura, calendário e inspeção. | Cadastro, perfil e publicação na `developer` pela [#68][pr68] em 13/11, após a integração da [#72][pr72]. Listagem/edição passaram pelas [#84][pr84], [#86][pr86], [#92][pr92] e [#93][pr93]. A inspeção de 16/11 e as falhas de RF09/RF10 motivaram correções. |
| 10 · 18–24/11 | Triagem, conexão, comprovante e correções da inspeção. | A [#97][pr97] integrou redesign, perfis e detalhes, com os reparos de sessão e mídia da [#88][pr88]. Painel/listagem e testes entraram pelas [#85][pr85], [#94][pr94] e [#102][pr102]. Candidatura, conflito e agenda avançaram nas branches intermediárias e chegaram à `developer` na Sprint 11. |
| 11 · 25/11–01/12 | Ajustes de UX e entrega final. | Candidatura, comprovante, agenda e conflito ([#98][pr98], [#112][pr112]); gestão de vagas e catálogo ([#100][pr100], [#101][pr101], [#108][pr108], [#110][pr110], [#111][pr111]); avisos, projeto social, busca avançada, moderação de vagas, triagem, indicadores, QA e troca de senha ([#113][pr113], [#114][pr114], [#120][pr120], [#121][pr121]). |
| Após a Sprint 11 · 02/12 | Ajustes do incremento. | A [#122][pr122] completou a triagem com perfil/documentos, os contatos nos dois sentidos após aceite e a moderação de contas de voluntários. Ajustou datas de encontros e navegação para o dia da atividade na agenda. [CI do merge][ci-atual] aprovado. |

A `main` permanece no commit inicial [`65f451c`][main]. O incremento está na `developer` e o workflow do GitHub Pages publica a partir de `docs`. O histórico confirma as integrações e execuções acima. Metas de compromisso, pontos concluídos e decisões de retrospectiva dependem dos registros da equipe.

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
| M1 · Aderência | Baseline de itens comprometidos por sprint indisponível. | O histórico registra os deslocamentos de escopo pelas datas de integração. |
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
