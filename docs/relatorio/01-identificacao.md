# 1. Identificação do autor e do projeto

[← Índice](README.md) · [Próximo: 2. Contextualização →](02-contextualizacao-justificativa.md)

## 1.1 Projeto

| Item | Conteúdo | Fonte |
|---|---|---|
| Título | Aferi: aplicativo de automonitoramento de pressão arterial para Android e Web | TAP [P011](../fontes/tap-aferi-v1.0.md#p011) |
| Nome anterior | BP Tracker. É a mesma base de código, desenvolvida em ciclos anteriores. A configuração do app ainda usa `name: 'BP Tracker'` (`app.config.ts`) | TAP [P012](../fontes/tap-aferi-v1.0.md#p012) |
| Ciclo | Evolução do 2º semestre de 2026, de 04/08/2026 a 15/12/2026 (20 semanas, cerca de 100 horas planejadas) | TAP [P080](../fontes/tap-aferi-v1.0.md#p080), [P102](../fontes/tap-aferi-v1.0.md#p102) |
| Objetivo do ciclo | Registro assistido de medições por fotografia e por voz e relatório PDF para consulta médica, com escolha técnica apoiada em comparação documentada entre abordagens | TAP [P019](../fontes/tap-aferi-v1.0.md#p019) |
| Instituição | Universidade Feevale, ICCT | TAP [P059](../fontes/tap-aferi-v1.0.md#p059) |
| Unidade curricular | Projeto - Ciência e Tecnologia (nome informado pelo autor em 29/11/2026). Código 384150 (informado pelo autor em 01/12/2026). | TAP [P017](../fontes/tap-aferi-v1.0.md#p017) |
| Repositório | `RamonMenz/bp-tracker` (GitHub). O ciclo é desenvolvido na branch `staging`, levada a `main` em 27/11/2026 (PR #103), 28/11/2026 (PR #112), 29/11/2026 (PRs #117 e #124) e 01/12/2026 (PR #132, commit `1ad16dd`, versão entregue) | [reavaliação §2](../reavaliacao-2026-11-26.md); D-012 |
| Termo de Abertura | TAP v1.0, datado de 22/09/2026. O arquivo foi recebido no repositório em 27/10/2026 (SHA-256 `a097e30c…94d5e2`) | [transcrição](../fontes/tap-aferi-v1.0.md) |

## 1.2 Autor e partes

| Papel | Nome | Fonte |
|---|---|---|
| Autor, gerente e desenvolvedor (atuação individual) | Ramon Pedro Menz, acadêmico de Ciência da Computação | TAP [P046](../fontes/tap-aferi-v1.0.md#p046) |
| Patrocinador | Ramon Pedro Menz (custeio próprio, teto de R$ 300,00) | TAP [P008](../fontes/tap-aferi-v1.0.md#p008), [P073](../fontes/tap-aferi-v1.0.md#p073) |
| Orientadora e avaliadora | Profa. Marta Rosecler Bez, conforme a tabela de partes interessadas do TAP | TAP [P056](../fontes/tap-aferi-v1.0.md#p056) |

**Aprovação do TAP:** os campos de assinatura e data do arquivo recebido estão em branco, e não foi identificada assinatura digital. Este relatório não presume aprovação (pendência Q-008 do [registro](decisoes-e-evidencias.md)). O autor relata que o TAP foi entregue na plataforma em 22/09/2026 e recebeu nota máxima, sem comentários, e que houve um acordo verbal anterior com a orientadora para continuar um projeto próprio (E-087). Não há registro escrito desse acordo nem assinatura no arquivo.

## 1.3 Identificação desta versão do relatório

| Item | Conteúdo |
|---|---|
| Situação | Versão para entrega, revisada pelo autor em 01/12/2026 |
| Data da redação | 1ª versão em 27/11/2026 (PR #96); atualizada em 28/11 e 29/11 (PR #105) e em 30/11 e 01/12/2026 (PRs #131 e #133) |
| Versão do código entregue | `main @ 1ad16dd` (01/12/2026), publicada na produção Web. Os ensaios do autor de 30/11 e 01/12 foram feitos na versão `ea5247e` e no APK de teste `055bd125` (commit `525289b`) |
| Fonte principal | [Registro de decisões, evidências e pendências](decisoes-e-evidencias.md) (D-001 a D-043, E-001 a E-112, Q-001 a Q-049) |
| Redação | Feita por agente de IA (Claude Code) a pedido do autor, a partir dos documentos do repositório, de verificações por `git`, GitHub e leitura de código e dos relatos sanitizados dos ensaios do autor (ver [capítulo 4](04-metodologia.md) e [4-A](04a-desenvolvimento-assistido-por-agentes.md)). O autor revisa o conteúdo e assume a autoria |
| Esforço e custo | Horas estimadas pelo autor entre 50 e 100, sem registro; despesa incremental R$ 0,00; assinatura Claude Pro declarada à parte (D-026) |
| Datas de entrega | Segundo o autor, a plataforma pede código, relatório técnico final e pitch narrado de até 5 minutos até 01/12/2026 às 23:30, com a apresentação presencial de 08/12 dispensada (E-085). O TAP previa a avaliação 03 em 08/12 e ajustes até 15/12 (P100) |

A apresentação com pitch narrado é outro documento e não faz parte deste relatório.
