# Relatório técnico final — Aferi (ciclo 2º semestre de 2026)

**Situação:** rascunho de 29/11/2026 (segunda versão, atualizada; a primeira é de 27/11, PR #96), para revisão do autor. Base verificada: `origin/staging @ 525289b`, com árvore idêntica à de `main @ 9a5574d`. A apresentação (pitch narrado) é outro documento e não está aqui.

O relatório atende à orientação de entrega (identificação, metodologia, desenvolvimento, dificuldades, resultados, conclusão e referências) e às seções que o TAP exige do relatório técnico final ([P024](../fontes/tap-aferi-v1.0.md#p024)).

## Capítulos

| # | Capítulo | Seções do TAP P024 atendidas |
|---|---|---|
| 1 | [Identificação do autor e do projeto](01-identificacao.md) | — |
| 2 | [Contextualização e justificativa](02-contextualizacao-justificativa.md) | Contextualização |
| 3 | [Referencial teórico e trabalhos correlatos](03-referencial-teorico-trabalhos-correlatos.md) | Referencial teórico; trabalhos correlatos |
| 4 | [Metodologia](04-metodologia.md) (especificação, ledger, níveis de evidência, ensaios físicos, homologação) | Metodologia |
| 4-A | [Metodologia de desenvolvimento assistido por agentes de IA](04a-desenvolvimento-assistido-por-agentes.md) (papéis, branches, revisão cruzada, defeitos encontrados) | Metodologia |
| 5 | [Desenvolvimento](05-desenvolvimento.md) (legado × ciclo, arquitetura, fotografia, voz, PDF, privacidade, correções, releases e builds) | Desenvolvimento |
| 6 | [Decisão técnica e comparação entre abordagens](06-decisao-tecnica-comparacao.md) | Decisão técnica documentada; comparação entre abordagens |
| 7 | [Resultados](07-resultados.md) (quadro-resumo, **o que NÃO está validado**, por modalidade, marcos × realizado) | Resultados |
| 8 | [Dificuldades encontradas](08-dificuldades.md) | — |
| 9 | [Discussão crítica e limitações](09-discussao-limitacoes.md) | Discussão crítica |
| 10 | [Conclusão](10-conclusao.md) | Considerações finais |
| 11 | [Referências bibliográficas](11-referencias.md) | — |
| 12 | [Trabalhos futuros](12-trabalhos-futuros.md) | Considerações finais |

Fonte principal: [registro de decisões, evidências e pendências](decisoes-e-evidencias.md). Os IDs D-, E-, Q- e M- citados nos capítulos remetem a ele.

## Estado em uma linha por entrega (29/11/2026)

- **PDF Web:** no produto; validado pelo autor em fluxo logado (53 registros; relato).
- **PDF Android:** implementado, testado com dublês e incluído no APK de teste `055bd125…`; **não validado em aparelho**.
- **Voz:** demonstrada nas demos; no produto Web e Android atrás de **flags desligadas**, com consenso de hipóteses; testada só com reconhecedor **simulado**. A revisão cruzada (#106) recomendou não ligar as flags; o #109 tratou a maior parte dos achados no código. Em produção, a entrada Web não apareceu (**em investigação**).
- **Fotografia:** **não concluída**. Android fora do produto; em laboratório, Tesseract.js 0/21 e H-seg v1 6/7 pares sem errado-válido (amostra pequena); H-seg v2 só **ajuste**; entrada Web **experimental** atrás de flag, sem adoção (depende da orientadora).
- **Comparação entre abordagens:** só a de laboratório na fotografia; TASK-20 e TASK-21 não executadas.
- **Produção:** rules novas publicadas pelo autor em 29/11; App Check sem enforcement.
- **Horas, despesas e saldo:** não informado.

Lista completa do que falta validar: [capítulo 7, §7.2](07-resultados.md#72-o-que-não-está-validado).

## Lacunas que dependem do autor ou da orientadora

| Lacuna | Capítulo |
|---|---|
| Nome e código da unidade curricular | 1 |
| Aprovação do TAP (data e canal) | 1 |
| Recomendações de MRPA a citar das diretrizes; revisão de literatura da Fase 1; correlatos de voz; fonte sobre "doze por oito"; taxas de acerto de R9 e R10 | 2, 3, 11 |
| Documento de decisão anterior a 06/10, se existir, ou tratamento formal de P02 | 6 |
| **Mensagem à orientadora ainda não enviada** (Q-026): fotografia e H-seg, P116, comparação mínima, privacidade da voz, P01 | 6, 10 |
| Data de corte do legado (Q-005) | 5 |
| Se o Galaxy S25 FE da voz é o mesmo aparelho `SM-S731B` da fotografia | 7 |
| Commit e SHA-256 do APK das rodadas de 27/11 (Q-023); SHA-256 do APK `055bd125…` quando instalado | 7 |
| Ambiente, conta e data da validação do PDF Web (E-045) | 7 |
| Resultados dos ensaios em andamento: PDF Android, voz Android, voz Web e fotografia Web (Q-027) | 7 |
| Validação do H-seg com fotos novas (Q-028) | 7, 12 |
| Causa da ausência da voz Web em produção (Q-029) | 7 |
| Remoção da flag de fotografia e do ACK da Vercel depois do ensaio (Q-032) | 7 |
| Atribuição por agente dos PRs #104 a #111; revisão cruzada do PDF pelo Codex | 4-A |
| Atividades avaliativas 01 (22/09) e 02 (24/11), apresentações de 13/10 e 10/11 e demonstração de 28/10: realização e resultado | 7 |
| Conferência das referências marcadas "a confirmar" e formatação ABNT | 11 |
| Revisão da conclusão após as últimas entregas | 10 |

Todas as lacunas estão marcadas no texto como **[PENDENTE: …]**.
