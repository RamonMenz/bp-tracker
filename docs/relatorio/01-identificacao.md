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
| Unidade curricular | [PENDENTE: nome e código da unidade curricular; o TAP só diz "unidade curricular"] | TAP [P017](../fontes/tap-aferi-v1.0.md#p017) |
| Repositório | `RamonMenz/bp-tracker` (GitHub). O ciclo é desenvolvido na branch `staging`, levada a `main` em 27/11/2026 (PR #103) e em 28/11/2026 (PR #112) | [reavaliação §2](../reavaliacao-2026-11-26.md); D-012 |
| Termo de Abertura | TAP v1.0, datado de 22/09/2026. O arquivo foi recebido no repositório em 27/10/2026 (SHA-256 `a097e30c…94d5e2`) | [transcrição](../fontes/tap-aferi-v1.0.md) |

## 1.2 Autor e partes

| Papel | Nome | Fonte |
|---|---|---|
| Autor, gerente e desenvolvedor (atuação individual) | Ramon Pedro Menz, acadêmico de Ciência da Computação | TAP [P046](../fontes/tap-aferi-v1.0.md#p046) |
| Patrocinador | Ramon Pedro Menz (custeio próprio, teto de R$ 300,00) | TAP [P008](../fontes/tap-aferi-v1.0.md#p008), [P073](../fontes/tap-aferi-v1.0.md#p073) |
| Orientadora e avaliadora | Profa. Marta Rosecler Bez, conforme a tabela de partes interessadas do TAP | TAP [P056](../fontes/tap-aferi-v1.0.md#p056) |

**Aprovação do TAP:** os campos de assinatura e data do arquivo recebido estão em branco, e não foi identificada assinatura digital. Este relatório não presume aprovação (pendência Q-008 do [registro](decisoes-e-evidencias.md)). [PENDENTE: o autor deve confirmar se o TAP foi aprovado, em que data e por qual canal.]

## 1.3 Identificação desta versão do relatório

| Item | Conteúdo |
|---|---|
| Situação | Rascunho para revisão do autor (segunda versão, atualizada). Não é a versão entregue |
| Data da redação | 1ª versão em 27/11/2026 (PR #96); atualizada em 28/11 e 29/11/2026 (PR #105) |
| Base verificada | `origin/staging @ 525289b` (merge do PR [#110](https://github.com/RamonMenz/bp-tracker/pull/110), 28/11/2026, 18h39, UTC−3), com histórico completo; a árvore de `origin/main @ 9a5574d` (PR #112) é idêntica. Versões anteriores: `9de7d90` (27/11) e `f8cfdee` (28/11) |
| Fonte principal | [Registro de decisões, evidências e pendências](decisoes-e-evidencias.md) (D-001 a D-019, E-001 a E-063, Q-001 a Q-032) |
| Redação | Feita por agente de IA (Claude Code) a pedido do autor, a partir dos documentos do repositório e de verificações por `git`, GitHub e leitura de código (ver [capítulo 4](04-metodologia.md)). O autor revisa o conteúdo e assume a autoria |
| Esforço e custo | Horas realizadas, despesas e saldo do teto de R$ 300,00: **não informado** (Q-009) |
| Datas de entrega | Atividade avaliativa 03 (60%) em 08/12/2026; ajustes até 15/12/2026 (TAP [P100](../fontes/tap-aferi-v1.0.md#p100)) |

A apresentação com pitch narrado é outro documento e não faz parte deste relatório.
