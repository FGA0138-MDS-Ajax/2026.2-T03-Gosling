# VolunJá — autenticação, administração e vagas de voluntariado

Implementação da issue #1: API de login, JWT de 60 minutos, controle de acesso por perfil, sessão e logout no cliente, tratamento global de HTTP 401 e limitação de tentativas no Nginx.

A página pública `/vagas` consulta vagas salvas no MySQL. Contas do tipo ONG podem publicar atividades com uma ou mais datas e horários. As publicações permanecem disponíveis após recarregar a página.

[Documentação do projeto](docs/index.md)

## Iniciar o sistema completo

Requisitos: Git e Docker Desktop com o mecanismo Linux em execução. Os comandos abaixo são para PowerShell, na raiz do repositório.

1. Configure as três variáveis de `.env.example` em um arquivo `.env` na raiz.
   Para criar esse arquivo com valores aleatórios, sem sobrescrever um arquivo existente:

```powershell
python -c "from pathlib import Path; import secrets; names=['MYSQL_ROOT_PASSWORD','MYSQL_PASSWORD','JWT_SECRET_KEY']; content='\n'.join(name+'='+secrets.token_hex(32) for name in names)+'\n'; Path('.env').open('x', encoding='utf-8').write(content)"
```

Se `.env` já existir, preencha as três variáveis manualmente. As senhas geradas em hexadecimal podem ser usadas diretamente na URL do MySQL. Uma senha escrita manualmente com caracteres reservados precisa ser codificada para uso em URL.

2. Inicie o sistema. O serviço da API aplica as migrações Alembic antes de iniciar o Uvicorn.

```powershell
docker compose up --build -d --wait
```

3. Crie as contas fictícias para conferir os três perfis:

```powershell
docker compose exec -e DEMO_PASSWORD=SenhaDeTeste123! api python -m app.usuarios.seed
```

| E-mail fictício | Perfil |
| --- | --- |
| voluntario@example.com | VOLUNTARIO |
| ong@example.com | ORGANIZACAO, tipo ONG |
| admin@example.com | ADMINISTRADOR |

A senha dessas contas será a informada em `DEMO_PASSWORD`. O comando é explícito e idempotente: contas existentes e suas senhas são preservadas. A aplicação não cria contas padrão ao iniciar.

4. Abra <http://localhost:8080/login> para acessar o frontend. O Nginx encaminha os pedidos `/api/` para o backend pela rede interna do Compose. A API também está disponível localmente em `127.0.0.1:8000`; o MySQL permanece na rede interna.

Se a porta 8080 estiver ocupada, acrescente `WEB_PORT=8081` ao `.env` da raiz e execute novamente `docker compose up -d --wait`. Nesse caso, abra <http://localhost:8081/login>. Para rodar os testes de navegador nessa porta, defina `$env:E2E_BASE_URL = 'http://127.0.0.1:8081'` antes de `npm run test:e2e`.

Para encerrar sem apagar o banco persistente:

```powershell
docker compose down
```

## Administração de cadastros

Abra `/admin` ou `/admin/login` na mesma porta do frontend. Essa entrada tem formulário próprio e aceita somente contas com perfil `ADMINISTRADOR`. Se já estiver conectado como ONG ou voluntário, use **Trocar conta** para entrar como administrador.

Para a demonstração, o comando de criação das contas fictícias acima disponibiliza `admin@example.com`, com a senha informada em `DEMO_PASSWORD`. Não há uma senha administrativa fixa no código nem criação automática de administradores na inicialização.

O painel permite pesquisar por nome ou e-mail, filtrar por perfil e situação, consultar os dados cadastrados e criar contas de voluntário, ONG ou administrador. Contas ativas podem entrar com o e-mail e a senha definidos no formulário. O cadastro administrativo de ONG exige os dados institucionais e permite escolher se ela já pode publicar vagas; ele não registra aceite de termos em nome da organização.

A exclusão exige confirmação e bloqueia a remoção da conta administrativa em uso. Ao excluir uma ONG com vagas, o painel informa a quantidade e exige confirmar também a remoção das vagas e dos encontros vinculados. Os demais cadastros permanecem no banco.

| Endpoint | Acesso e comportamento |
| --- | --- |
| `POST /api/v1/admin/login` | Recebe `email` e `senha` e autentica somente administradores. |
| `GET /api/v1/admin/usuarios` | Lista paginada; aceita `busca`, `perfil`, `ativo`, `pagina` e `por_pagina`. |
| `GET /api/v1/admin/usuarios/{id}` | Consulta os dados e a quantidade de vagas vinculadas. |
| `POST /api/v1/admin/usuarios` | Cria uma conta com `perfil=VOLUNTARIO`, `ORGANIZACAO` ou `ADMINISTRADOR`. |
| `DELETE /api/v1/admin/usuarios/{id}` | Remove a conta; exige `excluir_vagas=true` quando há vagas vinculadas. |

Todas as operações de cadastro exigem JWT de administrador. Senhas e hashes não são retornados nas consultas. Os contratos completos estão no Swagger em `/docs`, na porta da API.

## Publicação e consulta de vagas

Na página `/vagas`, use **Entrar** para autenticar e retornar ao catálogo. A área da organização também oferece **Publicar vaga**, que abre o formulário diretamente.

