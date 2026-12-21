# 10. Conclusão

[← 9. Discussão crítica](09-discussao-limitacoes.md) · [Índice](README.md) · [Próximo: 11. Referências →](11-referencias.md)

O ciclo do 2º semestre de 2026 se propôs a acrescentar ao Aferi registro assistido por fotografia e por voz, com confirmação obrigatória, além de um relatório PDF para consulta médica, e a fundamentar as escolhas técnicas numa comparação entre abordagens. Em relação a esse objetivo, o resultado é parcial e desigual entre as entregas:

| Entrega | Estado em 01/12/2026 |
|---|---|
| **PDF Web** | No produto e **validado pelo autor** em fluxo logado (E-045: produção, Chrome do PC, conta principal, 27/11); kit sintético conferido no Chrome do PC, com prévia embutida (E-091), e também no Chrome do celular (E-097). Leitor de tela pendente |
| **PDF Android** | Implementado com `expo-print` e usado pela primeira vez em aparelho em 30/11: 11 critérios compatíveis, inclusive o aviso de cobertura offline (E-089); legível em cinza, com página cerca de 0,1 a 0,3 mm abaixo do A4 (E-098). Demonstrado, não validado |
| **Voz** | Parser implementado e testado (lógica pura, TASK-14). No produto, **demonstrada** no Android (APK de teste) e no Chrome do PC; formas curtas ainda falham no Android (2 de 4 frases na primeira tentativa). No Chrome do celular o navegador não oferece reconhecimento local, limite declarado sem fallback remoto. Privacidade dos serviços do sistema e do navegador não verificada |
| **Fotografia (irredutível no TAP)** | O OCR genérico (ML Kit e Tesseract.js) não leu o visor de sete segmentos. A candidata por lógica de segmentos (H-seg) chegou à Web como entrada **experimental** e, numa rodada ao vivo com critério pré-registrado, leu 48 de 93 campos, deixou 44 vazios e mostrou **1 número errado**: veredito **"não funcionou"** (E-079). A entrega é posicionada pelo autor como **análise comparativa dos limites** (P106, D-030), em tensão com P117, sem aprovação da orientadora. Android sem fotografia no produto |
| **Comparação entre abordagens** | Laboratório de fotografia e ensaio ao vivo; na voz, só uma comparação informal, não controlada. TASK-20 e TASK-21 não executadas |
| **Decisão técnica** | Documentada e rastreável; formalizada em 26/10, depois do marco de 06/10. Mantida sem troca de stack; mudanças posteriores não submetidas à orientadora (D-029) |

O ciclo também produziu resultados de engenharia que não estavam na lista de entregas:

- correções de privacidade e isolamento no legado e no código novo: Sentry Web, Crashlytics, vazamento entre contas no PDF, guardrails de conta e de logs, e uma guarda que impede flags assistidas ligadas por engano em produção;
- verificação automatizada de 384 para 1.188 testes, com o conteúdo do PDF conferido no CI e o Kotlin da voz compilado num APK de teste;
- um método de trabalho com agentes de IA dirigido por especificação (SDD), que o autor usou também como aprendizado (capítulo 4-A), com níveis de evidência, ledger sem reescrita, relatos sanitizados, pré-registro em laboratório e revisão cruzada. Esse método impediu declarar como concluído o que só foi implementado ou demonstrado e ajudou a encontrar defeitos reais antes do uso ([§4A.5](04a-desenvolvimento-assistido-por-agentes.md#4a5-defeitos-que-a-verificação-encontrou)).

Os marcos de 06/10, 27/10, 10/11 e 24/11 não foram cumpridos no prazo e estão declarados com as datas reais. A homologação em produção, com conta de teste e flags temporárias, é uma limitação assumida, assim como o App Check sem enforcement. Sem Cloud Functions implantadas, a exclusão de conta do legado não apaga os dados que diz apagar e os lembretes push não são enviados (E-101): é a correção mais urgente depois da entrega. As rules novas foram publicadas em 28/11, segundo o Console. Horas: estimativa do autor de 50 a 100 h, sem registro; despesa incremental R$ 0,00, com a assinatura Claude Pro declarada à parte (D-026).

A versão entregue (`1ad16dd`) passou por regressão em aparelho em 01/12, sem falha nos itens verificados, e a luz de apoio teve um ensaio exploratório: em 5 tentativas, 12 campos certos, nenhum errado e 3 vazios, num único aparelho e sem pré-registro; é um indício, não uma validação.

Em síntese, o ciclo entrega um produto com o caminho manual intacto; um PDF em uso na Web e demonstrado no Android; uma voz demonstrada nas duas plataformas, com limites conhecidos; e, na fotografia, uma investigação documentada que mostra que o OCR genérico não leu o visor de sete segmentos nas condições testadas, que a abordagem por segmentos foi melhor com luz de lâmpada e sem reflexo, nas tentativas desta rodada, e por que ela ainda não é segura o bastante: um erro em 93 campos reprova a versão. É também uma base rastreável para trabalhos futuros ([capítulo 12](12-trabalhos-futuros.md)); o autor pretende seguir o desenvolvimento no TCC.
