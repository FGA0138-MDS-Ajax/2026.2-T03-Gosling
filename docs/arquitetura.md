**Gosling - VolunJá**

# Documento de Arquitetura

**Versão 0.4**

Arquivos de referência: [PDF](documento%20de%20arquitetura.pdf) · [Word](documento%20de%20arquitetura.docx).

Revisão de **02/12/2026**, baseada na [developer em `0e6deea`][snapshot-atual]. O documento descreve os componentes em uso, os contratos de candidatura e agenda, o tratamento de documentos e a implantação de referência. O estado dos requisitos está na [Visão do Produto e do Projeto, versão 0.5](visão.md).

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

| **Data** | **Versão** | **Descrição** | **Autor(es)** |
|----|----|----|----|
| 17/09/2026 | 0.0 | Criação da estrutura inicial dos documentos de visão e arquitetura | Cauã Henrique Moura Rodrigues |
| 05/10/2026 | 0.1 | Elaboração do documento conforme o *template* da disciplina: representação arquitetural, metas e restrições, visões de uso, lógica, estrutural e de implantação, restrições adicionais, referências e padrões de codificação (Apêndice A) | Equipe Gosling |
| 06/10/2026 | 0.2 | Reestruturação conforme o *template* da disciplina: implantação simplificada em contêineres Docker, publicada por túnel da Cloudflare; síntese das tecnologias e dos recursos da API; remoção do glossário, das enumerações e do quadro de ambientes; figuras refeitas no Figma | Equipe Gosling |
| 18/10/2026 | 0.3 | Inclusão de RF26 e RF27: calendário, validação transacional de conflitos, ocorrências de vagas, contrato da API e permissões; roteiro de atualização das figuras no Figma. | Equipe Gosling |
| 02/12/2026 | 0.4 | Contratos e diagramas atualizados a partir da implementação integrada, incluindo vagas, candidatura, triagem, agenda, indicadores e moderação. | Equipe Gosling |

Fonte — Histórico do projeto e da PR #95.

## 1 INTRODUÇÃO

### 1.1 Propósito

Este documento descreve a arquitetura do sistema **VolunJá**, desenvolvido pelo grupo Gosling na disciplina de Métodos de Desenvolvimento de Software (MDS), edição do segundo semestre de 2026, a fim de fornecer uma visão abrangente do sistema para desenvolvedores, testadores e demais interessados em aspectos relacionados às tecnologias e interfaces do incremento integrado.

O documento registra as decisões arquiteturais da equipe e as justifica a partir do Documento de Visão do Produto e do Projeto. A arquitetura é apresentada por meio de visões complementares — de uso, de organização lógica, estrutural e de implantação —, inspiradas no modelo de visões arquiteturais proposto por Kruchten (1995) e representadas com a Linguagem de Modelagem Unificada — UML (Object Management Group, 2017).

Trata-se de um artefato vivo: ele é atualizado sempre que uma decisão arquitetural for revista ao longo das sprints, e cada revisão é registrada no Histórico de Revisões (Tabela 2). Na apresentação do documento, nas referências e nas citações, seguem-se as normas da Associação Brasileira de Normas Técnicas (2011, 2018, 2023): NBR 14724, NBR 6023 e NBR 10520, respectivamente.

### 1.2 Escopo

O [Documento de Visão](visão.md), doravante **DV**, define os perfis, os cenários e os requisitos RF01 a RF27 e RNF01 a RNF07. O VolunJá reúne três jornadas principais.

- Voluntários usam o catálogo público e, após entrar, salvam vagas, se candidatam com documentos, consultam o comprovante e a agenda e acompanham o resultado.
- ONGs e projetos sociais gerenciam perfis e anúncios, recebem inscrições, fazem a triagem, validam horas e podem denunciar voluntários de suas vagas.
- Administradores gerenciam cadastros, analisam denúncias, aplicam decisões e julgam recursos. A homologação administrativa completa (RF24) e a recuperação de senha por e-mail (RF05) permanecem no backlog.

As Figuras 1 a 8 representam a arquitetura no commit de referência. Os contratos resumidos estão na seção 2.5.2. [Aplicação FastAPI][app-atual] · [API e execução no repositório][readme-atual]

## 2 REPRESENTAÇÃO ARQUITETURAL

### 2.1 Definições

Um estilo arquitetural define os tipos de componentes e de conectores de um sistema e as restrições sobre como eles podem ser combinados (Bass; Clements; Kazman, 2021). O sistema seguirá uma **arquitetura cliente-servidor em camadas**, composta por um *front-end* do tipo SPA (*Single Page Application*), desenvolvido em JavaScript com a biblioteca React, e por um *back-end* que expõe uma API (*Application Programming Interface*) no estilo REST (Fielding, 2000), desenvolvido em Python com o *framework* FastAPI. Os dados são armazenados em um banco de dados relacional MySQL.

Na organização em camadas, cada camada oferece serviços à camada superior e depende apenas da camada inferior, o que isola o impacto das mudanças e facilita os testes (Sommerville, 2018). O *back-end* é estruturado como um **monólito modular**: uma única aplicação implantável, dividida internamente em módulos de domínio — autenticação, usuários, vagas, candidaturas, documentos, comprovantes, notificações e moderação —, cada um organizado nas camadas de API, de negócio e de persistência.

### 2.2 Justificativa da escolha

