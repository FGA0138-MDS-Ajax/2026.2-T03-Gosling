# Testes de sistema

## Execução da developer

O [CI de 02/12/2026][ci-atual] validou a integração da `developer` no commit [`0e6deea`][commit-atual]. A suíte de sistema executou **21 cenários Playwright**, em aproximadamente **2,1 min**, com frontend, Nginx, FastAPI e MySQL 8.4 em Docker Compose. Os 21 cenários passaram. O [artefato de navegação][artefato-atual] fornece o relatório HTML e os anexos.

| Cenários aprovados | Roteiro e verificações |
| --- | --- |
| Autenticação e acesso, 5 | Login nos tamanhos 360, 768 e 1280 px, cadastro pelo teclado no celular, carregamento/erros no login, acesso por perfil e limite do Nginx. |
| Cadastro, perfil e sessão, 5 | Máscara e senha da ONG, cadastro de projeto social por CPF, perfil institucional público com dados privados separados, cadastro/perfil de dois voluntários, isolamento de sessões entre abas. |
| Publicação, rascunho e mídia, 2 | Erros por campo, carga decimal, encontros e persistência. Salvar rascunho, retomar em duas abas, publicar e editar galeria/modelo. |
| Busca e localização, 3 | Catálogo de causas compartilhado por ID, busca por causas/distância com restauração dos filtros, endereço da atividade separado da sede e da residência. A consulta de CEP usa respostas controladas. |
| Favoritos, 2 | Persistência por conta entre telas/navegadores e importação opcional dos favoritos antigos pelo celular. |
| Notificações, 1 | Uma candidatura gera aviso no sino da ONG. O teste verifica o contraste do contador. |
| Moderação, 1 | Denúncia, decisão administrativa, bloqueio da organização, recurso e restabelecimento do acesso. |
| Triagem e indicadores, 1 | Criar e aceitar candidatura, conferir capacidade, validar horas ao fim do encontro e observar painéis/histórico. |
| Troca de senha, 1 | Atualizar pelo perfil, encerrar a sessão e autenticar com a nova senha. |

O [código dos cenários][specs] registra os passos e as asserções. Candidaturas simultâneas, falhas controladas de persistência, intervalos, proteção da agenda e autorização de downloads também foram testados na integração da API com MySQL. A conferência manual da #122 percorreu candidatura, agenda no dia do encontro, triagem com documentos, contato após o aceite e recurso de voluntário. A [matriz CT01–CT14](../testes.md#rastreabilidade-do-roteiro-ct01-a-ct14) identifica o nível e a fonte de cada resultado. [PR #122][pr122]

??? note "Capturas da execução de 02/12"

    [![Importação opcional dos favoritos legados no celular](../assets/testes/sistema-0e6deea/importacao-salvos-mobile.png){ loading=lazy width="360" height="3979" }](../assets/testes/sistema-0e6deea/importacao-salvos-mobile.png)

    *Importação opcional dos favoritos legados no celular.*

    [![Interesses do perfil consultados com o catálogo compartilhado](../assets/testes/sistema-0e6deea/catalogo-compartilhado-perfil.png){ loading=lazy width="1280" height="1338" }](../assets/testes/sistema-0e6deea/catalogo-compartilhado-perfil.png)

    *Interesses do perfil consultados com o catálogo compartilhado.*

    [![Endereço da atividade exibido no celular sem expor a residência do voluntário](../assets/testes/sistema-0e6deea/endereco-privado-mobile.png){ loading=lazy width="390" height="857" }](../assets/testes/sistema-0e6deea/endereco-privado-mobile.png)

    *Endereço da atividade exibido no celular sem expor a residência do voluntário.*

    [![Painel da organização com o rascunho salvo e ação para retomar](../assets/testes/sistema-0e6deea/rascunhos-no-painel.png){ loading=lazy width="1280" height="720" }](../assets/testes/sistema-0e6deea/rascunhos-no-painel.png)

    *Painel da organização com o rascunho salvo e ação para retomar.*

    [![Vaga publicada com galeria e modelo de documento](../assets/testes/sistema-0e6deea/galeria-e-termo-publicados.png){ loading=lazy width="1280" height="2744" }](../assets/testes/sistema-0e6deea/galeria-e-termo-publicados.png)

    *Vaga publicada com galeria e modelo de documento.*

    [![Sino da organização com contador de nova notificação](../assets/testes/sistema-0e6deea/sino-com-contador.png){ loading=lazy width="1280" height="900" }](../assets/testes/sistema-0e6deea/sino-com-contador.png)

    *Sino da organização com contador de nova notificação.*