- `GET /api/v1/vagas?pagina=1&por_pagina=20` é público e retorna `itens`, `total`, `pagina` e `por_pagina`. A listagem inclui vagas abertas de organizações ativas e homologadas, com dados públicos e todos os encontros.
- `POST /api/v1/vagas` exige JWT de uma ONG. A organização proprietária vem da sessão. O servidor retorna HTTP 201 depois de confirmar a gravação da vaga e dos encontros na mesma transação.
- O formulário usa seletores de calendário e horário para cada encontro. Datas e horários são informados em Brasília, enviados e armazenados em UTC e exibidos novamente no horário de Brasília.
- Todo encontro deve terminar após seu início. Encontros sobrepostos dentro da mesma vaga são recusados; intervalos consecutivos e atividades que atravessam a meia-noite são permitidos.
- Encontros novos precisam começar depois do horário atual, na publicação e na edição. Na edição, os encontros já salvos que passaram são mantidos.
- A verificação de conflitos com compromissos de voluntários depende das candidaturas e será integrada em RF26/RF27. Vagas distintas podem ocupar os mesmos horários.

Exemplo de corpo para publicação:

```json
{
  "titulo": "Oficina de leitura",
  "descricao": "Leitura compartilhada com a comunidade.",
  "atividades": "Organizar livros e apoiar as atividades de leitura.",
  "causa_id": 1,
  "modalidade": "PRESENCIAL",
  "local": "Brasília, DF",
  "periodo": "MANHA",
  "carga_horaria": 3,
  "numero_vagas": 10,
  "ocorrencias": [
    {
      "inicio": "2026-11-16T09:00:00-03:00",
      "fim": "2026-11-16T12:00:00-03:00"
    }
  ]
}
```

Ao atualizar o sistema, `docker compose up --build -d --wait` aplica a migração de vagas na inicialização da API. As publicações usam o volume persistente já configurado para o MySQL.

## Mídia de vagas e perfis

Envie o arquivo no corpo da requisição com o `Content-Type` correspondente. Os
limites de tamanho do Nginx acompanham os da API.

| Uso | Rota em `/api/v1` | Regra |
| --- | --- | --- |
| Galeria da vaga | `POST /vagas/fotos` | Até 8 fotos por vaga, JPG, PNG ou WebP de até 10 MB cada. |
| Avatar | `PUT /voluntarios/me/foto` | JPG, PNG ou WebP de até 5 MB, com saída de até 512 × 512 px. |
| Logo e capa | `POST /organizacoes/me/midia/{logo\|capa}` | JPG ou PNG de até 5 MB. Mínimo de 400 × 400 px para o logo e 1600 × 600 px para a capa. |
| Galeria institucional | `POST /organizacoes/me/midia/galeria` | JPG ou PNG de até 5 MB por imagem. |
| Modelo de termo | `POST /vagas/modelos-termo?nome=arquivo.pdf` | PDF de até 5 MB. |

A API limita as imagens a 20 megapixels, corrige a orientação e grava WebP sem os
metadados do original. A galeria armazena a ordem em `fotos` e usa a primeira como
`foto_capa`. `enquadramento_fotos` associa cada URL às posições `x` e `y`, em
percentuais de 0 a 100. Quando informado, `zoom` varia de 1 a 3 e aplica o
recorte de proporção 16:9 ajustado no editor.

Cada requisito em `documentos_exigidos` tem ID, tipo, nome, orientação e
obrigatoriedade. Um requisito do tipo `TERMO` pode usar o PDF enviado em
`modelo_url`. A resposta inclui nome, formato e tamanho do modelo. A rota
`/midia/privada/{arquivo}` exige autenticação do titular. O PDF de uma vaga
pública é servido como anexo por `/midia/modelos/{arquivo}`. A rota de imagens
aceita apenas imagens WebP.

A migração `0011_arquivos_midia` adiciona o registro de titularidade e os vínculos
com vagas. A limpeza remove uploads sem uso há mais de 24 horas, preservando
arquivos associados a rascunhos, vagas ou avatares. A implantação atual usa um
worker da API e compartilha a trava da limpeza com o salvamento e a publicação.
Se um upload expirar, a API pede a seleção do arquivo novamente.

## Catálogo compartilhado de causas

`GET /api/v1/causas` é público e devolve as causas ativas com `id`, `codigo`,
`nome`, `ativo` e `aliases`. O identificador é opaco: consulte o catálogo antes
de preencher `causa_id` no exemplo de publicação acima; o valor 1 é ilustrativo.
`GET /api/v1/causas?incluir_inativas=true` inclui as categorias anteriores para
exibir interesses e filtros legados.

Publicação usa `causa_id`; cadastro e edição do voluntário usam `causa_ids`.
O servidor valida existência, estado ativo e duplicidade antes de gravar.
IDs inválidos/inativos retornam 422 no campo correspondente, sem alteração
parcial. Um interesse inativo já associado ao titular pode ser preservado ou
removido, mas não pode ser adicionado novamente depois de removido.

Os nomes retornam somente para exibição. A busca principal usa
`GET /api/v1/vagas?causa_id={id}`; URLs antigas com `causa=nome` continuam aceitas.
O cliente usa o mesmo catálogo em home, publicação, filtros, cadastro e perfil,
sem listas alternativas de categorias e sem criação livre a cada publicação.

A migração `0008_catalogo_causas` preserva IDs existentes quando o rótulo já é
canônico e mapeia explicitamente `Animais` → `Proteção animal`, `Idosos` →
`Pessoas idosas` e `Esportes` → `Esporte`. As referências das vagas e os IDs
dos interesses são migrados; registros anteriores permanecem no catálogo como
inativos. `Assistência Social`, `Direitos Humanos` e outras categorias diferentes
não são unidas automaticamente às oito causas padronizadas.