Como recomendam Pressman e Maxim (2016), a escolha do estilo arquitetural partiu da análise de alternativas à luz dos requisitos e das restrições do projeto. Os elementos do Documento de Visão listados a seguir funcionam como condicionantes da arquitetura:

1. **natureza do produto** (DV, seção 1.1.3 e Quadro 2): o VolunJá é uma aplicação web usada por perfis distintos — voluntários, organizações e administradores — que compartilham um catálogo único de vagas. Centralizar os dados e as regras em um servidor, acessado por clientes leves no navegador, é a forma natural de atender a esse cenário;

2. **foco na experiência do usuário (UX)** (DV, Quadro 1, objetivo específico 6 e requisitos RNF01 a RNF03): uma SPA em React oferece navegação fluida, retorno imediato nos filtros de busca e componentes de interface reutilizáveis, o que favorece a consistência e a acessibilidade. Como o *front-end* é desacoplado, ele pode ser ajustado após cada teste de usabilidade (métrica M6) sem alterar o *back-end*;

3. **tecnologias definidas pela equipe** (DV, Quadro 5): JavaScript com React no *front-end*, Python no *back-end* e MySQL como banco de dados. Entre os *frameworks* Python, o FastAPI foi escolhido por gerar automaticamente a documentação no padrão OpenAPI (OpenAPI Initiative, 2021), que serve de contrato entre *front-end* e *back-end*, por validar os dados de entrada com Pydantic, por oferecer injeção de dependências para autenticação e testes e por apresentar curva de aprendizado reduzida;

4. **equipe, prazo e riscos** (DV, seção 2.1, Tabela 3 e Quadro 8): quatro integrantes e seis sprints de desenvolvimento (Sprints 6 a 11). Um monólito evita a complexidade operacional de sistemas distribuídos, o que mitiga os riscos R2 (inexperiência com as tecnologias) e R3 (escopo grande demais), enquanto a divisão em módulos permite que os integrantes trabalhem em paralelo sobre cenários diferentes;

5. **processo e qualidade** (DV, seções 3.2 e 3.3 e Quadro 12): as práticas do XP (*Extreme Programming*) adotadas, como a integração contínua e os testes automatizados, e a meta de cobertura de testes da métrica M4 (no mínimo 80%) exigem código testável. A separação em camadas, com dependências injetadas, permite testar as regras de negócio isoladamente;

6. **perfis e segurança** (DV, Tabela 4, e requisitos RNF04 e RNF05): o controle de acesso por perfil precisa ser garantido em um único ponto confiável. Na arquitetura cliente-servidor, toda verificação de permissão ocorre no *back-end*, e o *front-end* apenas oculta as opções não permitidas.

O Quadro 1 resume as alternativas de estilo arquitetural avaliadas pela equipe e o motivo da decisão.

**Quadro 1 –** Alternativas de estilo arquitetural avaliadas

| **Alternativa** | **Vantagens** | **Desvantagens no contexto do VolunJá** | **Decisão** |
|----|----|----|----|
| **Monólito com renderização no servidor (padrão MVC, *Model-View-Controller*, com páginas geradas no *back-end*)** | Um único projeto e implantação simples. | Acopla interface e regras de negócio; limita a interatividade exigida pelo foco em UX; não aproveita o React definido no DV (Quadro 5). | Descartada |
| **Microsserviços** | Escalabilidade e implantação independentes por serviço. | Complexidade de rede, implantação e monitoramento desproporcional a quatro integrantes e seis sprints; agrava os riscos R2 e R3. | Descartada |
| ***Back-end* como serviço (BaaS), por exemplo, Firebase** | Infraestrutura gerenciada e autenticação pronta. | Regras de negócio e de autorização dispersas no cliente; dependência de fornecedor; não utiliza o Python definido no DV. | Descartada |
| **Cliente-servidor em camadas: SPA em React e API REST em FastAPI (monólito modular)** | Separação de responsabilidades; trabalho paralelo entre *front-end* e *back-end*; contrato OpenAPI; testabilidade; implantação única. | Duas bases de código (*front-end* e *back-end*) e necessidade de configurar o *proxy* reverso. | **Adotada** |

Fonte — Elaborado pela equipe Gosling (2026).

### 2.3 Detalhamento

O VolunJá usa uma SPA React que chama uma API FastAPI de mesma origem por meio do Nginx. A API é um monólito modular. Rotas e schemas definem os contratos HTTP. Serviços aplicam regras de negócio, e SQLAlchemy mantém o acesso ao MySQL por consultas e modelos de domínio. Migrações do Alembic versionam o esquema.

**Figura 1 –** Camadas da aplicação

[![Navegador e Nginx ligam a SPA às camadas de API, negócio, persistência e dados.](assets/arquitetura/figura1%20arquitetura.png)](assets/arquitetura/figura1%20arquitetura.png)

Fonte — `app.main`, `compose.yml` e configuração do Nginx. [Código do incremento][snapshot-atual]

**Quadro 2 –** Tecnologias em uso

