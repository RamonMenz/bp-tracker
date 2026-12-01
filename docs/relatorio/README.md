# Relatório técnico final — Aferi (ciclo 2º semestre de 2026)

**Situação:** terceira atualização, de **01/12/2026**, para revisão do autor (versões anteriores: 27/11, PR #96; 29/11, PR #105). Os ensaios de 30/11 e 01/12 rodaram na produção `main @ ea5247e` e no APK de teste `055bd125` (commit `525289b`); `staging @ 4a37614` tem dois PRs posteriores, não testados em aparelho (E-084). Segundo o autor, a entrega na plataforma (código, relatório técnico final e vídeo) vence em **01/12/2026 às 23:30** e a apresentação de 08/12 foi dispensada (relato, E-085). O vídeo é outro artefato e não está aqui.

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

## Estado em uma linha por entrega (01/12/2026)

- **PDF Web:** no produto; validado pelo autor em fluxo logado (E-045); kit sintético conferido no Chrome do PC, com a prévia embutida (E-091), e no Chrome do celular, com a prévia só em texto (E-097); A4 exato e cinza legível (E-098).
- **PDF Android:** primeiro uso em aparelho em 30/11, no APK `055bd125`: 11 critérios compatíveis, inclusive o aviso de cobertura offline; cinza legível e página cerca de 0,1 a 0,3 mm abaixo do A4 exato (E-089, E-098). Demonstrado, não validado.
- **Voz Android (APK):** demonstrada; na primeira tentativa de F1–F4, 2 de 4; recusa, cancelamento, interrupções e offline com o comportamento esperado (E-090).
- **Voz Web:** demonstrada no Chrome do PC (E-092); no Chrome do celular o navegador responde `unavailable` ao reconhecimento local em pt-BR, limite declarado sem fallback remoto (E-075, D-022).
- **Fotografia:** Web **experimental**. Rodada ao vivo com critério pré-registrado (Q-037): 31 tentativas, 93 campos, 48 certos, **1 errado** e 44 vazios; veredito **"não funcionou"** (E-079). Entrega posicionada como **análise comparativa dos limites** (P106, D-030). Android sem fotografia no produto.
- **Comparação entre abordagens:** laboratório de fotografia (Tesseract.js × H-seg) e o ensaio ao vivo; na voz, só uma comparação informal PC × Android, não controlada (E-093). TASK-20 e TASK-21 não executadas.
- **Orientadora:** as mudanças posteriores a 06/10 **não foram submetidas** a ela, por decisão do autor (D-029).
- **Produção:** rules publicadas (Console: 28/11) e aceitando `photo` e `voice`; **Functions não implantadas** (plano Spark): a exclusão de conta não apagaria os dados de saúde, embora a tela diga que apagou, e os lembretes push não seriam enviados (E-099, E-101); App Check sem enforcement; flags de homologação ligadas por decisão do autor (D-028).
- **Horas e despesas:** estimativa de 50 a 100 h, sem registro; R$ 0,00 de despesa incremental; assinatura Claude Pro declarada à parte (D-026).
- **Versão entregue:** `staging` com #128 (conta em Ajustes) e #129 (luz de apoio), demonstrados em um aparelho em 01/12 (relato do autor; TalkBack não testado; D-040, E-104, E-105), pelo release #132. Commit do release e do deploy de produção: **`1ad16dd`** (merge do #132 na `main`, 01/12/2026), com conteúdo idêntico ao de `staging @ ee4c8cb` (E-103). Regressão em 01/12, no Chrome 158 de um Samsung Galaxy S25 FE, conta de teste: checagem S0, registro manual, PDF D1, uma captura de fotografia, conta em Ajustes e limpeza compatíveis (E-104, relato do autor); voz, salvar depois da fotografia e TalkBack não foram regredidos. Os ensaios de 30/11 e da manhã de 01/12 anteriores a ela são da versão `ea5247e`.

Lista completa do que falta validar: [capítulo 7, §7.2](07-resultados.md#72-o-que-não-está-validado).

## Lacunas que dependem do autor ou da orientadora

| Lacuna | Capítulo |
|---|---|
| Destino de 08/12 e 15/12 (Q-041); TalkBack da luz de apoio e regressão da voz no `1ad16dd` | README, 7 |
| **Exclusão de conta sem Functions em produção** (E-101, Q-046) | 7, 9 |
| Nome e código da unidade curricular | 1 |
| Aprovação do TAP: há só relato de nota máxima e de acordo verbal anterior (E-087); sem registro escrito (Q-008) | 1, 5 |
| Recomendações de MRPA a citar das diretrizes; revisão de literatura da Fase 1; correlatos de voz; fonte sobre "doze por oito"; taxas de acerto de R9 e R10 | 2, 3, 11 |
| Documento de decisão anterior a 06/10, se existir (Q-003) | 6 |
| Se o Galaxy S25 FE da voz é o mesmo aparelho `SM-S731B` da fotografia | 7 |
| Commit e SHA-256 do APK das rodadas de 27/11 (Q-023); SHA-256 do APK `055bd125…` instalado | 7 |
| Ambiente, conta e data da validação do PDF Web (E-045) | 7 |
| Ensaios que restam: PDF-10, PDF Web no celular, S3b, S5, fotos novas (Q-028), privacidade dos serviços de voz e o que está em E-095 | 7 |
| Remoção das flags de homologação e do ACK da Vercel (Q-033; mantidas por D-028) | 7, 9 |
| Atribuição por agente dos PRs #104 a #111; revisão cruzada do PDF pelo Codex | 4-A |
| Atividades avaliativas 01 (22/09) e 02 (24/11), apresentações de 13/10 e 10/11 e demonstração de 28/10: realização e resultado | 7 |
| Conferência das referências marcadas "a confirmar" e formatação ABNT | 11 |
| Revisão final da conclusão pelo autor | 10 |

Todas as lacunas estão marcadas no texto como **[PENDENTE: …]**.