[ci-atual]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/actions/runs/46804186921
[artefato-atual]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/actions/runs/46804186921/artifacts/15567229331
[commit-atual]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/commit/0e6deea19e9b5b270fc05b87ebebbd56a5561e49
[specs]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/tree/0e6deea/src/frontend/e2e
[pr122]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/122

## Teste com participante

O [relatório de usabilidade](usabilidade.md) registra o CT07, com 67,15 s da abertura do site à candidatura e a captura do cronômetro.

## Execução histórica de 20/11

**Execução:** 20/11/2026, 20h18, horário de Brasília. **Commit:** [fe69315](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/commit/fe69315). **Resultado no CI:** **8 aprovados, 0 falhas, 0 ignorados**, duração total de **17,8 s**.

Os cenários usam Chromium/Playwright contra o VolunJá em Docker Compose, com frontend, Nginx, FastAPI e MySQL. O registro a seguir apresenta o roteiro, o resultado observado e as capturas produzidas pela execução. Os identificadores E2E01–E2E08 organizam este relatório; a relação com o roteiro CT01–CT14 está indicada em cada caso.

## Resultado da execução


[![Relatório Playwright da execução fe69315 com oito testes aprovados e nenhuma falha](../assets/testes/sistema-fe69315/relatorio-playwright.png){ loading=lazy width="1280" height="1000" }](../assets/testes/sistema-fe69315/relatorio-playwright.png)

*Figura S1 — Relatório real do Playwright, aberto a partir do artefato do CI. Fonte: [artefato da execução no GitHub Actions](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/actions/runs/44835433519/artifacts/14678950521), commit fe69315. Clique na imagem para ampliar.*