| **Elemento** | **Tecnologia** | **Aplicação** |
| --- | --- | --- |
| SPA | React 19, React Router, Vite e Axios | Rotas, sessão, formulários e chamadas à API. |
| Servidor web | Nginx | SPA, encaminhamento de `/api/`, limites de requisição e cabeçalhos. |
| API | Python 3.12, FastAPI, Pydantic v2 e Uvicorn | HTTP, dependências, validação e OpenAPI. |
| Persistência | SQLAlchemy, PyMySQL, MySQL 8.4 e Alembic | Dados relacionais, transações e migrações. |
| Arquivos | Volume persistente, Pillow e ReportLab | Imagens, modelos de termo, anexos privados e comprovante em PDF. |
| Autenticação | PyJWT e Argon2 (pwdlib) | Sessão autenticada e verificação de senhas. |
| Notificação | Registros MySQL, SMTP opcional e BackgroundTasks | Avisos internos e e-mail de nova candidatura para a instituição. |
| Execução e validação | Docker Compose e GitHub Actions | Ambientes do produto, lint, build e testes em MySQL e navegador. |

Fonte — Dependências e composição versionadas. [API][dependencias-api] · [Frontend][dependencias-front] · [Compose][compose]

A candidatura abre uma transação e serializa a mudança para o voluntário e para a vaga. A regra de sobreposição usa `inicio_existente < fim_novo` e `fim_existente > inicio_novo` em todas as ocorrências. O intervalo é semiaberto: dois encontros podem encostar no horário de término. Só candidaturas `PENDENTE` ou `ACEITA` bloqueiam a agenda. O encerramento das inscrições preserva os compromissos ativos. [Serviço de candidaturas][candidaturas] · [Testes de atomicidade][atomicidade]

**Figura 2 –** Sequência da candidatura

[![A SPA envia a inscrição, a API valida perfil e horários e retorna conflito ou confirma a candidatura após o commit.](assets/arquitetura/figura2%20sequencia%20candidatura.png)](assets/arquitetura/figura2%20sequencia%20candidatura.png)

Fonte — `candidaturas/router.py`, `service.py` e `repository.py`. [Módulo][candidaturas]

**Quadro 3 –** Responsabilidades e limites das camadas

| **Camada** | **Responsabilidade** |
| --- | --- |
| Cliente | A SPA organiza a navegação por perfil, apresenta mensagens/erros e usa Axios para a API REST. A validação no cliente fornece retorno imediato; regras e permissões são verificadas no servidor. |
| Entrada HTTP | Nginx encaminha a API e serve o build da SPA. FastAPI injeta contexto de usuário e sessão de banco, valida contratos e devolve respostas JSON ou arquivos. |
| Negócio | Serviços coordenam transações, regras de agenda, disponibilidade, catálogo, triagem, capacidade e moderação. |
| Persistência | Repositórios e consultas de domínio usam a sessão SQLAlchemy. MySQL aplica chaves e unicidade. Os serviços também coordenam gravações no banco e nos volumes. |
| Arquivos públicos e privados | Métodos separados para servir mídia pública vinculada, modelos disponibilizados pela vaga e anexos de candidatura com autorização. Anexos PDF/JPG/PNG têm até 5 MiB por arquivo. |
| Avisos | Nova candidatura persiste o aviso à organização na mesma transação. Após o commit, o servidor agenda o e-mail quando há SMTP configurado. Outras notificações incluem triagem, moderação e validação de horas. |