O JSON anterior do voluntário é preservado. Interesses sem correspondência
aparecem somente no perfil privado em `causas_legadas`; não viram categorias
públicas. A edição aceita apenas preservar ou remover esses valores existentes.
O novo cliente envia IDs para as causas e essa lista privada para manter os
interesses antigos que ainda precisam de tratamento.

Durante a transição, os campos antigos `causa` e `causas` aceitam nomes do
catálogo e seus aliases. `causas` também pode preservar os interesses anteriores
do próprio titular. Textos novos fora do catálogo são recusados; não envie o
campo legado e o campo de IDs no mesmo recurso. A normalização NFKC/casefold e
as restrições únicas do nome normalizado e do código continuam protegendo a
identidade das categorias.

## Localização e consulta de CEP

Organizações, voluntários e vagas podem enviar `localizacao` com `cep`,
`logradouro`, `numero`, `complemento`, `bairro`, `regiao_administrativa`,
`cidade`, `estado`, `latitude`, `longitude` e `origem_coordenadas`.
Os campos são opcionais; coordenadas devem formar um par válido, com até
sete casas decimais. `origem_coordenadas` aceita `MANUAL` ou `NAVEGADOR`.
CEP não produz coordenadas. Bairro e região administrativa são campos distintos.

O texto de exibição continua em `endereco` da organização e `local` da vaga.
A migração `0009_localizacao` preserva esses textos e a cidade/UF do voluntário;
não tenta extrair CEP, inferir endereço ou inventar um ponto no mapa.
Endereços sem coordenadas continuam válidos.

Na publicação presencial/híbrida, `origem_localizacao: "PROPRIA"` acompanha
o objeto `localizacao`. `"ORGANIZACAO"` usa uma cópia do endereço cadastrado
da organização, sem enviar outro objeto. A cópia não muda se a sede for
alterada depois. Sem objeto/origem, clientes antigos continuam usando o texto
legado. A resposta informa `PROPRIA`, `ORGANIZACAO`, `LEGADO` ou `REMOTA`.
Atividades remotas usam o texto para a plataforma/orientação e recusam endereço
presencial e coordenadas.

No perfil do voluntário, `localizacao` é privado e só retorna para o titular
autenticado, com `Cache-Control: no-store`. A sessão resumida, os dados públicos
das vagas e a prévia do perfil não incluem endereço residencial nem coordenadas.
`localizacao: null` remove a localização estruturada. Os campos antigos
`cidade`/`estado` continuam aceitos; mudar a região por esse contrato invalida
o endereço detalhado e o ponto anteriores. Ao enviar os dois formatos, a região
deve ser consistente. Alterar o texto institucional por um cliente antigo também
invalida os detalhes anteriores quando não houver um novo objeto confirmado.

