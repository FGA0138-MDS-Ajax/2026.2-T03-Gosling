---
title: Usabilidade com participante
---

# Teste de sistema não funcional de usabilidade

**Resultado do CT07 (RNF01)**. Um voluntário concluiu a busca e a candidatura sem receber instruções sobre como navegar. Da abertura do site à conclusão da candidatura a uma vaga que considerou interessante, passaram **1 min 7,15 s (67,15 s)**.

## Protocolo e observação

| Item | Registro |
| --- | --- |
| Tarefa | Encontrar uma vaga de interesse e se candidatar pelo site. |
| Participante | Um voluntário, identificado no relatório como P01. |
| Condição inicial | Perfil de voluntário já cadastrado. O cadastro ficou fora da janela de medição. |
| Condução | Observação do uso sem instruções de navegação, com cronometragem manual. |
| Início e fim | A contagem começou na abertura do site e terminou na conclusão da candidatura. |
| Registro de ambiente | Data da sessão, versão do site, dispositivo e navegador ficaram sem registro no relato. |
| Resultado observado | P01 encontrou uma vaga e concluiu a candidatura. O cronômetro marcou `01:07.15` ao fim da tarefa. |

O cronômetro mostra minutos, segundos e centésimos de segundo. Os centésimos exibidos correspondem a **150 ms**. A observação mede o tempo total da jornada de uso e o resultado observado foi de **1 conclusão em 1 tentativa**.

[![Cronômetro marcando 01:07.15 ao final da busca e candidatura](../assets/testes/usabilidade-cronometro.png){ loading=lazy width="300" }](../assets/testes/usabilidade-cronometro.png)

*Cronômetro da sessão de usabilidade, fornecido pela equipe.*

## Interpretação da métrica M6

A taxa descritiva desta sessão foi de 100% (1/1). A meta do [Documento de Visão](../visão.md#51-gqm-de-medicoes) é de pelo menos 80% de sucesso em busca e candidatura. A sessão fornece uma primeira observação do fluxo. A avaliação da meta para o público-alvo permanece em aberto até a coleta com mais participantes. O tempo observado pertence ao CT07. A latência da busca na API (RNF06) exige uma medição própria.