Fonte — Código da API e testes de integração. [Módulo de candidaturas][candidaturas] · [Avisos e CI da PR #113][pr113]

Em caso de conflito, a API responde com HTTP 409, código de negócio e os encontros conflitantes; a interface oferece a agenda. A restrição única de voluntário e vaga protege o registro também no banco. Se a persistência falhar, a transação reverte e o serviço remove os arquivos criados naquela tentativa. Em caso de sucesso, o código do comprovante é devolvido com a candidatura. O PDF é gerado sob demanda pelo endpoint do titular. [Testes de atomicidade][atomicidade]

### 2.4 Metas e restrições arquiteturais

O Quadro 4 mantém as metas de projeto e o modo previsto de verificação. Cada item recebe um identificador (MR) para que possa ser rastreado nos critérios de aceitação e nos testes (DV, seção 6).

**Quadro 4 –** Metas e restrições arquiteturais

| **ID** | **Meta ou restrição** | **Justificativa** | **Verificação** |
|----|----|----|----|
| **MR01** | O *back-end* deve ser desenvolvido em Python 3.12 ou superior com FastAPI; o *front-end*, em JavaScript com React; e o banco de dados deve ser o MySQL 8.4. | Tecnologias definidas pela equipe (DV, Quadro 5) e conhecidas pelos integrantes, em coerência com a mitigação do risco R2 (DV, Quadro 8). | Revisão de código; dependências declaradas nos arquivos do projeto. |
| **MR02** | A API deve seguir o estilo REST, com JSON, prefixo de versão /api/v1 e documentação OpenAPI gerada automaticamente. | Contrato único entre *front-end* e *back-end*, que permite desenvolvê-los em paralelo. | OpenAPI na documentação da API local (`/docs` na porta 8000). Testes de integração no CI. |
| **MR03** | 95% das buscas de vagas com filtros (RF13) devem responder em até 2 segundos, com até 10.000 vagas cadastradas; o ensaio previsto considera páginas de 20 itens. | Desempenho da busca (RNF06): a busca é a principal tarefa do voluntário (métrica M6). | Medição de latência da API sob carga em massa representativa. Ensaio ainda pendente. |
| **MR04** | O código deve seguir os padrões de codificação do Apêndice A. | Manutenibilidade (RNF07): o DV remete os padrões de código a este documento. | Ruff e Oxlint no CI. Reviews registrados no acompanhamento da inspeção. |
| **MR05** | A cobertura de testes do *back-end* deve ser de, no mínimo, 80%. | Métrica M4 (DV, Quadro 12) e conceito de pronto (DV, seção 3.3). | Relatório do pytest-cov a cada *pull request*. |
| **MR06** | Toda operação que altera dados ou acessa dados pessoais de usuário logado deve exigir autenticação por JWT e autorização por perfil e por propriedade do recurso. | Segurança dos dados e controle de acesso por perfil (RNF04 e RNF05; DV, Tabela 4). | Caso de teste CT06 (DV, Tabela 7) e testes de integração por perfil. |
| **MR07** | A interface deve ser responsiva a partir de 360 px de largura e atender às diretrizes WCAG 2.1 no nível AA. | Responsividade e acessibilidade (RNF02 e RNF03) e foco em UX (DV, Quadro 1). | Playwright em celular, tablet e desktop e verificações axe-core no recorte dos cenários automatizados. |
| **MR08** | A aplicação deve ser executável em contêineres Docker, com a mesma composição em qualquer máquina da equipe. | Evita diferenças de configuração entre as máquinas dos integrantes e simplifica a preparação do ambiente na Sprint 5 (DV, Tabela 3). | O comando docker compose up inicia o sistema completo. |
| **MR09** | Os documentos das candidaturas devem ser arquivos PDF, JPG ou PNG de até 5 MB cada. | Segurança dos dados (RNF04): reduz o risco de arquivos maliciosos e o uso excessivo de disco. | Testes de envio com tipos e tamanhos inválidos. |
| MR10 | A verificação de conflitos e o registro da candidatura devem ser atômicos por voluntário, inclusive sob requisições simultâneas. | RF27 e RN01 a RN05 do DV. | Testes CT09 a CT12 e CT14 do DV; apenas uma candidatura sobreposta pode ser confirmada. |

Fonte — Elaborado pela equipe Gosling (2026).

Também são de interesse dos desenvolvedores a política de *branches*, a convenção de mensagens de *commit* e as regras de revisão de código, descritas no Apêndice A, junto com os padrões de codificação.

### 2.5 Visões

#### 2.5.1 Visão de uso

O catálogo e os perfis institucionais públicos atendem visitantes. A candidatura começa nos detalhes da vaga e pode exigir anexos. Uma inscrição pendente ou aceita aparece na agenda. A instituição titular vê a candidatura na triagem, com o perfil e a lista de anexos autorizados. Depois do aceite, os dois lados consultam os contatos reservados. [Visão do Produto](visão.md#42-perfis) · [PR #122][pr122]

**Figura 3 –** Casos de uso por perfil

[![Visão de uso de visitantes, voluntários, organizações e administradores.](assets/arquitetura/figura3%20casos%20de%20uso.png)](assets/arquitetura/figura3%20casos%20de%20uso.png)

Fonte — Rotas e perfis do aplicativo. [Código do incremento][snapshot-atual]

**Quadro 5 –** Requisitos que afetam os componentes

| **Requisitos** | **Impacto** |
| --- | --- |
| RNF01–RNF03 | Componentes web reutilizáveis e validações de interface. As evidências incluem axe-core, teclado e a observação CT07 com participante. |
| RNF04–RNF05 | JWT, autorização de perfil e de titularidade, contratos públicos e privados separados. |
| RF13, RNF06 | Filtros e ordenação no servidor, paginação e localização estruturada. Meta de latência em MR03. |
| RF17, RF22 | Anexos no volume privado, com metadados no MySQL, e comprovante por candidatura. |
| RF20, RF25 | Avisos persistidos por conta, análise administrativa de denúncias e recursos. |
| RF26, RF27 | Agenda derivada de ocorrências, validação transacional de conflitos e proteção na edição. |

Fonte — Implementação integrada e [matriz de testes](testes.md#rastreabilidade-do-roteiro-ct01-a-ct14).

**Figura 4 –** Atividade de candidatura e triagem

[![A inscrição confirmada segue para triagem. Aceitar libera contatos; recusar ou cancelar libera horário.](assets/arquitetura/figura4%20atividades%20candidatura.png)](assets/arquitetura/figura4%20atividades%20candidatura.png)

Fonte — Candidaturas e rotas de gestão. [Módulo][candidaturas]

O aceite é serializado por vaga e respeita a capacidade. Uma candidatura pendente ocupa a agenda, enquanto somente uma aceita ocupa capacidade. A recusa ou o cancelamento liberam horários. A organização valida horas somente para um encontro encerrado da própria vaga e uma candidatura aceita. As horas validadas permanecem no histórico se o voluntário cancelar mais tarde. [Candidaturas e indicadores][readme-indicadores]

#### 2.5.2 Visão de organização lógica

**Quadro 6 –** Módulos da aplicação

| **Módulo** | **Responsabilidade** |
| --- | --- |
| SPA · `pages` e `components` | Páginas por perfil, busca, formulários, agenda, candidaturas e painéis. |
| SPA · `contexts`, `hooks` e `services` | Sessão por aba, restauração, estado compartilhado e cliente HTTP. |
| `core` e `dependencies.py` | Configuração, banco, data/hora, erros, autenticação, mídia e limpeza de uploads. |
| `auth`, `usuarios` e `admin` | Identidade, senha, perfis, cadastro institucional por CPF/CNPJ e operações administrativas. |
| `vagas`, `organizacoes`, `causas`, `localizacao` e `midias` | Catálogo, busca, endereços, gestão, rascunhos, perfis, fotos e modelos de documentos. |
| `favoritos` | Salvos persistidos na conta, com importação opcional do navegador. |
| `candidaturas` | Registro transacional, documentos, agenda, comprovante, triagem, cancelamento e acesso aos contatos. |
| `notificacoes` | Avisos com estado de leitura por titular e integração opcional de e-mail. |
| `indicadores` | Capacidade, participação validada, dados de painéis e recomendações. |
| `moderacao` | Denúncias de vagas e contas, decisões, bloqueio e recursos. |

Fonte — Estrutura do repositório e routers montados em `app.main`. [Aplicação FastAPI][app-atual]

A agenda em `GET /voluntarios/me/calendario` recebe `inicio` e `fim` em datas de Brasília e usa a identidade da sessão. A resposta reúne os encontros sobrepostos ao intervalo consultado, com dados da vaga, organização, situação e horários em UTC. A interface exibe o horário de Brasília. O dia vazio é representado pela interface quando a consulta retorna lista vazia. A resposta é privada e usa `Cache-Control: no-store`. [Testes de agenda][agenda]

**Quadro 7 –** Contratos REST em uso (prefixo `/api/v1`)

| **Recurso** | **Rotas representativas** | **Acesso** |
| --- | --- | --- |
| Identidade | `POST /auth/login`, `GET /auth/me`, `PUT /auth/senha`, `POST /admin/login` | Login público. Sessão autenticada para `/me`. Senha pelo perfil do voluntário. |
| Cadastros e perfis | `POST /voluntarios`, `POST /organizacoes`, `POST /projetos-sociais`, `GET /organizacoes/{id}`, `GET /voluntarios/me` | Cadastro e perfil público institucionais conforme visibilidade. Dados pessoais do titular. |
| Vagas | `GET /vagas`, `GET /vagas/{id}`, `GET /organizacoes/me/vagas`, `POST /vagas`, `PUT /vagas/{id}` | Catálogo público, gestão pela organização titular. |
| Rascunhos | `POST /vagas/rascunhos`, `PATCH /vagas/rascunhos/{id}`, `POST /vagas/rascunhos/{id}/publicar` | Organização titular. A atualização compara a versão do rascunho. |
| Candidaturas e agenda | `POST /vagas/{id}/candidaturas`, `GET /voluntarios/me/candidaturas`, `GET /voluntarios/me/calendario`, `POST /candidaturas/{id}/cancelamento` | Voluntário titular. |
| Triagem | `GET /vagas/{id}/candidaturas`, `PUT /candidaturas/{id}/situacao`, `POST /candidaturas/{id}/participacoes` | Organização titular da vaga. |
| Documentos e comprovante | `GET /candidaturas/{id}/documentos/{documento_id}`, `GET /candidaturas/{id}/comprovante` | Documento para o voluntário e a instituição titular. Comprovante para o voluntário titular. |
| Favoritos, avisos e indicadores | `GET /voluntarios/me/vagas-salvas`, `GET /notificacoes/me`, `GET /indicadores/publicos` | Titular da sessão para dados particulares. Agregados públicos no catálogo. |
| Denúncias e recursos | `POST /vagas/{id}/denuncias`, `POST /candidaturas/{id}/denuncias`, `GET /admin/denuncias`, `GET /admin/recursos` | Autenticados na vaga, titular na triagem e administradores na análise. Portal restrito para a instituição recorrer. |

Fonte — Contratos da API e documentação técnica. [Código][app-atual] · [README][readme-atual]

**Figura 5 –** Organização em pacotes

[![Pacotes da SPA, routers FastAPI, módulos de domínio e suporte a persistência.](assets/arquitetura/figura5%20pacotes.png)](assets/arquitetura/figura5%20pacotes.png)

Fonte — Estrutura de `src/frontend/src` e `src/backend/app`. [Código do incremento][snapshot-atual]

#### 2.5.3 Visão estrutural

A SPA se conecta à API REST. O backend compartilha SQL e um volume de uploads entre os módulos. A separação entre contratos públicos e privados permite divulgar as informações institucionais e os locais da atividade sem expor CPF, residência do voluntário ou contato reservado.

**Figura 6 –** Componentes e interfaces

[![Componentes da web, API, banco, volume de arquivos e SMTP opcional ligados por suas interfaces.](assets/arquitetura/figura6%20componentes.png)](assets/arquitetura/figura6%20componentes.png)

Fonte — Docker Compose e código da aplicação. [Compose][compose] · [FastAPI][app-atual]

O SQLAlchemy mapeia `Usuario` com tabelas de especialização para voluntário e organização. Uma organização é ONG ou projeto social e pode possuir muitas vagas. Uma vaga tem ocorrências de início e fim e admite os estados `RASCUNHO`, `ABERTA`, `ENCERRADA` e `SUSPENSA`. Uma candidatura possui estado `PENDENTE`, `ACEITA`, `RECUSADA` ou `CANCELADA`.

`Candidatura` relaciona voluntário e vaga por um par único. A vaga registra a especificação dos documentos exigidos. `DocumentoCandidatura` guarda os metadados e a referência ao arquivo enviado. `ParticipacaoValidada` registra as horas por candidatura e ocorrência. `VagaSalva` guarda os favoritos do titular. As causas vinculam perfis e vagas; a disponibilidade do perfil é utilizada nas recomendações. O compromisso agendado deriva da candidatura e da ocorrência. [Modelos e migrações][migracoes]

**Figura 7 –** Entidades do domínio da candidatura

[![Relações de usuário, organização, voluntário, vaga, ocorrência, candidatura, anexo, favorito e horas validadas.](assets/arquitetura/figura7%20classes.png)](assets/arquitetura/figura7%20classes.png)

Fonte — Modelos SQLAlchemy e migrações. [Esquema versionado][migracoes]

### 2.6 Visão de implantação

O `compose.yml` provisiona `web` (Nginx), `api` (FastAPI/Uvicorn) e `db` (MySQL 8.4). Nginx e API têm portas locais no host. MySQL fica na rede interna do Docker. A API executa `alembic upgrade head` na inicialização, e a migração de referência é `0018_moderacao_voluntarios`. Os volumes `mysql_data` e `media_data` persistem dados e arquivos. A documentação do GitHub Pages é publicada pelo workflow da branch `docs`. [Compose][compose] · [Migrações][migracoes] · [Workflow do Pages][pages]

**Figura 8 –** Implantação de referência

[![Implantação com contêineres web, API e MySQL, volumes, SMTP opcional e documentação no GitHub Pages.](assets/arquitetura/figura8%20implantacao.png)](assets/arquitetura/figura8%20implantacao.png)

Fonte — Arquivos de infraestrutura versionados. [Compose][compose] · [Nginx][nginx]

O túnel Cloudflare aparece no planejamento como opção de exposição externa, configurada fora do Compose. SMTP também depende da configuração do ambiente. O desenho comprova a composição versionada e usada no CI. A operação pública depende do ambiente de hospedagem. [README][readme-atual]

O [workflow de integração][workflow] roda Ruff, migrações e pytest com MySQL 8.4. Em paralelo, valida lint, testes e build do frontend. O job de sistema usa Playwright/Chromium com a aplicação em Docker Compose e arquiva o relatório e as capturas. O CI de 02/12 aprovou **801 testes de backend, 330 de frontend e 21 de navegador**. [Execução do merge][ci-atual]

### 2.7 Restrições adicionais

A API autoriza pelo perfil autenticado e pela titularidade do recurso. Os contratos públicos preservam contato reservado, CPF, residência e dados de acesso. A organização titular e o próprio voluntário podem baixar os documentos que pertencem à candidatura. A administração verifica denúncias em rotas próprias. [Testes de triagem][triagem]

No cliente, a sessão por aba permite manter contas distintas. A troca de senha do voluntário incrementa a versão da sessão e exige nova autenticação. Nginx limita tentativas de login, de troca e de acesso institucional a recursos de moderação. As respostas de sessão, agenda e anexos privados usam cabeçalhos que evitam cache. [Nginx][nginx] · [Aplicação FastAPI][app-atual]

Novos cadastros institucionais recebem aprovação automática. O fluxo administrativo completo de homologação continua previsto no RF24. A moderação usa decisões registradas, suspensão e análise de recurso. O acesso institucional restrito permite consultar a própria decisão e enviar recurso. [README][readme-atual] · [PR #122][pr122]

**Quadro 8 –** Evidência de qualidade

| **Qualidade** | **Mecanismo ou dado observado** |
| --- | --- |
| Usabilidade | Busca e candidatura concluídas sem instruções em 67,15 s por um participante. [CT07](testes/usabilidade.md) |
| Responsividade e acessibilidade | Playwright e axe-core em cenários selecionados, incluindo login em 360, 768 e 1280 px e estados de erro/carregamento. [Sistema](testes/sistema.md#execucao-da-developer) |
| Segurança | JWT com expiração, hash Argon2, autorização por perfil e propriedade, validação dos anexos e limites do proxy. [Nginx][nginx] · [Matriz CT01–CT14](testes.md#rastreabilidade-do-roteiro-ct01-a-ct14) |
| Consistência | Transações, restrições no banco, rollback e cenários concorrentes no MySQL. [Testes de atomicidade][atomicidade] |
| Desempenho | Catálogo paginado e e-mail agendado após a confirmação da inscrição. MR03 permanece sem ensaio de carga. |
| Manutenibilidade e portabilidade | Imagens Docker, esquema versionado, Ruff/Oxlint e cobertura de linhas do backend de 94,98% no CI. [CI][ci-atual] |

Fonte — Código e evidências do incremento em 02/12.

**Quadro 9 –** Matriz de permissões do incremento

| **Funcionalidade** | **Visitante** | **Voluntário** | **Organização** | **Administrador** |
| --- | --- | --- | --- | --- |
| Catálogo e perfis públicos | Sim | Sim | Sim | Sim |
| Cadastro | Sim | — | — | Gestão de cadastros |
| Perfil da conta | — | Próprio | Próprio | — |
| Publicação e gestão | — | — | Próprias vagas | — |
| Candidatura, histórico, favoritos e agenda | — | Próprios | — | — |
| Triagem e validação de horas | — | — | Próprias vagas | — |
| Documentos de candidatura | — | Próprios | Próprias vagas | — |
| Contato reservado após aceite | — | Da vaga | Do candidato | — |
| Denúncia | — | Vaga | Vaga e candidatos das próprias vagas | Análise |
| Decisão e recurso | — | Recurso próprio | Recurso próprio | Decisão e análise |

Fonte — Dependências e rotas da aplicação. [Código da API][app-atual]

## REFERÊNCIAS

ASSOCIAÇÃO BRASILEIRA DE NORMAS TÉCNICAS. **NBR 14724**: informação e documentação: trabalhos acadêmicos: apresentação. Rio de Janeiro: ABNT, 2011.

ASSOCIAÇÃO BRASILEIRA DE NORMAS TÉCNICAS. **NBR 6023**: informação e documentação: referências: elaboração. Rio de Janeiro: ABNT, 2018.

ASSOCIAÇÃO BRASILEIRA DE NORMAS TÉCNICAS. **NBR 10520**: informação e documentação: citações em documentos: apresentação. Rio de Janeiro: ABNT, 2023.

BASS, Len; CLEMENTS, Paul; KAZMAN, Rick. **Software architecture in practice**. 4. ed. Boston: Addison-Wesley, 2021.

BRASIL. **Lei nº 13.709, de 14 de agosto de 2018**. Lei Geral de Proteção de Dados Pessoais (LGPD). Brasília, DF: Presidência da República, 2018. Disponível em: <https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm>. Acesso em: 5 out. 2026.

CLOUDFLARE. **Cloudflare Tunnel**. \[S. l.\]: Cloudflare, 2026. Disponível em: <https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/>. Acesso em: 6 out. 2026.

CONVENTIONAL COMMITS. **Conventional Commits 1.0.0**. \[S. l.\], 2019. Disponível em: <https://www.conventionalcommits.org/pt-br/v1.0.0/>. Acesso em: 5 out. 2026.

DOCKER. **Docker documentation**. \[S. l.\]: Docker Inc., 2026. Disponível em: <https://docs.docker.com/>. Acesso em: 5 out. 2026.

FASTAPI. **FastAPI documentation**. \[S. l.\], 2026. Disponível em: <https://fastapi.tiangolo.com/>. Acesso em: 5 out. 2026.

FIELDING, Roy Thomas. **Architectural styles and the design of network-based software architectures**. 2000. Tese (Doutorado em Information and Computer Science) – University of California, Irvine, 2000.

FOWLER, Martin. **Patterns of enterprise application architecture**. Boston: Addison-Wesley, 2002.

GRUPO GOSLING. **VolunJá**: visão do produto e do projeto. Versão 0.5. Brasília, 2026. Documento da disciplina Métodos de Desenvolvimento de Software.

INTERNATIONAL ORGANIZATION FOR STANDARDIZATION. **ISO/IEC 25010**: systems and software engineering: systems and software quality requirements and evaluation (SQuaRE): system and software quality models. Geneva: ISO, 2011.

KRUCHTEN, Philippe B. The 4+1 view model of architecture. **IEEE Software**, Los Alamitos, v. 12, n. 6, p. 42-50, nov. 1995.

MYSQL. **MySQL 8.4 reference manual**. \[S. l.\]: Oracle, 2026. Disponível em: <https://dev.mysql.com/doc/refman/8.4/en/>. Acesso em: 5 out. 2026.

OBJECT MANAGEMENT GROUP. **OMG Unified Modeling Language (OMG UML)**: version 2.5.1. Needham: OMG, 2017. Disponível em: <https://www.omg.org/spec/UML/2.5.1/>. Acesso em: 5 out. 2026.

OPENAPI INITIATIVE. **OpenAPI specification**: version 3.1.0. \[S. l.\], 2021. Disponível em: <https://spec.openapis.org/oas/v3.1.0>. Acesso em: 5 out. 2026.

PRESSMAN, Roger S.; MAXIM, Bruce R. **Engenharia de software**: uma abordagem profissional. 8. ed. Porto Alegre: AMGH, 2016.

REACT. **React documentation**. \[S. l.\]: Meta Open Source, 2026. Disponível em: <https://react.dev/>. Acesso em: 5 out. 2026.

SOMMERVILLE, Ian. **Engenharia de software**. 10. ed. São Paulo: Pearson, 2018.

SQLALCHEMY. **SQLAlchemy 2.0 documentation**. \[S. l.\], 2026. Disponível em: <https://docs.sqlalchemy.org/en/20/>. Acesso em: 5 out. 2026.

VAN ROSSUM, Guido; WARSAW, Barry; COGHLAN, Alyssa. **PEP 8**: style guide for Python code. \[S. l.\]: Python Software Foundation, 2001. Disponível em: <https://peps.python.org/pep-0008/>. Acesso em: 5 out. 2026.

W3C. **Web Content Accessibility Guidelines (WCAG) 2.1**. \[S. l.\]: W3C, 2018. Disponível em: <https://www.w3.org/TR/WCAG21/>. Acesso em: 5 out. 2026.

## APÊNDICE A – PADRÕES DE CODIFICAÇÃO E DE VERSIONAMENTO

Este apêndice detalha os padrões referidos na meta MR04 e no requisito RNF07 (DV, Tabela 6). O cumprimento dos padrões é verificado automaticamente na integração contínua e na revisão dos *pull requests*, como parte do conceito de pronto (DV, seção 3.3). O Quadro 10 resume as convenções de nomenclatura.

**Quadro 10 –** Convenções de nomenclatura

| **Elemento** | **Python (*back-end*)** | **JavaScript (*front-end*)** |
|----|----|----|
| **Arquivos** | *snake_case* (models.py, vaga_utils.py) | *camelCase* (vagaService.js); componentes em *PascalCase* (VagaCard.jsx) |
| **Classes e componentes** | *PascalCase* (VagaService, VagaCreate) | *PascalCase* (VagaCard, FiltroVagas) |
| **Funções e variáveis** | *snake_case* (listar_vagas) | *camelCase* (listarVagas) |
| **Constantes** | *UPPER_SNAKE_CASE* (TAMANHO_MAXIMO_ARQUIVO) | *UPPER_SNAKE_CASE* (API_URL) |
| ***Hooks*** | — | Prefixo use (useAuth, useVagas) |
| **Idioma dos nomes** | Termos de domínio em português, sem acentos (vaga, candidatura); termos técnicos em inglês (*Service*, *Repository*, Schema) | Mesmo critério do *back-end* |

Fonte — Elaborado pela equipe Gosling (2026).

### A.1 *Back-end* (Python)

No *back-end*, adotam-se os seguintes padrões:

1. estilo PEP 8 (Van Rossum; Warsaw; Coghlan, 2001), verificado e formatado pelo Ruff, com linhas de até 88 caracteres;

2. anotações de tipo obrigatórias em funções públicas; schemas Pydantic validam contratos de entrada e saída;

3. módulos de domínio separam rotas, schemas, lógica e persistência. Alguns organizam fluxos específicos em arquivos como gestao.py e rascunhos.py;

4. tratadores comuns e regras das rotas padronizam respostas de erro, inclusive códigos de negócio em conflitos de candidatura;

5. testes com pytest na pasta tests, espelhando a estrutura dos módulos, com nomes no formato test\_&lt;comportamento_esperado&gt;;

6. configurações e segredos ficam apenas em variáveis de ambiente: o arquivo .env não é versionado, e o arquivo .env.example documenta as variáveis necessárias.

### A.2 *Front-end* (JavaScript e React)

No *front-end*, adotam-se os seguintes padrões:

1. Oxlint está configurado no comando de lint do frontend;

2. apenas componentes funcionais com *hooks*, com um componente por arquivo;

3. chamadas à API feitas somente pelos módulos da pasta *services*, nunca diretamente nos componentes;

4. estilos CSS por componentes e páginas, com regras compartilhadas da interface;

5. acessibilidade: elementos HTML semânticos, rótulos em todos os campos, textos alternativos em imagens, foco visível e navegação por teclado;

6. testes com Vitest e React Testing Library no mesmo diretório do componente, como VagaCard.test.jsx.

### A.3 API REST e banco de dados

Na API e no banco de dados, adotam-se as seguintes convenções:

1. recursos nomeados no plural e em português (/vagas, /candidaturas), com o prefixo /api/v1;

2. métodos HTTP com a semântica padrão: GET consulta, POST cria, PUT substitui, PATCH altera parcialmente e DELETE remove;

3. JSON com chaves em *snake_case* e datas no padrão ISO 8601; listas paginadas conforme o recurso e respostas de erro no campo detail;

4. tabelas em *snake_case* e no plural (vagas, candidaturas), com chave primária id, chaves estrangeiras no formato &lt;entidade&gt;\_id e colunas de auditoria criado_em e atualizado_em;

5. toda alteração no esquema do banco de dados é feita por migração do Alembic, versionada no Git; o banco nunca é alterado manualmente.

### A.4 Versionamento

No versionamento do código, adotam-se as seguintes regras:

1. *branches*: main (versão estável), developer (integração) e *branches* de trabalho criadas a partir da developer — feature/&lt;cenário&gt;-&lt;descrição&gt; (por exemplo, feature/cn06-candidatura), fix/&lt;descrição&gt; e docs/&lt;descrição&gt;;

2. mensagens de *commit* no padrão Conventional Commits (Conventional Commits, 2019), no formato &lt;tipo&gt;(&lt;escopo&gt;): &lt;descrição&gt;, com os tipos feat, fix, docs, test, refactor, style e chore — por exemplo, feat(candidaturas): valida documentos exigidos;

3. toda alteração entra na developer por *pull request* revisado por, no mínimo, um integrante, com *lint* e testes aprovados;

4. a main é a branch prevista para releases revisadas. Até 02/12 a integração permanece na developer, e a documentação tem publicação própria pela docs.

[snapshot-atual]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/tree/0e6deea19e9b5b270fc05b87ebebbd56a5561e49
[app-atual]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/0e6deea/src/backend/app/main.py
[readme-atual]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/0e6deea/README.md
[readme-indicadores]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/0e6deea/README.md#indicadores-triagem-e-horas-realizadas
[candidaturas]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/tree/0e6deea/src/backend/app/candidaturas
[dependencias-api]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/0e6deea/src/backend/requirements.txt
[dependencias-front]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/0e6deea/src/frontend/package.json
[compose]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/0e6deea/compose.yml
[nginx]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/0e6deea/infra/nginx/default.conf
[migracoes]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/tree/0e6deea/src/backend/migrations/versions
[workflow]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/0e6deea/.github/workflows/backend.yml
[pages]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/da90b60/.github/workflows/ci.yml
[ci-atual]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/actions/runs/46804186921
[atomicidade]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/0e6deea/src/backend/tests/candidaturas/test_atomicidade_conflitos.py
[agenda]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/0e6deea/src/backend/tests/candidaturas/test_calendario_qa.py
[triagem]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/0e6deea/src/backend/tests/candidaturas/test_triagem_documentos.py
[pr113]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/113
[pr122]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/122