Os formulários consultam o [ViaCEP](https://viacep.com.br/) somente ao clicar
em **Consultar CEP**, sem enviar o JWT. Diferenciam formato inválido, CEP não
encontrado e indisponibilidade; permitem correção/preenchimento manual e descartam
respostas atrasadas após uma edição. O retorno preenchido deve ser conferido
antes de salvar. A localização do navegador depende de clique e permissão;
recusar não impede o preenchimento manual. Alterar o endereço limpa um ponto
anterior para evitar associá-lo a outro lugar.

## Rascunhos de vagas

Uma ONG pode salvar um formulário incompleto e retomá-lo em **Minhas vagas →
Rascunhos**. A API registra o horário do último salvamento, exibido no fuso de
Brasília. Rascunhos ficam disponíveis só para sua organização e não aparecem na
exploração, nos detalhes públicos nem nos salvos.

| Operação | Contrato |
| --- | --- |
| Criar | `POST /api/v1/vagas/rascunhos` com os campos parciais. Aceita `{}`. |
| Retomar | `GET /api/v1/vagas/rascunhos/{id}`. |
| Salvar | `PATCH /api/v1/vagas/rascunhos/{id}` com `versao` e `dados`. Campos omitidos são preservados. |
| Publicar | `POST /api/v1/vagas/rascunhos/{id}/publicar` com `versao` obrigatória e `dados` opcionais. |
| Listar no painel | `GET /api/v1/organizacoes/me/vagas?status=RASCUNHO`. Sem `status`, lista as vagas já publicadas. |

`dados.ocorrencias` no rascunho guarda `data_inicio`, `hora_inicio`, `data_fim`
e `hora_fim` separadamente para preservar preenchimento parcial. Na publicação,
o servidor converte para UTC e aplica os mesmos requisitos de uma vaga nova.
Uma resposta 422 preserva a versão e os dados salvos. Uma aba desatualizada
recebe 409 e pode carregar a versão atual. A publicação mantém o ID e remove o
conteúdo de rascunho após preencher a vaga.

A migração `0010_rascunhos_vagas` preserva as vagas e encontros anteriores.
Datas antigas de criação que nunca foram registradas aparecem como indisponíveis.
O retorno à versão anterior exige resolver os rascunhos existentes, pois aquela
versão não consegue representá-los. A publicação direta continua disponível em
`POST /api/v1/vagas`.

RF24 trata a homologação da **organização**. Uma ONG sem homologação pode manter
um rascunho, mas só publica quando o servidor libera o acesso. O rótulo “Em
revisão” do Figma não representa um estado de vaga no fluxo atual.

## Calendário do voluntário

`GET /api/v1/voluntarios/me/calendario?inicio=2026-11-16&fim=2026-11-23`
exige JWT de voluntário. O titular vem exclusivamente da sessão; parâmetros como
`voluntario_id` e `usuario_id` são recusados.

`inicio` e `fim` são datas no formato `AAAA-MM-DD`, delimitando dias de
`America/Sao_Paulo`, com início inclusivo e fim exclusivo. Parâmetros ausentes,
datas inválidas, horários no lugar de datas ou `inicio >= fim` retornam 422.
A resposta é uma lista cronológica de encontros que cruzam o intervalo:

```json
[
  {
    "candidatura_id": 1,
    "vaga_id": 10,
    "titulo_vaga": "Oficina de leitura",
    "organizacao": { "id": 2, "nome": "ONG Exemplo" },
    "status": "PENDENTE",
    "inicio": "2026-11-16T12:00:00Z",
    "fim": "2026-11-16T15:00:00Z"
  }
]
```

Os horários retornam em UTC; a interface os apresenta em Brasília. Encontros
iniciados no dia anterior ou encerrados no dia seguinte mantêm seus horários
completos. Somente candidaturas `PENDENTE` e `ACEITA` ocupam a agenda;
`RECUSADA` e `CANCELADA` liberam o horário. Encerrar as inscrições de uma vaga
não remove os compromissos ativos. Sem eventos, a API retorna `[]`, com
`Cache-Control: no-store`; contatos reservados não fazem parte da resposta.

A migração `0006_candidaturas` cria a relação compartilhada entre voluntários
e vagas, com status, datas de criação/atualização, índice por voluntário/status
e unicidade por voluntário/vaga. O calendário é uma consulta dessas candidaturas
e das ocorrências existentes, sem outra tabela de agenda. A API de registro
de candidaturas da #46 deve reutilizar esse modelo; esta entrega corresponde
à consulta da #50. A migração depende de `0005_layout_voluntario_vaga` da #97.

## Avisos de candidatura

Quando uma candidatura é confirmada, a organização dona da vaga recebe um aviso
interno e um e-mail (RF16, issue #44). O aviso é gravado na mesma transação da
candidatura: conflito de horário, candidatura duplicada, vaga encerrada ou
falha antes do commit não deixam aviso nem e-mail. O e-mail sai em segundo
plano, depois da resposta `201`, e uma falha no envio não desfaz a candidatura.
O aviso não identifica a pessoa voluntária; os contatos só são liberados à
organização depois da triagem.

| Método e rota | Uso |
|---|---|
| `GET /api/v1/notificacoes/me?por_pagina=20&nao_lidas=false&antes_de=<id>` | Lista os avisos do titular, do mais recente ao mais antigo, com `total`, `total_nao_lidas` e `tem_mais`. Para a próxima página, envie em `antes_de` o id do último aviso recebido. Assim, avisos novos não repetem itens. |
| `POST /api/v1/notificacoes/{id}/leitura` | Marca um aviso como lido; repetir não altera a data da leitura. |
| `POST /api/v1/notificacoes/me/leitura` | Marca todos os avisos pendentes como lidos e retorna `{"marcadas": n}`. |

As rotas aceitam qualquer perfil autenticado, sempre restritas aos avisos do
próprio titular, e respondem com `Cache-Control: no-store`. A interface mostra
os avisos em `/organizacao/notificacoes` e `/voluntario/notificacoes`, pelo
sino do cabeçalho e pelo painel da organização.

O envio usa as variáveis `SMTP_*` do `.env` da raiz. Sem `SMTP_HOST`, o e-mail é
apenas registrado no log da API, que é o comportamento do desenvolvimento e do
CI. Em produção, use um serviço de envio pela porta 587 com STARTTLS
(`SMTP_SEGURANCA=ssl` usa a porta 465) e configure SPF e DKIM do domínio do
remetente. `APP_URL` define o endereço público usado nos links dos e-mails.
Os registros da aplicação, inclusive os de envio, aparecem em
`docker compose logs api`; `LOG_LEVEL` (padrão `INFO`) controla o nível.

A migração `0013_notificacoes` cria a tabela `notificacoes`, ligada ao
destinatário com exclusão em cascata e indexada por destinatário e leitura.

## Vagas salvas

As contas de voluntário mantêm suas vagas salvas no banco, com sincronização
entre os cards da home, exploração, recomendações e detalhes. O coração muda
após a confirmação da API; falhas mantêm o estado confirmado e permitem repetir.
Ao recuperar o foco da janela, o cliente consulta novamente os salvos.

Todos os endpoints exigem JWT de voluntário e usam exclusivamente seu titular:

| Endpoint | Comportamento |
| --- | --- |
| `GET /api/v1/voluntarios/me/vagas-salvas` | Retorna `{"vaga_ids": [1, 2]}` com os IDs visíveis, ou lista vazia. |
| `PUT /api/v1/voluntarios/me/vagas-salvas/{id}` | Salva uma vaga pública; retorna 204, inclusive se já estava salva. |
| `DELETE /api/v1/voluntarios/me/vagas-salvas/{id}` | Remove o vínculo do titular; retorna 204, inclusive se não existia. |

O cliente não envia o ID do voluntário no corpo nem na query. Respostas privadas
usam `Cache-Control: no-store`. Requisições preparadas para uma sessão são
canceladas se a conta mudar antes do envio. Salvar não cria candidatura nem
reserva uma das vagas ofertadas.

Vagas encerradas/suspensas ou de organizações sem visibilidade não são
listadas e não podem receber um novo salvamento. Um vínculo anterior permanece
no banco e volta a aparecer se a vaga recuperar a visibilidade; pode ser
removido mesmo enquanto ela estiver indisponível. Excluir a vaga remove seus
vínculos por chave estrangeira. A migração `0007_vagas_salvas` sucede
`0006_candidaturas` e impede duplicidade por voluntário/vaga.

Visitantes continuam salvando apenas neste navegador. Após o login, a área
`/voluntario` oferece **Importar salvos deste navegador** para vincular à conta
os salvos do visitante e os salvos locais antigos dessa mesma conta. A importação
depende dessa ação explícita; favoritos locais de outras contas não participam.
Somente os IDs confirmados pelo servidor são retirados do armazenamento local.
Itens indisponíveis ou com falha de rede são preservados para outra tentativa.

## Contrato de autenticação

O backend usa a porta 8000: abra <http://localhost:8000/docs> para consultar e testar as rotas no Swagger. O ReDoc está em <http://localhost:8000/redoc> e o esquema OpenAPI em <http://localhost:8000/openapi.json>. O frontend usa uma porta separada, definida em `WEB_PORT`.

`POST /api/v1/auth/login` recebe JSON:

```json
{
  "email": "voluntario@example.com",
  "senha": "SenhaDeTeste123!"
}
```

Retorna `access_token`, `token_type=bearer`, `expires_in=3600`, `expires_at` em segundos UTC e `usuario` com `id`, `nome`, `email`, `perfil` e `tipo`. O hash da senha e o estado interno da conta não são enviados ao cliente. Campos extras, incluindo um perfil escolhido no pedido de login, são rejeitados.

O perfil é obtido do banco. Uma organização mantém `tipo=ONG` ou `tipo=PROJETO_SOCIAL`, conforme sua conta.

`GET /api/v1/auth/me` exige `Authorization: Bearer <token>` e restaura a sessão. Cada requisição protegida valida a assinatura e a expiração do JWT e consulta novamente a existência, o estado ativo e o perfil atual da conta.

| Endpoint protegido | Perfil permitido |
| --- | --- |
| GET /api/v1/voluntarios/me | VOLUNTARIO |
| GET /api/v1/organizacoes/me | ORGANIZACAO |
| GET /api/v1/admin/me | ADMINISTRADOR |

Credenciais inválidas ou conta inativa retornam HTTP 401 com a mesma mensagem. A exceção é a conta desativada por uma medida de moderação: com a senha correta, ela entra em modo suspenso (ver **Denúncias e recursos**). Sessão ausente, inválida, expirada, de conta removida ou cujo perfil mudou também retorna 401. Um perfil autenticado que solicita a área de outro perfil recebe 403.

O JWT utiliza HS256, com os campos obrigatórios `sub`, `perfil`, `iat` e `exp`. A chave vem de `JWT_SECRET_KEY`, com pelo menos 32 bytes.

## Perfil público institucional

`GET /api/v1/organizacoes/{id}` é público e retorna nome, tipo, descrição,
causas do catálogo, cidade/UF, logo, capa, galeria e canais institucionais
explicitamente preenchidos. Contas inativas ou sem aprovação retornam 404.
E-mail de acesso, telefone reservado, responsável, CNPJ, endereço completo e
coordenadas não fazem parte dessa resposta. A página está em `/organizacoes/{id}`.

`PATCH /api/v1/organizacoes/me` exige uma sessão da própria organização e
recebe somente os campos alterados. O `PUT` anterior continua disponível para
clientes existentes. Omissão preserva o valor salvo, inclusive telefone legado;
`null` remove canais públicos, logo ou capa, e `galeria: []` remove a galeria.
O formulário separa os contatos reservados dos campos `email_publico` e
`telefone_publico`. Não há publicação automática dos contatos anteriores.

`causa_ids` usa o catálogo compartilhado. Novas seleções devem ser ativas;
causas anteriores desativadas podem ser mantidas. `site` exige HTTPS sem
credenciais e `instagram` exige um endereço HTTPS em `instagram.com`.
Logo, capa e galeria aceitam somente arquivos enviados pela própria conta
para o uso correspondente. São publicados após salvar o perfil e preservados
pela limpeza enquanto estiverem vinculados; uploads abandonados expiram em 24 horas.

Enquanto RF24 estiver desativado, novos cadastros continuam aprovados
automaticamente. `homologada_em` registra a data real dessa aprovação e
`origem_homologacao` distingue `AUTOMATICA` de `ADMIN`. Contas antigas mantêm
essas informações nulas, sem inferir uma revisão humana nem uma data pelo
ingresso no sistema. Esses campos e o tipo da conta não são editáveis pelo titular.
Quando RF24 for implementado, a transição entre aguardando, aprovado e recusado
deverá ser controlada pela administração: novos cadastros entram aguardando,
o aceite registra aprovado com data e autoria administrativa, e a recusa
registra recusado com motivo acessível apenas ao titular e à administração.
Cadastros aguardando ou recusados não aparecem na consulta pública. Essa
transição futura exige um estado próprio, pois o booleano atual não distingue
aguardando de recusado. Não há prazo de análise prometido nem mudança retroativa
silenciosa das aprovações existentes.
O cadastro de projeto social está disponível em `/cadastro/projeto-social` e
`POST /api/v1/projetos-sociais`. Reutiliza o cadastro institucional, a política
de aprovação automática e o login existente, fixando perfil `ORGANIZACAO` e
tipo `PROJETO_SOCIAL`. Exige CPF válido e único do responsável, e-mail único,
senha, consentimento e os contatos institucionais. CPF e contatos de acesso
ficam restritos à própria conta; o CPF não pode ser alterado pelo perfil público
nem pelas rotas de edição. CNPJ e razão social continuam obrigatórios apenas
para o cadastro de ONG. A migração `0014_cadastro_projeto_social` preserva os
cadastros anteriores.

## Cliente

- Axios centraliza os pedidos em `services/http.js`.
- HTTP 401 em recurso protegido remove a sessão e encaminha para o login. O 401 do próprio login é apresentado no formulário.
- Uma resposta 401 atrasada de uma sessão antiga não encerra uma sessão nova.
- O token e sua expiração ficam em `sessionStorage`, um por aba. Um cookie de sessão do navegador (`SameSite=Strict`, sem validade) guarda a última conta conectada para as abas novas, inclusive "abrir link em nova guia", e deixa de existir ao fechar o navegador. **Manter conectado** também grava a conta em `localStorage`. A senha não é armazenada.
- O provedor restaura a conta pela API após recarregar a página, encerra a sessão na expiração e confere novamente o prazo ao retornar à janela.
- Logout remove o token e a conta do cliente. Conforme a issue #1, esse logout é do cliente; um JWT copiado anteriormente continua sujeito à sua expiração e às verificações da conta no servidor.
- As rotas `/voluntario`, `/organizacao` e `/admin` têm proteção por perfil. Elas oferecem acesso ao catálogo público de vagas; a área da ONG também oferece publicação. Candidaturas e moderação pertencem às próximas funcionalidades.
- O login compartilhado atende à entrada do voluntário da #2, com validação, carregamento, bloqueio de envios repetidos, erros e navegação por perfil. O link de cadastro abre `/cadastro/voluntario`, inclusive após uma sessão expirar.
- O formulário em `/cadastro/voluntario` envia os dados a `POST /api/v1/voluntarios`. O cadastro retorna a sessão inicial e abre a área do voluntário. A API permite consultar e editar os dados do titular em `GET` e `PUT /api/v1/voluntarios/me`.

## Organização do código

| Arquivos | Responsabilidade |
| --- | --- |
| app/core/config.py, security.py, database.py, errors.py | Configuração, JWT/Argon2, sessão do banco e tradução central de erros. |
| app/usuarios/models.py e enums.py | Conta comum e especializações Voluntario/Organizacao com tabelas associadas, conforme o DA. |
| app/usuarios/repository.py e service.py | Consultas ao banco e interface de contas usada pelo módulo auth. |
| app/auth/schemas.py, service.py, router.py | Contratos JSON, regras de autenticação e endpoints. |
| app/admin/ e src/frontend/src/pages/AdminPage.jsx | Entrada administrativa e consulta, criação e exclusão de cadastros. |
| app/dependencies.py | Composição das dependências e autorização por perfil. |
| migrations/ | Evolução versionada do esquema via Alembic. |
| src/frontend/src/services/ | Cliente HTTP, API de autenticação e armazenamento da sessão. |
| src/frontend/src/contexts/, hooks/, components/ProtectedRoute.jsx | Estado de autenticação e proteção da navegação. |
| infra/nginx/default.conf | Proxy da API, entrega da SPA e limite de tentativas de login. |
| .github/workflows/backend.yml | Verificações da API, do cliente e do fluxo completo. |

Os cadastros RF01/RF02 devem criar contas nessas mesmas tabelas e gerar `senha_hash` com `hash_password`. As entradas comum e administrativa usam essas contas e a mesma autenticação JWT.

## Nginx

O proxy permite uma média de 5 pedidos por minuto e por IP aos endpoints de login comum e administrativo, com uma rajada inicial de até 5 pedidos. As duas entradas compartilham o mesmo limite. Excesso retorna 429; o cliente mostra a mensagem correspondente. O acesso local pela porta 8000 chega diretamente à API; o limite de tentativas é aplicado nas requisições que passam pelo Nginx.

Cabeçalhos enviados pelo visitante, como `X-Forwarded-For`, não definem a chave do limitador. Ao acrescentar Cloudflare Tunnel, configure `real_ip` somente para o proxy confiável antes de usar o IP encaminhado. O túnel não faz parte deste pacote.

## Indicadores, triagem e horas realizadas

`GET /api/v1/indicadores/publicos` conta todo o catálogo visível, as organizações
ativas/homologadas e as contas ativas de voluntários, inclusive quem não publicou
ou não se candidatou. Os totais não dependem da página carregada no navegador.
`GET /api/v1/organizacoes/{id}/indicadores` limita os agregados à instituição
pública; a contagem global de voluntários não se aplica a esse recorte (`null`).

Os endpoints `/voluntarios/me/indicadores` e `/organizacoes/me/indicadores`
exigem o perfil correspondente e usam somente a identidade da sessão.
`inicio` e `fim` são dias inclusivos de Brasília. Vagas/candidaturas são
selecionadas pela sobreposição dos encontros; as horas previstas/aceitas são
recortadas pelo intervalo. Horas validadas são atribuídas ao dia de encerramento
do encontro e agrupadas por mês/ano. Os próximos compromissos são consultados
independentemente desse recorte. Sem parâmetros, os agregados cobrem todo o
histórico. Um total confirmado vazio é zero; falhas de consulta são mostradas
como indisponibilidade, sem inventar números.

Cada vaga expõe `capacidade_total`, `vagas_ocupadas` (somente `ACEITA`) e
`vagas_restantes`; `numero_vagas` permanece no contrato. Solicitações pendentes
não ocupam capacidade, mas continuam reservando os horários na agenda. O aceite
é serializado pela vaga e impede exceder a capacidade. A edição também impede
reduzi-la abaixo das candidaturas aceitas. Cancelar libera a capacidade e retira
os compromissos ativos da agenda.

A organização abre a triagem pelo link **Candidatos** em suas vagas. A API usa
`GET /vagas/{id}/candidaturas` e `PUT /candidaturas/{id}/situacao`, restritos ao
titular. O voluntário usa `GET /voluntarios/me/candidaturas` e
`POST /candidaturas/{id}/cancelamento`, sempre para suas próprias inscrições.
Com `vaga_id`, a lista traz somente a inscrição naquela vaga, em qualquer
situação; os detalhes da vaga usam essa consulta para mostrar a candidatura
já registrada no lugar de **Quero me candidatar**.
O contato reservado da organização é liberado somente ao candidato aceito,
enquanto a conta/anúncio estiverem disponíveis.

Na triagem (RF19), cada candidatura traz o perfil da pessoa (nome, foto,
cidade/UF, biografia e interesses do catálogo) e a lista dos documentos
enviados. E-mail e telefone entram na resposta somente depois do aceite (RF21);
CPF e endereço nunca fazem parte dela. O arquivo é baixado por
`GET /candidaturas/{id}/documentos/{documento_id}`, permitido apenas à
organização dona da vaga e ao próprio voluntário (RNF04), com
`Cache-Control: no-store`. A administração não acessa esses documentos.
A validação de horas lista somente os encontros já encerrados e, antes do
primeiro deles, informa a data do próximo encontro.

Horas ofertadas são durações de encontros futuros do catálogo, contadas uma vez
por encontro; horas aceitas são durações programadas por candidato aceito.
Horas realizadas vêm exclusivamente de `participacoes_validadas`:
`POST /candidaturas/{id}/participacoes` exige a organização titular, candidatura
aceita, encontro encerrado da mesma vaga e horas positivas com até duas casas
decimais, limitadas pela duração. Há um registro por candidatura/encontro, com
responsável, data e observação. A gravação gera notificação na mesma transação.
Cancelar depois preserva as horas já realizadas e a programação histórica fica
protegida contra edição. O comprovante de candidatura continua sendo prova de
inscrição; as horas validadas aparecem no histórico próprio.

Ingresso e verificação usam as datas persistidas. O percentual do perfil é
calculado somente pela API, sobre oito itens: nome, CPF, telefone, cidade, UF,
interesses, disponibilidade e carga semanal. Cadastro e edição preservam a
compatibilidade das preferências antigas. `/voluntarios/me/recomendacoes`
ordena vagas com encontros futuros pelos critérios reais de causa e dia/turno
do perfil, em todo o catálogo. A interface explica os critérios, sem percentuais
artificiais de compatibilidade.

## Denúncias e recursos

Contas autenticadas podem denunciar uma vaga aberta pelos detalhes da vaga
(`POST /api/v1/vagas/{id}/denuncias`). O motivo e um relato de 10 a 2.000
caracteres são obrigatórios. Cada conta pode denunciar a mesma vaga uma vez;
o autor não pode denunciar seu próprio anúncio. Denunciar não suspende uma vaga
automaticamente.

A organização também denuncia a conta de um candidato pela triagem
(`POST /api/v1/candidaturas/{id}/denuncias`), somente para candidaturas das
próprias vagas. Enquanto uma denúncia dela sobre a pessoa estiver em análise,
outra é recusada; depois da decisão, um novo episódio pode ser relatado.
Essas denúncias aparecem em
**Contas de voluntários denunciadas** (`GET /api/v1/admin/denuncias/voluntarios`
e `/voluntarios/{id}`), cujas medidas são arquivar ou suspender a conta
(`POST /api/v1/admin/denuncias/voluntarios/{id}/decisoes`).

O administrador acessa `/admin/denuncias` para ver totais por vaga, relatos,
identificação do denunciante, datas, situação e histórico. A lista e os relatos
são paginados. Somente administradores acessam `/api/v1/admin/denuncias` e
`/api/v1/admin/recursos`. Toda decisão exige justificativa e registra quem a
aplicou e quando. Arquivar encerra a análise dos relatos pendentes; suspender ou
remover um anúncio o oculta; suspender, bloquear ou remover a conta da
organização oculta todas as suas vagas. A remoção por moderação é lógica:
preserva denúncias, candidaturas e recursos.

Uma conta suspensa, bloqueada ou removida pela moderação (organização ou
voluntário) continua entrando com e-mail e senha: o login e `GET /auth/me`
respondem com `usuario.suspensa: true`, e os demais endpoints respondem 403 com
`detail.codigo = "CONTA_SUSPENSA"`. A interface mostra então, em qualquer
endereço, a tela de conta suspensa, com a justificativa da medida, o envio do
recurso e a opção de sair da conta; uma sessão já aberta vai para essa tela na
próxima requisição. A tela usa `GET /api/v1/moderacao/me/decisoes` e
`POST /api/v1/moderacao/me/decisoes/{id}/recurso` com a sessão comum. Quando o
recurso é aceito, **Verificar minha conta novamente** restaura o acesso.
A migração `0018_moderacao_voluntarios` acrescenta o alvo de voluntário às
denúncias, decisões e recursos; reverter apaga esses registros e devolve o
acesso que cada conta tinha antes da suspensão.

ONGs e projetos acessam `/recorrer` com suas credenciais institucionais, inclusive
quando bloqueados por moderação. `POST /api/v1/moderacao/recursos/acesso` emite
um acesso de 15 minutos, limitado às decisões da própria organização e ao envio
de recurso. Esse acesso fica na memória da página, separado da sessão comum,
e nunca autoriza os outros endpoints, mesmo após o desbloqueio. A entrada recebe
o mesmo limite de tentativas dos logins no Nginx.

É permitido um recurso por decisão, com justificativa; a medida continua vigente
durante a análise. O administrador aceita ou recusa com uma resposta. Aceitar
revoga somente a medida contestada e restaura o estado anterior apenas se não
existir outra sanção vigente. Vagas já encerradas e contas previamente inativas
mantêm esses estados. Decisões e análises geram notificações internas na mesma
transação. A organização não recebe a identidade nem o relato do denunciante.
Consultas privadas retornam `Cache-Control: no-store`.

Os testes incluem falha de persistência, isolamento entre organizações, revogação
parcial, token restrito e disputas reais no MySQL entre decisões e recursos.

## Busca avançada de vagas

`GET /api/v1/vagas` combina texto (`q`, sem distinguir acentos/maiúsculas),
`causa_ids` repetidos (união entre causas), modalidade, período, `local`,
`carga_min`/`carga_max`, `data_inicio`/`data_fim` e `fim_de_semana`.
Datas incluem o dia inteiro em Brasília; encontros que atravessam a meia-noite
também são considerados. Os filtros são combinados por interseção.
`ordem=recentes|data|proximas` usa desempate por ID e é aplicada antes da paginação.

Distâncias são calculadas com latitude/longitude da vaga e da origem. `raio_km`
e a ordenação por proximidade exigem ambas as coordenadas de origem. Vagas sem
coordenadas ficam fora de um raio e ao final da ordenação por proximidade.
Negar geolocalização mantém a busca por cidade/bairro disponível; o catálogo
arredonda a origem a três casas decimais antes de enviá-la.

`agenda_livre=true` e `usar_preferencias=true` exigem uma sessão de voluntário e
são independentes: o primeiro exclui sobreposições com candidaturas pendentes ou
aceitas (horários consecutivos são permitidos); o segundo exige que todos os
encontros caibam nas combinações de dia e turno do perfil. Preferências não
reservam horários. Essas consultas privadas retornam `Cache-Control: no-store`.

O resultado contém `contagens` por causa, modalidade e período calculadas sobre
todos os resultados filtrados, antes de `pagina`/`por_pagina`. A URL mantém os
filtros e a página carregada ao voltar dos detalhes. A home encaminha os campos
Causa/Onde/Quando ao mesmo contrato. O catálogo nunca expõe rascunhos, vagas
suspensas ou vagas de organizações inativas/não homologadas.

## Testes locais

No PowerShell, na raiz do repositório, usando a virtualenv `.venv` da raiz:

```powershell
.\.venv\Scripts\python.exe -m pip install -r src/backend/requirements-dev.txt
.\.venv\Scripts\python.exe -m ruff check src/backend/app src/backend/tests src/backend/migrations
Push-Location src/backend
try {
    ..\..\.venv\Scripts\python.exe -m pytest -p no:cacheprovider
} finally {
    Pop-Location
}
```

Os testes locais usam um banco SQLite efêmero por caso, quando `TEST_DATABASE_URL` não está definida. A integração contínua aplica as migrações e executa os mesmos testes em MySQL 8.4. A meta de cobertura de `app` continua em 80%.

Para lint, testes e build do frontend, também a partir da raiz:

```powershell
Push-Location src/frontend
try {
    npm.cmd ci
    npm.cmd run lint
    npm.cmd test
    npm.cmd run build
} finally {
    Pop-Location
}
```

Com o sistema completo e as contas fictícias já iniciados, execute toda a suíte
de navegador. Ajuste `E2E_BASE_URL` para a porta escolhida no `.env`:

```powershell
Push-Location src/frontend
try {
    npx.cmd playwright install chromium
    $env:DEMO_PASSWORD = 'SenhaDeTeste123!'
    $env:E2E_BASE_URL = 'http://127.0.0.1:8080'
    npm.cmd run test:e2e
    npx.cmd playwright show-report
} finally {
    Pop-Location
}
```

Os testes Playwright validam os três perfis, cadastro em três etapas, persistência
e isolamento no MySQL, edição por diálogo, busca, moderação/recurso e indicadores
com triagem e horas realizadas. Incluem erros de entrada, restauração, logout,
401 global, limitação real no proxy e acessibilidade/responsividade em desktop
e celular. O login é analisado pelo axe-core nos estados normal, inválido,
carregando e erro de autenticação; o estado pendente retém uma resposta real da
API, sem substituir o resultado por um mock.

As capturas ficam em `src/frontend/test-results` e o relatório em
`src/frontend/playwright-report`, ambos ignorados pelo Git. Anexe as capturas
às PRs com o link da execução do CI. Resultados locais em SQLite não substituem
os testes de concorrência executados no MySQL pelo CI.

Para executar a API fora do Docker, configure `src/backend/.env` a partir do exemplo, apontando `DATABASE_URL` para seu MySQL. Execute `python -m alembic upgrade head` antes do Uvicorn. O Vite encaminha `/api` para `127.0.0.1:8000`.

## GitHub Actions e conclusão da issue

O workflow mantém Ruff e o limite de cobertura e acrescenta:

1. Backend com MySQL 8.4 e migrações.
2. Lint, testes e build do frontend.
3. Sistema em Docker Compose e testes Playwright/axe-core contra o Nginx.

Os segredos do workflow são dados fictícios do ambiente de teste. O relatório de cobertura e as evidências de navegação são publicados como artefatos.

Para cumprir o conceito de pronto do projeto, aplique a alteração, confira os checks do novo commit e abra um PR para `developer` com revisão de outro integrante. A issue não foi fechada automaticamente.
