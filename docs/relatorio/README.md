# Relatório técnico final — Aferi (ciclo 2º semestre de 2026)

**Situação:** versão para entrega, de **01/12/2026**, revisada pelo autor (versões anteriores: 27/11, PR #96; 29/11, PR #105; 30/11 e 01/12, PRs #131, #133 e #134). O código entregue é `main @ 1ad16dd`, que passou por regressão em aparelho e por um ensaio exploratório da luz de apoio em 01/12 (E-104, E-105); os ensaios de 30/11 e da manhã de 01/12 rodaram na produção `ea5247e` e no APK de teste `055bd125` (commit `525289b`). Segundo o autor, a entrega na plataforma (código, relatório técnico final e pitch narrado, um vídeo de até 5 minutos) vence em **01/12/2026 às 23:30**, e a apresentação de 08/12 foi dispensada (relato, E-085). O pitch é outro artefato e não está aqui.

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

- **PDF Web:** no produto; validado pelo autor em fluxo logado (E-045: produção, Chrome do PC, conta principal, 27/11); kit sintético conferido no Chrome do PC, com a prévia embutida (E-091), e no Chrome do celular, com a prévia só em texto (E-097); A4 exato e cinza legível (E-098).
- **PDF Android:** primeiro uso em aparelho em 30/11, no APK `055bd125`: 11 critérios compatíveis, inclusive o aviso de cobertura offline; cinza legível e página cerca de 0,1 a 0,3 mm abaixo do A4 exato (E-089, E-098). Demonstrado, não validado.
- **Voz Android (APK):** demonstrada; na primeira tentativa de F1–F4, 2 de 4; recusa, cancelamento, interrupções e offline com o comportamento esperado (E-090).
- **Voz Web:** demonstrada no Chrome do PC (E-092); no Chrome do celular o navegador responde `unavailable` ao reconhecimento local em pt-BR, limite declarado sem fallback remoto (E-075, D-022).
- **Fotografia:** Web **experimental**. Rodada ao vivo com critério pré-registrado (Q-037): 31 tentativas, 93 campos, 48 certos, **1 errado** e 44 vazios; veredito **"não funcionou"** (E-079). Entrega posicionada como **análise comparativa dos limites** (P106, D-030). Android sem fotografia no produto.
- **Comparação entre abordagens:** laboratório de fotografia (Tesseract.js × H-seg) e o ensaio ao vivo; na voz, só uma comparação informal PC × Android, não controlada (E-093). TASK-20 e TASK-21 não executadas.
- **Orientadora:** as mudanças posteriores a 06/10 **não foram submetidas** a ela, por decisão do autor (D-029).
- **Produção:** rules publicadas (Console: 28/11) e aceitando `photo` e `voice`; **Functions não implantadas** (plano Spark): a exclusão de conta não apagaria os dados de saúde, embora a tela diga que apagou, e os lembretes push não seriam enviados (E-099, E-101); App Check sem enforcement; flags de homologação ligadas por decisão do autor (D-028).
- **Horas e despesas:** estimativa de 50 a 100 h, sem registro; R$ 0,00 de despesa incremental; assinatura Claude Pro declarada à parte (D-026).
- **Versão entregue:** `staging` com #128 (conta em Ajustes) e #129 (luz de apoio), testados em aparelho em 01/12: regressão sem falha nos itens verificados e ensaio exploratório da luz (relato do autor; TalkBack não testado; D-040, E-104, E-105), pelo release #132. Commit do release e do deploy de produção: **`1ad16dd`** (merge do #132 na `main`, 01/12/2026), com conteúdo idêntico ao de `staging @ ee4c8cb` (E-103). Regressão em 01/12, no Chrome 158 de um Samsung Galaxy S25 FE, conta de teste: checagem S0, registro manual, PDF D1, uma captura de fotografia, conta em Ajustes e limpeza compatíveis (E-104, relato do autor); voz, salvar depois da fotografia e TalkBack não foram regredidos. Os ensaios de 30/11 e da manhã de 01/12 são da versão `ea5247e`; a regressão de 01/12 é da `1ad16dd`.

Lista completa do que falta validar: [capítulo 7, §7.2](07-resultados.md#72-o-que-não-está-validado).

## Limites declarados que dependem do autor ou da orientadora

| Limite | Capítulo |
|---|---|
| **Exclusão de conta sem Functions em produção**: a tela diz que apagou os dados, mas não apaga (E-101, Q-046) | 7, 9 |
| Aprovação do TAP sem registro escrito; há só o relato de nota máxima e de acordo verbal anterior (E-087, Q-008) | 1, 5 |
| Mudanças posteriores a 06/10 não submetidas à orientadora (D-029); sem documento de decisão anterior a 06/10 (P02) | 6, 9 |
| Ensaios que restam: TalkBack e fonte em 200% (S5), voz na versão `1ad16dd`, fotos novas (Q-028), privacidade dos serviços de voz (VOZ-13 a 15) e o que está em E-095 | 7 |
| Commit e SHA-256 do APK das rodadas de 27/11 e SHA-256 do APK `055bd125` instalado: não registrados | 7 |
| Flags de homologação e ACK ligados na Vercel (D-028; Q-033) | 7, 9 |
| Referências marcadas "a confirmar" e conferência ABNT da lista | 11 |

As lacunas remanescentes estão declaradas no texto como limites.
