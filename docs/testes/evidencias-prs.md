# Evidências visuais das pull requests

Inventário conferido em **02/12/2026** nas descrições, comentários, reviews e discussões de código do repositório. São **116 capturas distintas de 26 PRs**. As 12 imagens da #97 repetem as da #88 e estão na mesma galeria. As capturas podem ser abertas em tamanho original. As datas e resultados nas telas correspondem às rodadas indicadas em cada PR.

Veja também o [plano e a matriz de cobertura](../testes.md), o [CI do estado atual](sistema.md#execucao-da-developer) e a [avaliação com um participante](usabilidade.md).

| Pull requests | Evidências |
| --- | --- |
| [#57](#pr-57) a [#72](#pr-72) | Login, cadastro, perfis e publicação inicial de vagas. |
| [#85](#pr-85), [#88 e #97](#pr-88-e-97), [#101](#pr-101) a [#111](#pr-111) | Painel, redesign, catálogo, localização, rascunhos, mídia e manutenção de vagas. |
| [#112](#pr-112) a [#122](#pr-122) | Candidatura, avisos, projeto social, busca, moderação, indicadores e QA. |

## PR #57 — Autenticação e JWT { #pr-57 }

Suítes de autenticação, rotas da API, serviços Docker e interface de login. A [página de autenticação](autenticacao.md) descreve os casos e os resultados da entrega. [PR #57](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/57)

??? note "6 capturas"

    [![Pytest da PR 57: 62 testes aprovados e cobertura de 99,63%](../assets/testes/pr-57-01.png){ loading=lazy width="1024" height="566" }](../assets/testes/pr-57-01.png)

    *Pytest da PR 57: 62 testes aprovados e cobertura de 99,63%.*

    [![Resultado dos cinco testes de hash e verificação de senhas](../assets/testes/pr-57-02.png){ loading=lazy width="1422" height="302" }](../assets/testes/pr-57-02.png)

    *Resultado dos cinco testes de hash e verificação de senhas.*

    [![Swagger da entrega de autenticação com os endpoints da API](../assets/testes/pr-57-03.png){ loading=lazy width="1600" height="940" }](../assets/testes/pr-57-03.png)

    *Swagger da entrega de autenticação com os endpoints da API.*

    [![Serviços do VolunJá em execução no Docker](../assets/testes/pr-57-04.png){ loading=lazy width="1600" height="175" }](../assets/testes/pr-57-04.png)

    *Serviços do VolunJá em execução no Docker.*

    [![Página de login da versão entregue na PR 57](../assets/testes/pr-57-05.png){ loading=lazy width="1155" height="770" }](../assets/testes/pr-57-05.png)

    *Página de login da versão entregue na PR 57.*

    [![Área do voluntário após autenticação na PR 57](../assets/testes/pr-57-06.png){ loading=lazy width="881" height="442" }](../assets/testes/pr-57-06.png)

    *Área do voluntário após autenticação na PR 57.*

## PR #59 — Acesso e cadastro institucional { #pr-59 }

Testes do frontend, lint e build do fluxo inicial de entrada institucional. [PR #59](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/59)

??? note "3 capturas"

    [![Vitest da PR 59 com 33 testes aprovados](../assets/testes/pr-59-01.png){ loading=lazy width="681" height="326" }](../assets/testes/pr-59-01.png)

    *Vitest da PR 59 com 33 testes aprovados.*

    [![Lint de frontend sem avisos ou erros](../assets/testes/pr-59-02.png){ loading=lazy width="541" height="129" }](../assets/testes/pr-59-02.png)

    *Lint de frontend sem avisos ou erros.*

    [![Build de produção do frontend concluído](../assets/testes/pr-59-03.png){ loading=lazy width="532" height="220" }](../assets/testes/pr-59-03.png)

    *Build de produção do frontend concluído.*

## PR #65 — API de cadastro de organizações { #pr-65 }

Rotas da API e resultado de backend da proposta de cadastro institucional. [PR #65](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/65)

??? note "2 capturas"

    [![Execução de 113 testes do backend na PR 65](../assets/testes/pr-65-01.png){ loading=lazy width="1600" height="1010" }](../assets/testes/pr-65-01.png)

    *Execução de 113 testes do backend na PR 65.*

    [![Ruff aprovado na entrega da API de organizações](../assets/testes/pr-65-02.png){ loading=lazy width="1170" height="139" }](../assets/testes/pr-65-02.png)

    *Ruff aprovado na entrega da API de organizações.*

## PR #67 — Tela de cadastro da ONG { #pr-67 }

Suíte de frontend, verificações do ambiente e telas usadas na validação do cadastro institucional. [PR #67](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/67)

??? note "7 capturas"

    [![Resultado dos testes do frontend do cadastro de ONG](../assets/testes/pr-67-01.png){ loading=lazy width="672" height="316" }](../assets/testes/pr-67-01.png)

    *Resultado dos testes do frontend do cadastro de ONG.*

    [![Lint de frontend sem avisos ou erros](../assets/testes/pr-67-02.png){ loading=lazy width="584" height="119" }](../assets/testes/pr-67-02.png)

    *Lint de frontend sem avisos ou erros.*

    [![Build de produção do formulário institucional concluído](../assets/testes/pr-67-03.png){ loading=lazy width="578" height="218" }](../assets/testes/pr-67-03.png)

    *Build de produção do formulário institucional concluído.*

    [![Docker Compose com API, MySQL e web em execução](../assets/testes/pr-67-04.png){ loading=lazy width="1247" height="120" }](../assets/testes/pr-67-04.png)

    *Docker Compose com API, MySQL e web em execução.*

    [![Formulário de cadastro institucional preenchido](../assets/testes/pr-67-05.png){ loading=lazy width="927" height="1275" }](../assets/testes/pr-67-05.png)

    *Formulário de cadastro institucional preenchido.*

    [![Confirmação do cadastro de uma organização](../assets/testes/pr-67-06.png){ loading=lazy width="2560" height="1264" }](../assets/testes/pr-67-06.png)

    *Confirmação do cadastro de uma organização.*

    [![Login com a conta de organização recém-cadastrada](../assets/testes/pr-67-07.png){ loading=lazy width="2560" height="1270" }](../assets/testes/pr-67-07.png)

    *Login com a conta de organização recém-cadastrada.*

## PR #68 — Integração do voluntário e publicação de vagas { #pr-68 }

Resultados parciais de backend/frontend e fluxos de cadastro/publicação. A [página de vagas](vagas.md#execucoes-e-versoes-das-evidencias) discrimina a rodada dos prints, a descrição final e o CI. [PR #68](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/68)

??? note "5 capturas"

    [![Print original da PR 68 com 246 testes de backend e 88,75% de cobertura](../assets/testes/pr-68-01.png){ loading=lazy width="1600" height="1026" }](../assets/testes/pr-68-01.png)

    *Print original da PR 68 com 246 testes de backend e 88,75% de cobertura.*

    [![Print original da PR 68 com 129 testes do frontend e build aprovado](../assets/testes/pr-68-02.png){ loading=lazy width="743" height="1159" }](../assets/testes/pr-68-02.png)

    *Print original da PR 68 com 129 testes do frontend e build aprovado.*

    [![Área restrita exibida após entrar com a conta de voluntário de demonstração](../assets/testes/pr-68-03.png){ loading=lazy width="1131" height="694" }](../assets/testes/pr-68-03.png)

    *Área restrita exibida após entrar com a conta de voluntário de demonstração.*

    [![Cadastro com máscara de telefone e checklist de senha na PR 68](../assets/testes/pr-68-04.png){ loading=lazy width="952" height="1196" }](../assets/testes/pr-68-04.png)

    *Cadastro com máscara de telefone e checklist de senha na PR 68.*

    [![GitHub Actions com os jobs da entrega de publicação aprovados](../assets/testes/pr-68-05.png){ loading=lazy width="929" height="564" }](../assets/testes/pr-68-05.png)

    *GitHub Actions com os jobs da entrega de publicação aprovados.*

## PR #69 — Perfil da organização { #pr-69 }

Suíte de frontend, ambiente Docker e consulta/edição do perfil. As capturas são anteriores ao perfil público da #111. [PR #69](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/69)

??? note "7 capturas"

    [![Vitest da PR 69 com 65 testes aprovados](../assets/testes/pr-69-01.png){ loading=lazy width="669" height="351" }](../assets/testes/pr-69-01.png)

    *Vitest da PR 69 com 65 testes aprovados.*

    [![Lint do perfil institucional sem avisos ou erros](../assets/testes/pr-69-02.png){ loading=lazy width="633" height="115" }](../assets/testes/pr-69-02.png)

    *Lint do perfil institucional sem avisos ou erros.*

    [![Build com as alterações de perfil institucional](../assets/testes/pr-69-03.png){ loading=lazy width="639" height="233" }](../assets/testes/pr-69-03.png)

    *Build com as alterações de perfil institucional.*

    [![Estado dos serviços Docker do teste de perfil](../assets/testes/pr-69-04.png){ loading=lazy width="1292" height="136" }](../assets/testes/pr-69-04.png)

    *Estado dos serviços Docker do teste de perfil.*

    [![Dados carregados no perfil institucional da ONG](../assets/testes/pr-69-05.png){ loading=lazy width="2560" height="1261" }](../assets/testes/pr-69-05.png)

    *Dados carregados no perfil institucional da ONG.*

    [![Perfil institucional após salvar alterações](../assets/testes/pr-69-06.png){ loading=lazy width="2560" height="1271" }](../assets/testes/pr-69-06.png)

    *Perfil institucional após salvar alterações.*

    [![Perfil institucional preservado após recarregar a página](../assets/testes/pr-69-07.png){ loading=lazy width="2560" height="1271" }](../assets/testes/pr-69-07.png)

    *Perfil institucional preservado após recarregar a página.*

## PR #72 — Integração de cadastro e perfil de voluntário { #pr-72 }

Formulário, área restrita e resultados de testes do incremento integrado em branch intermediária. A #68 consolidou essa entrega na developer. [PR #72](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/72)

??? note "5 capturas"

    [![Formulário inicial de cadastro de voluntário](../assets/testes/pr-72-01.png){ loading=lazy width="2560" height="1265" }](../assets/testes/pr-72-01.png)

    *Formulário inicial de cadastro de voluntário.*

    [![Área de voluntário após o cadastro e a autenticação](../assets/testes/pr-72-02.png){ loading=lazy width="2560" height="1267" }](../assets/testes/pr-72-02.png)

    *Área de voluntário após o cadastro e a autenticação.*

    [![Primeira parte da execução do backend da integração do voluntário](../assets/testes/pr-72-03.png){ loading=lazy width="1515" height="939" }](../assets/testes/pr-72-03.png)

    *Primeira parte da execução do backend da integração do voluntário.*

    [![Resumo do backend da PR 72: 218 aprovados e 87,84% de cobertura](../assets/testes/pr-72-04.png){ loading=lazy width="1509" height="945" }](../assets/testes/pr-72-04.png)

    *Resumo do backend da PR 72: 218 aprovados e 87,84% de cobertura.*

    [![Resultado dos testes do frontend da integração do voluntário](../assets/testes/pr-72-05.png){ loading=lazy width="641" height="357" }](../assets/testes/pr-72-05.png)

    *Resultado dos testes do frontend da integração do voluntário.*

## PR #85 — Painel de vagas da organização { #pr-85 }

As cinco capturas da interface usam respostas simuladas. Os dois logs registram testes de frontend, lint e build. A PR foi mesclada à developer em 24/11. A #110 validou a edição e o encerramento com a API e o MySQL. [PR #85](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/85)

??? note "7 capturas"

    [![Painel de vagas no desktop com dados simulados na PR 85](../assets/testes/pr-85-01.png){ loading=lazy width="1280" height="800" }](../assets/testes/pr-85-01.png)

    *Painel de vagas no desktop com dados simulados na PR 85.*

    [![Página 2 de 2 do painel institucional com respostas simuladas](../assets/testes/pr-85-02.png){ loading=lazy width="1280" height="800" }](../assets/testes/pr-85-02.png)

    *Página 2 de 2 do painel institucional com respostas simuladas.*

    [![Painel de vagas no celular com dados simulados](../assets/testes/pr-85-03.png){ loading=lazy width="390" height="844" }](../assets/testes/pr-85-03.png)

    *Painel de vagas no celular com dados simulados.*

    [![Estado de organização sem vagas no painel](../assets/testes/pr-85-04.png){ loading=lazy width="1280" height="800" }](../assets/testes/pr-85-04.png)

    *Estado de organização sem vagas no painel.*

    [![Erro de carregamento com opção de tentar novamente](../assets/testes/pr-85-05.png){ loading=lazy width="1280" height="800" }](../assets/testes/pr-85-05.png)

    *Erro de carregamento com opção de tentar novamente.*

    [![Vitest da entrega do painel com 144 testes aprovados](../assets/testes/pr-85-06.png){ loading=lazy width="726" height="671" }](../assets/testes/pr-85-06.png)

    *Vitest da entrega do painel com 144 testes aprovados.*

    [![Lint e build de produção do painel institucional](../assets/testes/pr-85-07.png){ loading=lazy width="554" height="351" }](../assets/testes/pr-85-07.png)

    *Lint e build de produção do painel institucional.*

## PRs #88 e #97 — Redesenho, perfil e detalhes de vagas { #pr-88-e-97 }

A #88 foi encerrada sem merge. A #97 reutilizou as mesmas 12 capturas e integrou o redesenho à developer em 24/11. As telas registram o recorte anterior à candidatura e aos favoritos persistidos. [PR #88](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/88) · [PR #97](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/97)

??? note "12 capturas"

    [![Relatório Playwright de uma execução anterior da PR 88 com oito aprovados](../assets/testes/pr-88-01.png){ loading=lazy width="920" height="631" }](../assets/testes/pr-88-01.png)

    *Relatório Playwright de uma execução anterior da PR 88 com oito aprovados.*

    [![Página inicial do redesenho em tela grande](../assets/testes/pr-88-02.png){ loading=lazy width="2533" height="1245" }](../assets/testes/pr-88-02.png)

    *Página inicial do redesenho em tela grande.*

    [![Página inicial do redesenho no celular](../assets/testes/pr-88-03.png){ loading=lazy width="411" height="656" }](../assets/testes/pr-88-03.png)

    *Página inicial do redesenho no celular.*

    [![Catálogo de vagas publicadas no celular](../assets/testes/pr-88-04.png){ loading=lazy width="432" height="658" }](../assets/testes/pr-88-04.png)

    *Catálogo de vagas publicadas no celular.*

    [![Exploração de vagas com filtros e cartões no desktop](../assets/testes/pr-88-05.png){ loading=lazy width="2546" height="1252" }](../assets/testes/pr-88-05.png)

    *Exploração de vagas com filtros e cartões no desktop.*

    [![Tela de login do redesenho com campo de senha mascarado](../assets/testes/pr-88-06.png){ loading=lazy width="948" height="888" }](../assets/testes/pr-88-06.png)

    *Tela de login do redesenho com campo de senha mascarado.*

    [![Perfil de voluntário de demonstração com preferências e disponibilidade](../assets/testes/pr-88-07.png){ loading=lazy width="2553" height="1245" }](../assets/testes/pr-88-07.png)

    *Perfil de voluntário de demonstração com preferências e disponibilidade.*

    [![Mensagem exibida quando a vaga está indisponível](../assets/testes/pr-88-08.png){ loading=lazy width="2559" height="983" }](../assets/testes/pr-88-08.png)

    *Mensagem exibida quando a vaga está indisponível.*

    [![CI e resumo de 169 testes do frontend no anexo original da PR 88](../assets/testes/pr-88-09.png){ loading=lazy width="907" height="569" }](../assets/testes/pr-88-09.png)

    *CI e resumo de 169 testes do frontend no anexo original da PR 88.*

    [![Resultado e cobertura do backend no print original da PR 88](../assets/testes/pr-88-10.png){ loading=lazy width="1750" height="1091" }](../assets/testes/pr-88-10.png)

    *Resultado e cobertura do backend no print original da PR 88.*

    [![Suíte do frontend no terminal em um anexo original da PR 88](../assets/testes/pr-88-11.png){ loading=lazy width="1202" height="1115" }](../assets/testes/pr-88-11.png)

    *Suíte do frontend no terminal em um anexo original da PR 88.*

    [![Build de produção do frontend aprovado na PR 88](../assets/testes/pr-88-12.png){ loading=lazy width="745" height="223" }](../assets/testes/pr-88-12.png)

    *Build de produção do frontend aprovado na PR 88.*

## PR #101 — Catálogo compartilhado de causas { #pr-101 }

A revisão mostra a seleção de uma causa por ID no formulário de publicação. [PR #101](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/101) · [Comentário com evidências](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/101#issuecomment-7244682668)

??? note "1 captura"

    [![Campo Causa do formulário de vaga com opções do catálogo compartilhado](../assets/testes/pr-101-01.png){ loading=lazy width="685" height="755" }](../assets/testes/pr-101-01.png)

    *Campo Causa do formulário de vaga com opções do catálogo compartilhado.*

## PR #102 — Edição, encerramento e concorrência { #pr-102 }

As capturas registram rodadas diferentes, inclusive uma execução focada com o limiar de cobertura aplicado e uma execução do CI com falhas. A validação posterior com o MySQL está na #110. [PR #102](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/102) · [Comentário com evidências 1](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/102#issuecomment-7106586669) · [Comentário com evidências 2](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/102#issuecomment-7112575298)

[Relatório da issue #35 (PDF)](../assets/testes/issue-35-edicao-encerramento.pdf)

??? note "3 capturas"

    [![Relatório pytest-cov da execução da API com a tabela de cobertura por arquivo](../assets/testes/pr-102-02.png){ loading=lazy width="731" height="1012" }](../assets/testes/pr-102-02.png)

    *Relatório pytest-cov da execução da API com a tabela de cobertura por arquivo.*

    [![Testes focados de RF09 com as asserções passando e falha no limiar de cobertura global](../assets/testes/pr-102-03.png){ loading=lazy width="1306" height="257" }](../assets/testes/pr-102-03.png)

    *Testes focados de RF09 com as asserções passando e falha no limiar de cobertura global.*

    [![Log de CI da rodada anterior com falhas na edição e no encerramento da vaga](../assets/testes/pr-102-04.png){ loading=lazy width="1632" height="508" }](../assets/testes/pr-102-04.png)

    *Log de CI da rodada anterior com falhas na edição e no encerramento da vaga.*

## PR #103 — Endereços e privacidade { #pr-103 }

A PR foi encerrada. Os commits de localização chegaram à developer na integração da #108. A revisão mostra endereço da atividade, mapa e modalidade remota. [PR #103](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/103) · [Comentário com evidências](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/103#issuecomment-7243974077)

??? note "3 capturas"

    [![Formulário de vaga presencial com a escolha da origem do endereço](../assets/testes/pr-103-01.png){ loading=lazy width="692" height="764" }](../assets/testes/pr-103-01.png)

    *Formulário de vaga presencial com a escolha da origem do endereço.*

    [![Local da atividade no detalhe público, com mapa e ação Como chegar](../assets/testes/pr-103-02.png){ loading=lazy width="842" height="372" }](../assets/testes/pr-103-02.png)

    *Local da atividade no detalhe público, com mapa e ação Como chegar.*

    [![Formulário de vaga remota com instruções no campo de local](../assets/testes/pr-103-03.png){ loading=lazy width="691" height="792" }](../assets/testes/pr-103-03.png)

    *Formulário de vaga remota com instruções no campo de local.*

## PR #106 — Rascunhos e publicação { #pr-106 }

A PR foi encerrada. O fluxo de rascunhos foi incorporado pela #108. As imagens mostram o painel nas abas de vagas publicadas e rascunhos. [PR #106](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/106) · [Comentário com evidências](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/106#issuecomment-7243741080)

??? note "2 capturas"

    [![Painel institucional na aba Publicadas, com situação e candidaturas por vaga](../assets/testes/pr-106-01.png){ loading=lazy width="1229" height="636" }](../assets/testes/pr-106-01.png)

    *Painel institucional na aba Publicadas, com situação e candidaturas por vaga.*

    [![Painel na aba Rascunhos, com horário do último salvamento e ação Continuar](../assets/testes/pr-106-02.png){ loading=lazy width="1260" height="328" }](../assets/testes/pr-106-02.png)

    *Painel na aba Rascunhos, com horário do último salvamento e ação Continuar.*

## PR #108 — Galeria e modelos de documento { #pr-108 }

A revisão conferiu apresentação das fotos, termos disponíveis para download e testes focados nos contratos de mídia. [PR #108](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/108) · [Comentário com evidências](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/108#issuecomment-7243465228)

??? note "3 capturas"

    [![Editor com galeria de fotos, escolha da capa e documentos exigidos](../assets/testes/pr-108-01.png){ loading=lazy width="676" height="1145" }](../assets/testes/pr-108-01.png)

    *Editor com galeria de fotos, escolha da capa e documentos exigidos.*

    [![Downloads do navegador com o termo de participação em PDF](../assets/testes/pr-108-02.png){ loading=lazy width="364" height="169" }](../assets/testes/pr-108-02.png)

    *Downloads do navegador com o termo de participação em PDF.*

    [![Resultado local dos 17 testes focados nas regras de mídia](../assets/testes/pr-108-03.png){ loading=lazy width="1045" height="55" }](../assets/testes/pr-108-03.png)

    *Resultado local dos 17 testes focados nas regras de mídia.*

## PR #110 — Edição e encerramento no painel { #pr-110 }

Teste manual com Docker Compose e suíte frontend. O roteiro confere publicação, edição, fechamento e bloqueio de horários de uma vaga com candidatura ativa. A PR também tem testes de concorrência com MySQL. [PR #110](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/110)

??? note "11 capturas"

    [![Formulário preenchido para publicar a vaga no teste manual](../assets/testes/pr-110-01.png){ loading=lazy width="2560" height="1272" }](../assets/testes/pr-110-01.png)

    *Formulário preenchido para publicar a vaga no teste manual.*

    [![Vaga aberta aparece no painel após a publicação](../assets/testes/pr-110-02.png){ loading=lazy width="2560" height="1274" }](../assets/testes/pr-110-02.png)

    *Vaga aberta aparece no painel após a publicação.*

    [![Formulário de edição carrega os dados que foram publicados](../assets/testes/pr-110-03.png){ loading=lazy width="2559" height="1269" }](../assets/testes/pr-110-03.png)

    *Formulário de edição carrega os dados que foram publicados.*

    [![Painel com o título da vaga alterado](../assets/testes/pr-110-04.png){ loading=lazy width="2560" height="1265" }](../assets/testes/pr-110-04.png)

    *Painel com o título da vaga alterado.*

    [![Painel após o encerramento da vaga, sem manter a ação Encerrar nessa linha](../assets/testes/pr-110-05.png){ loading=lazy width="2560" height="1264" }](../assets/testes/pr-110-05.png)

    *Painel após o encerramento da vaga, sem manter a ação Encerrar nessa linha.*

    [![Painel com uma candidatura registrada na vaga aberta e outra vaga encerrada](../assets/testes/pr-110-06.png){ loading=lazy width="2502" height="1309" }](../assets/testes/pr-110-06.png)

    *Painel com uma candidatura registrada na vaga aberta e outra vaga encerrada.*

    [![Formulário com aviso e horários bloqueados por candidatura ativa](../assets/testes/pr-110-07.png){ loading=lazy width="2499" height="1314" }](../assets/testes/pr-110-07.png)

    *Formulário com aviso e horários bloqueados por candidatura ativa.*

    [![Instalação de dependências e lint do frontend aprovados na rodada local](../assets/testes/pr-110-08.png){ loading=lazy width="611" height="294" }](../assets/testes/pr-110-08.png)

    *Instalação de dependências e lint do frontend aprovados na rodada local.*

    [![Lista de casos do Vitest no terminal da rodada local](../assets/testes/pr-110-09.png){ loading=lazy width="764" height="919" }](../assets/testes/pr-110-09.png)

    *Lista de casos do Vitest no terminal da rodada local.*

    [![Resumo do Vitest com 23 arquivos e 228 testes aprovados](../assets/testes/pr-110-10.png){ loading=lazy width="1064" height="507" }](../assets/testes/pr-110-10.png)

    *Resumo do Vitest com 23 arquivos e 228 testes aprovados.*

    [![Build de produção do frontend concluído](../assets/testes/pr-110-11.png){ loading=lazy width="632" height="215" }](../assets/testes/pr-110-11.png)

    *Build de produção do frontend concluído.*

## PR #111 — Perfil institucional público { #pr-111 }

Edição de contatos para divulgação e consulta pública. A rodada das imagens do terminal é anterior ao CI final, que registrou 621 testes de backend, 280 de frontend e 14 de sistema. [PR #111](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/111)

??? note "5 capturas"

    [![Edição institucional com endereço, apresentação e canais públicos](../assets/testes/pr-111-01.png){ loading=lazy width="1268" height="872" }](../assets/testes/pr-111-01.png)

    *Edição institucional com endereço, apresentação e canais públicos.*

    [![Consulta pública da ONG de demonstração com os canais de divulgação](../assets/testes/pr-111-02.png){ loading=lazy width="1600" height="737" }](../assets/testes/pr-111-02.png)

    *Consulta pública da ONG de demonstração com os canais de divulgação.*

    [![Rodada focada de 42 testes de perfil público, migração e mídia](../assets/testes/pr-111-03.png){ loading=lazy width="1377" height="1102" }](../assets/testes/pr-111-03.png)

    *Rodada focada de 42 testes de perfil público, migração e mídia.*

    [![Rodada do Vitest com 32 arquivos e 275 testes aprovados](../assets/testes/pr-111-04.png){ loading=lazy width="1396" height="1126" }](../assets/testes/pr-111-04.png)

    *Rodada do Vitest com 32 arquivos e 275 testes aprovados.*

    [![Build de produção concluído, com aviso de tamanho do pacote](../assets/testes/pr-111-05.png){ loading=lazy width="1110" height="337" }](../assets/testes/pr-111-05.png)

    *Build de produção concluído, com aviso de tamanho do pacote.*

## PR #112 — Atomicidade e conflitos da candidatura { #pr-112 }

A captura mostra os três casos selecionados de candidatura simultânea no MySQL. A PR registra 44 casos na rodada focada e 639 aprovações de backend na suíte do CI. [PR #112](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/112)

??? note "1 captura"

    [![Pytest no MySQL com três casos aprovados de candidaturas simultâneas](../assets/testes/pr-112-01.png){ loading=lazy width="1395" height="241" }](../assets/testes/pr-112-01.png)

    *Pytest no MySQL com três casos aprovados de candidaturas simultâneas.*

## PR #113 — Avisos de novas candidaturas { #pr-113 }

Teste manual com o sino e a página de notificações da ONG. O log na captura informa que o SMTP estava desabilitado nesse ambiente. O teste com servidor de e-mail simulado é documentado na PR. [PR #113](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/113)

??? note "7 capturas"

    [![Sino da organização indica uma nova notificação](../assets/testes/pr-113-01.png){ loading=lazy width="2560" height="1281" }](../assets/testes/pr-113-01.png)

    *Sino da organização indica uma nova notificação.*

    [![Página da organização com notificação de nova candidatura ainda não lida](../assets/testes/pr-113-02.png){ loading=lazy width="2560" height="1275" }](../assets/testes/pr-113-02.png)

    *Página da organização com notificação de nova candidatura ainda não lida.*

    [![Lista de notificações depois da marcação de leitura](../assets/testes/pr-113-03.png){ loading=lazy width="2553" height="1269" }](../assets/testes/pr-113-03.png)

    *Lista de notificações depois da marcação de leitura.*

    [![Log do ambiente manual informa SMTP não configurado e e-mail não enviado](../assets/testes/pr-113-04.png){ loading=lazy width="1054" height="70" }](../assets/testes/pr-113-04.png)

    *Log do ambiente manual informa SMTP não configurado e e-mail não enviado.*

    [![Saída inicial da instalação e dos testes Vitest de notificações](../assets/testes/pr-113-05.png){ loading=lazy width="756" height="915" }](../assets/testes/pr-113-05.png)

    *Saída inicial da instalação e dos testes Vitest de notificações.*

    [![Resumo dos testes do frontend na rodada manual](../assets/testes/pr-113-06.png){ loading=lazy width="1057" height="826" }](../assets/testes/pr-113-06.png)

    *Resumo dos testes do frontend na rodada manual.*

    [![Lint e build de produção do frontend, com aviso de tamanho do pacote](../assets/testes/pr-113-07.png){ loading=lazy width="1028" height="439" }](../assets/testes/pr-113-07.png)

    *Lint e build de produção do frontend, com aviso de tamanho do pacote.*

## PR #114 — Cadastro de projeto social por CPF { #pr-114 }

A captura de CI resume os logs do commit da PR. As telas de cadastro e perfil foram obtidas durante a validação integrada da #119. [PR #114](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/114) · [Comentário com evidências](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/114#issuecomment-7320449811)

??? note "3 capturas"

    [![Resumo dos três jobs do CI da PR 114 extraído dos logs](../assets/testes/pr-114-01.png){ loading=lazy width="1280" height="1047" }](../assets/testes/pr-114-01.png)

    *Resumo dos três jobs do CI da PR 114 extraído dos logs.*

    [![Formulário de cadastro de projeto social por CPF](../assets/testes/pr-114-02.png){ loading=lazy width="1280" height="1824" }](../assets/testes/pr-114-02.png)

    *Formulário de cadastro de projeto social por CPF.*

    [![Perfil de projeto social no celular](../assets/testes/pr-114-03.png){ loading=lazy width="360" height="3645" }](../assets/testes/pr-114-03.png)

    *Perfil de projeto social no celular.*

## PR #116 — Busca avançada { #pr-116 }

A captura de CI resume os logs do commit da PR. As telas da busca por causas e distância foram obtidas durante a validação integrada da #119. [PR #116](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/116) · [Comentário com evidências](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/116#issuecomment-7320469561)

??? note "3 capturas"

    [![Resumo dos três jobs do CI da PR 116 extraído dos logs](../assets/testes/pr-116-01.png){ loading=lazy width="1280" height="1047" }](../assets/testes/pr-116-01.png)

    *Resumo dos três jobs do CI da PR 116 extraído dos logs.*

    [![Exploração de vagas filtrada por causas e distância no desktop](../assets/testes/pr-116-02.png){ loading=lazy width="1280" height="2145" }](../assets/testes/pr-116-02.png)

    *Exploração de vagas filtrada por causas e distância no desktop.*

    [![Busca avançada no celular, com filtros aplicados e resultado](../assets/testes/pr-116-03.png){ loading=lazy width="360" height="2637" }](../assets/testes/pr-116-03.png)

    *Busca avançada no celular, com filtros aplicados e resultado.*

## PR #117 — Denúncias de vagas e recurso { #pr-117 }

O CI refere-se ao commit da PR. As imagens da administração e do portal de recurso foram obtidas durante a validação integrada da #119. [PR #117](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/117) · [Comentário com evidências](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/117#issuecomment-7320471333)

??? note "3 capturas"

    [![Resumo dos três jobs do CI da PR 117 extraído dos logs](../assets/testes/pr-117-01.png){ loading=lazy width="1280" height="1047" }](../assets/testes/pr-117-01.png)

    *Resumo dos três jobs do CI da PR 117 extraído dos logs.*

    [![Painel administrativo de denúncias com análise e decisão sobre a vaga](../assets/testes/pr-117-02.png){ loading=lazy width="1280" height="1732" }](../assets/testes/pr-117-02.png)

    *Painel administrativo de denúncias com análise e decisão sobre a vaga.*

    [![Portal de recurso da organização no celular, com decisão e recurso pendente](../assets/testes/pr-117-03.png){ loading=lazy width="360" height="1061" }](../assets/testes/pr-117-03.png)

    *Portal de recurso da organização no celular, com decisão e recurso pendente.*

## PR #118 — Triagem, capacidade e horas validadas { #pr-118 }

O CI refere-se ao commit da PR. Painéis e histórico foram capturados na #119 com contas de teste e API real. A rodada exibida no histórico registrou 1,25 h. [PR #118](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/118) · [Comentário com evidências](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/118#issuecomment-7320474113)

??? note "6 capturas"

    [![Resumo dos três jobs do CI da PR 118 extraído dos logs](../assets/testes/pr-118-01.png){ loading=lazy width="1280" height="1047" }](../assets/testes/pr-118-01.png)

    *Resumo dos três jobs do CI da PR 118 extraído dos logs.*

    [![Painel da organização no desktop com vagas, capacidade, triagem e horas](../assets/testes/pr-118-02.png){ loading=lazy width="1280" height="1494" }](../assets/testes/pr-118-02.png)

    *Painel da organização no desktop com vagas, capacidade, triagem e horas.*

    [![Painel da organização no celular](../assets/testes/pr-118-03.png){ loading=lazy width="360" height="2422" }](../assets/testes/pr-118-03.png)

    *Painel da organização no celular.*

    [![Painel do voluntário no desktop com candidatura, horas e vagas abertas](../assets/testes/pr-118-04.png){ loading=lazy width="1280" height="2046" }](../assets/testes/pr-118-04.png)

    *Painel do voluntário no desktop com candidatura, horas e vagas abertas.*

    [![Painel do voluntário no celular](../assets/testes/pr-118-05.png){ loading=lazy width="360" height="4083" }](../assets/testes/pr-118-05.png)

    *Painel do voluntário no celular.*

    [![Histórico de horas validadas no celular](../assets/testes/pr-118-06.png){ loading=lazy width="360" height="1473" }](../assets/testes/pr-118-06.png)

    *Histórico de horas validadas no celular.*

## PR #119 — QA integrado e acessibilidade { #pr-119 }

O resumo dos logs do CI e o Playwright da execução local são evidências distintas. A suíte aprovou 20 fluxos em cada ambiente. As telas mostram os estados do login, etapas de cadastro e perfil no celular. [PR #119](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/119) · [Comentário com evidências](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/119#issuecomment-7320516555)

??? note "8 capturas"

    [![Resumo dos três jobs do CI da PR 119 extraído dos logs](../assets/testes/pr-119-01.png){ loading=lazy width="1280" height="1047" }](../assets/testes/pr-119-01.png)

    *Resumo dos três jobs do CI da PR 119 extraído dos logs.*

    [![Relatório HTML do Playwright local com os vinte fluxos aprovados](../assets/testes/pr-119-02.png){ loading=lazy width="1280" height="1783" }](../assets/testes/pr-119-02.png)

    *Relatório HTML do Playwright local com os vinte fluxos aprovados.*

    [![Login no desktop antes do envio](../assets/testes/pr-119-03.png){ loading=lazy width="1280" height="919" }](../assets/testes/pr-119-03.png)

    *Login no desktop antes do envio.*

    [![Login no celular preserva o e-mail após erro de autenticação](../assets/testes/pr-119-04.png){ loading=lazy width="360" height="900" }](../assets/testes/pr-119-04.png)

    *Login no celular preserva o e-mail após erro de autenticação.*

    [![Login no celular com os campos bloqueados durante o envio](../assets/testes/pr-119-05.png){ loading=lazy width="360" height="900" }](../assets/testes/pr-119-05.png)

    *Login no celular com os campos bloqueados durante o envio.*

    [![Segunda etapa do cadastro, com a escolha de interesses](../assets/testes/pr-119-06.png){ loading=lazy width="1280" height="900" }](../assets/testes/pr-119-06.png)

    *Segunda etapa do cadastro, com a escolha de interesses.*

    [![Terceira etapa do cadastro, com a grade semanal de disponibilidade](../assets/testes/pr-119-07.png){ loading=lazy width="1280" height="900" }](../assets/testes/pr-119-07.png)

    *Terceira etapa do cadastro, com a grade semanal de disponibilidade.*

    [![Perfil do voluntário no celular após a integração](../assets/testes/pr-119-08.png){ loading=lazy width="360" height="937" }](../assets/testes/pr-119-08.png)

    *Perfil do voluntário no celular após a integração.*

## PR #121 — Troca de senha pelo perfil { #pr-121 }

O terminal registra oito testes focados da API e um fluxo Playwright. A senha da conta de demonstração foi ocultada na cópia. [PR #121](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/121)

??? note "2 capturas"

    [![Resultado local de oito testes da API e um fluxo Playwright de troca de senha](../assets/testes/pr-121-01.png){ loading=lazy width="1393" height="534" }](../assets/testes/pr-121-01.png)

    *Resultado local de oito testes da API e um fluxo Playwright de troca de senha.*

    [![Modal Senha e segurança aberto a partir do perfil do voluntário](../assets/testes/pr-121-02.png){ loading=lazy width="1120" height="1002" }](../assets/testes/pr-121-02.png)

    *Modal Senha e segurança aberto a partir do perfil do voluntário.*

## PR #122 — Triagem, calendário e moderação de voluntários { #pr-122 }

A tela mostra o modal de denúncia de vaga. Triagem, downloads privados, recurso e suspensão de conta estão descritos na PR, com verificação manual e testes automatizados. [PR #122](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/122)

??? note "1 captura"

    [![Modal Denunciar esta vaga com motivo e campo para descrever o problema](../assets/testes/pr-122-01.png){ loading=lazy width="1372" height="1112" }](../assets/testes/pr-122-01.png)

    *Modal Denunciar esta vaga com motivo e campo para descrever o problema.*
