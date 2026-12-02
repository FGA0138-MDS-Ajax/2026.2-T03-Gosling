# Débitos técnicos e defeitos pendentes

Situação em **02/12/2026**, com base na [developer em `0e6deea`][snapshot]. Os identificadores DT01–DT10 foram atribuídos durante a [análise da inspeção](inspecao.md). Os papéis abaixo orientam o encaminhamento. O acompanhamento de entregas e decisões está no [relatório das sprints](sprints.md).

## Registro de tratamento

| ID | Situação | Evidência e ação |
| --- | --- | --- |
| DT01 · Integração de RF09/RF10 | **Corrigido.** O defeito de listagem/edição com o esquema antigo gerava HTTP 500 no recorte de 20/11. | O painel usa o esquema migrado com ocorrências e candidaturas. A #110 registra edição e encerramento com MySQL e os testes em disputa com candidatura. [Relatório de vagas](testes/vagas.md#retorno-com-mysql-na-developer) |
| DT02 · Cobertura de RF09/RF10 | **Tratado.** Há testes de API e MySQL além dos testes isolados de interface. | As #94/#102 cobrem contratos, e #110/#108 acrescentaram os fluxos com acesso real ao banco. [Testes e evidências](testes/vagas.md) |
| DT03 · Código legado e coleta | **Aberto.** `app/jwt_geraçao` e `app/voluntarios` mantêm caminhos paralelos. `tests/auth/new_tests.py` continua fora do padrão de coleta. | Backend/qualidade. Mapear dependências, preservar os casos úteis na aplicação ativa e medir a cobertura após o ajuste. [Aplicação][main] · [Testes][tests] |
| DT04 · Homologação provisória | **Parcial.** Novos cadastros são aprovados automaticamente. A publicação consulta o indicador de aprovação. | Organizações/P.O. O fluxo de análise, recusa e registro administrativo de RF24 segue no backlog. [Política no repositório][readme] |
| DT05 · Documentação e métricas | **Parcial.** Há histórico de entregas, CI e uma primeira medição com participante. | Scrum Master/qualidade. Baselines de compromisso e pontos, atas/retrospectivas e amostra adicional para M6 continuam sem registro suficiente. [Métricas](sprints.md#metricas-e-interpretacao-dos-resultados) |
| DT06 · Gestão de configuração | **Parcial.** CI do incremento aprovado. Parte dos merges ocorreu sem aprovação formal, e a `main` ainda está no commit inicial. | Mantenedores. Registrar revisão e release conforme o processo da equipe. A publicação da documentação depende da integração na branch `docs`. [Inspeção](inspecao.md#revisoes-das-prs) |
| DT07 · Arquivos e convenções | **Aberto.** Arquivos de preparação e convenções de commits ainda exigem revisão. | Equipe. Conferir dependências e utilidade dos arquivos auxiliares antes da limpeza. [Snapshot][snapshot] |
| DT08 · Sessão entre abas | **Corrigido.** Login temporário preserva a sessão lembrada da outra conta. | A #97 integrou a correção da #88. Os testes de navegador e de armazenamento cobrem troca de conta, recarga e logout. [Regressões](testes/regressoes.md) |
| DT09 · Uploads abandonados | **Corrigido.** Limpeza periódica de mídia sem vínculo com mais de 24 h. | A #97 integrou a coleta. A #108 preservou os vínculos da galeria, dos documentos e dos rascunhos. [Regressões](testes/regressoes.md) · [#108][pr108] |
| DT10 · Coordenação da limpeza | **Limitação conhecida.** A coordenação funciona dentro de um processo. O Dockerfile inicia um worker Uvicorn. | Infraestrutura/backend. A adoção de múltiplos workers/instâncias exige coordenação compartilhada e teste com publicação concorrente. [Dockerfile][dockerfile] |

## Pendências do produto e da avaliação

| Item | Situação |
| --- | --- |
| RF05 · Recuperação de senha | O voluntário autenticado troca a senha pelo perfil. O fluxo de redefinição por e-mail permanece pendente. [#121][pr121] |
| RF24 · Homologação | O indicador de aprovação controla a elegibilidade da publicação. Falta o fluxo administrativo de homologação, com fila e registro de decisão. [Política atual][readme] |
| RNF01 · Usabilidade | Primeira sessão concluída em 67,15 s, com um participante. Falta completar a avaliação da meta M6. [Relatório](testes/usabilidade.md) |
| RNF06 · Desempenho da busca | Falta teste de latência no volume e na carga definidos no DA. [Meta MR03](arquitetura.md#24-metas-e-restricoes-arquiteturais) |

[snapshot]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/tree/0e6deea
[main]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/0e6deea/src/backend/app/main.py
[tests]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/tree/0e6deea/src/backend/tests
[readme]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/0e6deea/README.md#perfil-institucional
[dockerfile]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/blob/0e6deea/src/backend/Dockerfile
[pr108]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/108
[pr121]: https://github.com/FGA0138-MDS-Ajax/2026.2-T03-Gosling/pull/121
