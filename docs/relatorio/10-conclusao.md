# 10. Conclusão

[← 9. Discussão crítica](09-discussao-limitacoes.md) · [Índice](README.md) · [Próximo: 11. Referências →](11-referencias.md)

> Conclusão provisória, revista em 29/11/2026 (versões anteriores em 27/11 e 28/11), antes da avaliação de 08/12. [PENDENTE: o autor deve revisá-la após os ensaios em andamento (Q-027) e a resposta da orientadora (Q-026).]

O ciclo do 2º semestre de 2026 se propôs a acrescentar ao Aferi registro assistido por fotografia e por voz, com confirmação obrigatória, além de um relatório PDF para consulta médica, e a fundamentar as escolhas técnicas numa comparação entre abordagens. Em relação a esse objetivo, o resultado é parcial e desigual entre as entregas:

| Entrega | Estado em 29/11/2026 |
|---|---|
| **PDF Web** | No produto e **validado pelo autor** em fluxo logado, com 53 registros, recortes de período, dados de teste e impressão em cinza (relato, E-045). Faltam leitor de tela e navegador móvel |
| **PDF Android** | Implementado com `expo-print`, testado com dublês e presente num APK de teste. **Não validado em aparelho** |
| **Voz** | Parser concluído. Reconhecimento local **demonstrado** nas demos (Galaxy S25 FE e Chrome 158). No produto Web e Android atrás de flags desligadas, com consenso de hipóteses desde o #109, testado só com reconhecedor simulado. A revisão cruzada recomendou **não ligar as flags**; os principais achados foram tratados no código, mas M1 e M2 dependem do aparelho. Em produção, a entrada Web não apareceu (em investigação). Privacidade do serviço do sistema não verificada |
| **Fotografia (irredutível)** | No Android, o ML Kit não leu o visor de sete segmentos nas condições observadas. Em laboratório, com 20 fotos reais, o Tesseract.js também não leu (0 de 21), e uma candidata por lógica de segmentos (H-seg) acertou 6 de 7 pares sem número errado válido. Os números da versão atual são de **ajuste**. A entrada na Web é **experimental**, fora da decisão congelada, e depende da orientadora. A fotografia **não está concluída** |
| **Comparação entre abordagens** | Só a de laboratório na fotografia (amostra pequena). TASK-20 e TASK-21 não executadas |
| **Decisão técnica** | Documentada e rastreável; formalizada em 26/10, depois do marco de 06/10. Mantida sem troca de stack; o H-seg é candidata, não adotada |

O ciclo também produziu resultados de engenharia que não estavam na lista de entregas:

- correções de privacidade e isolamento no legado e no código novo: Sentry Web, Crashlytics, vazamento entre contas no PDF, guardrails de conta e de logs, e uma guarda que impede flags assistidas ligadas por engano em produção;
- verificação automatizada de 384 para 1.188 testes, com o conteúdo do PDF conferido no CI e o Kotlin da voz compilado num APK de teste;
- um método de trabalho com agentes de IA (capítulo 4-A), com níveis de evidência, ledger sem reescrita, relatos sanitizados, pré-registro em laboratório e revisão cruzada. Esse método impediu declarar como concluído o que só foi implementado ou demonstrado e ajudou a encontrar defeitos reais antes do uso ([§4A.5](04a-desenvolvimento-assistido-por-agentes.md#4a5-defeitos-que-a-verificação-encontrou)).

Os marcos de 06/10, 27/10, 10/11 e 24/11 não foram cumpridos no prazo e estão declarados com as datas reais. A homologação em produção, com conta de teste e flags temporárias, é uma limitação assumida, assim como o App Check sem enforcement. As rules novas foram publicadas pelo autor em 29/11. Horas e despesas: não informado.

Em síntese, o ciclo entrega um produto com o caminho manual intacto e um PDF Web em uso; PDF Android, voz e uma fotografia Web experimental prontos para ensaio, mas não validados; uma capacidade de voz real demonstrada, com falhas conhecidas tratadas no código; e evidência de laboratório, ainda preliminar, de que o OCR genérico não serve ao visor de sete segmentos e de que uma abordagem por segmentos merece validação independente. É também uma base rastreável para continuar no TCC ([capítulo 12](12-trabalhos-futuros.md)).