| Caso | Verificação | Resultado | Duração |
| --- | --- | --- | --- |
| [E2E01](#e2e01-responsividade-e-acessibilidade-do-login) | Login em 360, 768 e 1280 px; axe-core. | Aprovado | 2,0 s |
| [E2E02](#e2e02-cadastro-acessivel-pelo-teclado) | Acesso ao cadastro do voluntário pelo teclado no celular. | Aprovado | 1,0 s |
| [E2E03](#e2e03-acesso-erros-e-tres-perfis) | Proteção de acesso, erro de login, três perfis, recarga e encerramento de sessão. | Aprovado | 1,6 s |
| [E2E04](#e2e04-limite-real-de-tentativas-no-proxy) | Resposta 429 no login e saúde sem bloqueio. | Aprovado | 87 ms |
| [E2E05](#e2e05-telefone-e-regras-da-senha-no-cadastro-da-ong) | Máscara de telefone, checklist da senha e axe-core. | Aprovado | 1,0 s |
| [E2E06](#e2e06-cadastro-perfil-persistencia-e-isolamento) | Cadastro em etapas, edição, persistência no MySQL e isolamento. | Aprovado | 3,7 s |
| [E2E07](#e2e07-contas-distintas-em-abas) | Contas persistente/temporária em abas distintas. | Aprovado | 3,0 s |
| [E2E08](#e2e08-publicacao-validacoes-e-encontros) | Publicação, erros por campo, local longo, carga decimal e encontros. | Aprovado | 2,7 s |

Fontes: [execução completa](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/actions/runs/44835433519), [recorte textual do log](../assets/testes/sistema-fe69315/execucao-ci.txt) e [artefato original](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/actions/runs/44835433519/artifacts/14678950521). As capturas foram incorporadas ao repositório para permanecerem disponíveis no Pages após a expiração do artefato no Actions.

## Ambiente e preparação

| Item | Configuração utilizada |
| --- | --- |
| Sistema | Serviços web, api e db do Docker Compose; Nginx na frente da API. |
| Banco | MySQL 8.4 com as migrações Alembic aplicadas. |
| Contas | Perfis fictícios de voluntário, ONG e administrador; contas próprias criadas e removidas pelas fixtures dos fluxos de integração. |
| Navegador | Chromium, Playwright, um worker e nenhuma repetição automática da suíte. |
| Segurança dos dados de teste | Nomes, e-mails, CPF/CNPJ e senhas utilizados são dados fictícios de demonstração. |
| Sessões | Em E2E07 o login é encaminhado à API real para isolar o teste da sessão; o limite do Nginx é exercitado separadamente em E2E04. |
| Acessibilidade | axe-core e navegação por teclado nos fluxos explicitados; não é a coleta de usabilidade com pessoas da métrica M6. |

## E2E01 — Responsividade e acessibilidade do login

**Relação:** RNF02/RNF03. **Implementação:** [auth.spec.js:4](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/fe69315/src/frontend/e2e/auth.spec.js#L4).

**Roteiro:** abrir o login em larguras de 1280, 768 e 360 px; conferir o título, ausência de rolagem horizontal e resultado do axe-core nas regras WCAG 2 A/AA e 2.1 AA.

**Esperado:** formulário visível e nenhuma violação automatizada nas verificações executadas. **Obtido:** cenário aprovado nos três tamanhos; as capturas seguintes pertencem à mesma execução.


[![Tela de login em 1280 pixels na execução de sistema](../assets/testes/sistema-fe69315/login-1280.png){ loading=lazy width="1280" height="900" }](../assets/testes/sistema-fe69315/login-1280.png)

*Figura S2 — Login em largura de desktop. Fonte: [artefato da execução no GitHub Actions](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/actions/runs/44835433519/artifacts/14678950521), commit fe69315. Clique na imagem para ampliar.*



[![Tela de login em 768 pixels na execução de sistema](../assets/testes/sistema-fe69315/login-768.png){ loading=lazy width="768" height="900" }](../assets/testes/sistema-fe69315/login-768.png)

*Figura S3 — Login em largura de tablet. Fonte: [artefato da execução no GitHub Actions](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/actions/runs/44835433519/artifacts/14678950521), commit fe69315. Clique na imagem para ampliar.*



[![Tela de login em 360 pixels na execução de sistema](../assets/testes/sistema-fe69315/login-360.png){ loading=lazy width="360" height="900" }](../assets/testes/sistema-fe69315/login-360.png)

*Figura S4 — Login em largura de celular. Fonte: [artefato da execução no GitHub Actions](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/actions/runs/44835433519/artifacts/14678950521), commit fe69315. Clique na imagem para ampliar.*


## E2E02 — Cadastro acessível pelo teclado

**Relação:** acesso ao CT01 e RNF03. **Implementação:** [auth.spec.js:20](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/fe69315/src/frontend/e2e/auth.spec.js#L20).

**Roteiro:** em 360 px, focar Criar conta, pressionar Enter, escolher Continuar como voluntário pelo teclado e verificar a rota de cadastro; executar axe-core e voltar ao login.

**Esperado:** navegação alcança o cadastro sem mouse e retorna ao login; nenhuma violação automatizada no recorte verificado. **Obtido:** aprovado. Este caso valida o acesso; a criação efetiva da conta está em E2E06.


[![Caso de navegação pelo teclado aprovado no relatório Playwright](../assets/testes/sistema-fe69315/e2e-02-relatorio.png){ loading=lazy width="1280" height="1000" }](../assets/testes/sistema-fe69315/e2e-02-relatorio.png)

*Figura S5 — Resultado e passos registrados do E2E02. Fonte: [artefato da execução no GitHub Actions](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/actions/runs/44835433519/artifacts/14678950521), commit fe69315. Clique na imagem para ampliar.*


## E2E03 — Acesso, erros e três perfis

**Relação:** CT06, RF04 e RNF05. **Implementação:** [auth.spec.js:37](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/fe69315/src/frontend/e2e/auth.spec.js#L37).

**Roteiro:** tentar acessar a área do voluntário sem sessão; enviar senha incorreta; autenticar voluntário, ONG e administrador; recarregar cada área; invalidar o token do voluntário e conferir o 401 global; sair das demais contas.

**Esperado:** redirecionamento ao login sem sessão, mensagem de credencial inválida, área correspondente ao perfil, restauração após recarga e remoção do token ao encerrar a sessão. **Obtido:** todas as verificações do cenário aprovadas.


[![Cenário dos três perfis e erros de sessão aprovado no Playwright](../assets/testes/sistema-fe69315/e2e-03-relatorio.png){ loading=lazy width="1280" height="1000" }](../assets/testes/sistema-fe69315/e2e-03-relatorio.png)

*Figura S6 — Execução registrada do E2E03. Fonte: [artefato da execução no GitHub Actions](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/actions/runs/44835433519/artifacts/14678950521), commit fe69315. Clique na imagem para ampliar.*


## E2E04 — Limite real de tentativas no proxy

**Relação:** RF04 e segurança da autenticação. **Implementação:** [auth.spec.js:83](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/fe69315/src/frontend/e2e/auth.spec.js#L83).

**Roteiro:** enviar tentativas inválidas ao login pelo Nginx, variando X-Forwarded-For, até obter 429 dentro do limite de 20 pedidos do teste; consultar a rota de saúde na sequência.

**Esperado:** antes do bloqueio, 401; ao atingir o limitador, 429; GET /api/v1/health continua com 200. **Obtido:** aprovado, com as asserções e requisições registradas no relatório.


[![Teste de limitação real do proxy aprovado, com as requisições no relatório](../assets/testes/sistema-fe69315/e2e-04-relatorio.png){ loading=lazy width="1280" height="1000" }](../assets/testes/sistema-fe69315/e2e-04-relatorio.png)

*Figura S7 — Execução registrada do E2E04. Fonte: [artefato da execução no GitHub Actions](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/actions/runs/44835433519/artifacts/14678950521), commit fe69315. Clique na imagem para ampliar.*


## E2E05 — Telefone e regras da senha no cadastro da ONG

**Relação:** validações de RF02, RNF02/RNF03. **Implementação:** [integracao.spec.js:68](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/fe69315/src/frontend/e2e/integracao.spec.js#L68).

**Roteiro:** digitar telefone maior que o permitido, conferir a máscara e o limite; substituir por telefone fixo; digitar senha e acompanhar cada requisito; inserir/remover espaço e executar axe-core.

**Esperado:** máscara correta para fixo/celular, máximo de 11 dígitos, checklist atualizado durante a digitação e nenhuma violação automatizada no formulário analisado. **Obtido:** aprovado. O envio completo do cadastro institucional está documentado na [PR #67](cadastros-perfis.md#cadastro-da-ong-pr-67).


[![Validação de máscara e checklist da senha aprovada no Playwright](../assets/testes/sistema-fe69315/e2e-05-relatorio.png){ loading=lazy width="1280" height="1000" }](../assets/testes/sistema-fe69315/e2e-05-relatorio.png)

*Figura S8 — Execução registrada do E2E05. Fonte: [artefato da execução no GitHub Actions](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/actions/runs/44835433519/artifacts/14678950521), commit fe69315. Clique na imagem para ampliar.*


## E2E06 — Cadastro, perfil, persistência e isolamento

**Relação:** CT01, CT06, RF01 e RF06. **Implementação:** [integracao.spec.js:90](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/fe69315/src/frontend/e2e/integracao.spec.js#L90).

**Roteiro:**

1. Preencher os dados fictícios do voluntário, consentimento, interesses e disponibilidade; enviar o cadastro e conferir HTTP 201 e sessão inicial.
2. Editar nome, telefone, cidade, biografia, interesses e carga semanal; salvar e recarregar.
3. Conferir a grade semanal e os dados retornados pela API; enviar atualização legada e dados inválidos para verificar preservação/rejeição.
4. Criar outro voluntário e tentar direcionar consulta/edição por parâmetro de ID; conferir que a identidade vem do JWT, a outra conta permanece inalterada e perfis indevidos são recusados.

**Esperado:** conta persistida, perfil atualizado após recarga, dados privados protegidos e isolamento entre titulares. **Obtido:** cenário aprovado, incluindo HTTP 201, validação de persistência e negativas 401/403/422 previstas no teste.


[![Primeira etapa do cadastro do voluntário preenchida com dados fictícios](../assets/testes/sistema-fe69315/cadastro-voluntario-dados.png){ loading=lazy width="1280" height="1258" }](../assets/testes/sistema-fe69315/cadastro-voluntario-dados.png)

*Figura S9 — Dados pessoais antes do envio do cadastro. Fonte: [artefato da execução no GitHub Actions](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/actions/runs/44835433519/artifacts/14678950521), commit fe69315. Clique na imagem para ampliar.*



[![Seleção de interesses no cadastro do voluntário](../assets/testes/sistema-fe69315/cadastro-voluntario-interesses.png){ loading=lazy width="1280" height="900" }](../assets/testes/sistema-fe69315/cadastro-voluntario-interesses.png)

*Figura S10 — Etapa de interesses do mesmo cadastro. Fonte: [artefato da execução no GitHub Actions](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/actions/runs/44835433519/artifacts/14678950521), commit fe69315. Clique na imagem para ampliar.*



[![Grade de disponibilidade e carga semanal do voluntário](../assets/testes/sistema-fe69315/cadastro-voluntario-disponibilidade.png){ loading=lazy width="1280" height="900" }](../assets/testes/sistema-fe69315/cadastro-voluntario-disponibilidade.png)

*Figura S11 — Etapa de disponibilidade antes da criação da conta. Fonte: [artefato da execução no GitHub Actions](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/actions/runs/44835433519/artifacts/14678950521), commit fe69315. Clique na imagem para ampliar.*



[![Perfil do voluntário após salvar as alterações pela API real](../assets/testes/sistema-fe69315/perfil-voluntario-salvo.png){ loading=lazy width="1280" height="1382" }](../assets/testes/sistema-fe69315/perfil-voluntario-salvo.png)

*Figura S12 — Resultado da edição do perfil persistido. Fonte: [artefato da execução no GitHub Actions](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/actions/runs/44835433519/artifacts/14678950521), commit fe69315. Clique na imagem para ampliar.*



[![Perfil do voluntário no celular após recarregar e conferir os dados](../assets/testes/sistema-fe69315/perfil-voluntario-celular.png){ loading=lazy width="360" height="922" }](../assets/testes/sistema-fe69315/perfil-voluntario-celular.png)

*Figura S13 — Perfil após recarga, em largura de celular. Fonte: [artefato da execução no GitHub Actions](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/actions/runs/44835433519/artifacts/14678950521), commit fe69315. Clique na imagem para ampliar.*


## E2E07 — Contas distintas em abas

**Relação:** RF04, RF06 e CT06; regressão da revisão de sessão. **Implementação:** [integracao.spec.js:190](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/fe69315/src/frontend/e2e/integracao.spec.js#L190).

**Roteiro:** criar duas contas; manter uma aba de login aberta antes de lembrar a primeira; entrar com a segunda sem persistência; recarregar e sair sem apagar a conta lembrada; abrir outra sessão persistente, editar o perfil da primeira e conferir a preservação da segunda; recarregar e sair das abas.

**Esperado:** cada aba mantém o próprio titular; o login temporário não remove a sessão lembrada de outra conta; editar um perfil não altera o outro. **Obtido:** aprovado, incluindo as novas asserções da correção fe69315.


[![Regressão de contas persistentes e temporárias em abas distintas aprovada](../assets/testes/sistema-fe69315/e2e-07-relatorio.png){ loading=lazy width="1280" height="1000" }](../assets/testes/sistema-fe69315/e2e-07-relatorio.png)

*Figura S14 — Execução registrada do E2E07, após a correção de sessão. Fonte: [artefato da execução no GitHub Actions](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/actions/runs/44835433519/artifacts/14678950521), commit fe69315. Clique na imagem para ampliar.*


## E2E08 — Publicação, validações e encontros

**Relação:** CT02 e validação de ocorrências de CT14; RF08 e RF14. **Implementação:** [integracao.spec.js:267](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/fe69315/src/frontend/e2e/integracao.spec.js#L267).

**Pré-condição:** ONG fictícia criada pela API administrativa; sessão emitida pela API real e revalidada em /auth/me.

**Roteiro:**

1. Abrir Publicar vaga e enviar vazio; verificar mensagem, aria-invalid, descrição acessível e foco no primeiro erro.
2. Preencher descrição e atividades, local maior que 200 caracteres, carga de 1,25 h e dois encontros.
3. Publicar, recarregar e abrir os detalhes; conferir local completo, carga decimal, quantidade de encontros e conversão UTC/Brasília.
4. Abrir um contexto de visitante e confirmar que a vaga permanece pública, sem botão de publicação.

**Esperado:** formulário inválido não publica; dados válidos são gravados no MySQL e exibidos após recarga, com os dois intervalos corretos. **Obtido:** aprovado. Edição com candidatura ativa e conflito entre candidaturas continuam fora deste cenário.


[![Formulário de publicação com mensagens e foco nos campos inválidos](../assets/testes/sistema-fe69315/vagas-erros-por-campo.png){ loading=lazy width="1280" height="1126" }](../assets/testes/sistema-fe69315/vagas-erros-por-campo.png)

*Figura S15 — Validação do formulário antes da publicação. Fonte: [artefato da execução no GitHub Actions](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/actions/runs/44835433519/artifacts/14678950521), commit fe69315. Clique na imagem para ampliar.*



[![Formulário com carga decimal e mais de um encontro](../assets/testes/sistema-fe69315/vagas-limites-e-encontros.png){ loading=lazy width="1280" height="1126" }](../assets/testes/sistema-fe69315/vagas-limites-e-encontros.png)

*Figura S16 — Dados válidos e múltiplos encontros antes do envio. Fonte: [artefato da execução no GitHub Actions](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/actions/runs/44835433519/artifacts/14678950521), commit fe69315. Clique na imagem para ampliar.*



[![Página da vaga publicada com dois encontros e carga de 1,25 hora](../assets/testes/sistema-fe69315/vaga-publicada.png){ loading=lazy width="1280" height="2120" }](../assets/testes/sistema-fe69315/vaga-publicada.png)

*Figura S17 — Vaga persistida e consultada após recarga. Fonte: [artefato da execução no GitHub Actions](https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/actions/runs/44835433519/artifacts/14678950521), commit fe69315. Clique na imagem para ampliar.*

## Relação com a implementação atual

Os oito cenários acima pertencem à #88 e permanecem úteis para acompanhar os reparos de sessão e mídia. O redesign foi integrado pela #97. Os testes da candidatura, agenda, busca avançada e moderação que chegaram depois são descritos na [execução da developer](#execucao-da-developer) e na [galeria de PRs](evidencias-prs.md).
