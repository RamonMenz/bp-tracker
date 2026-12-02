# 9. Discussão crítica e limitações

[← 8. Dificuldades](08-dificuldades.md) · [Índice](README.md) · [Próximo: 10. Conclusão →](10-conclusao.md)

> **Resumo (01/12).** A fotografia teve, ao vivo e com critério pré-registrado, um número errado em 93 campos: o critério reprova a versão, e o resultado sustenta uma análise dos limites, não uma funcionalidade pronta. A voz funciona no Android e na Web de desktop com falhas nas formas curtas, e o Chrome do celular não oferece reconhecimento local. O PDF Android foi usado em aparelho pela primeira vez. Decisões de escopo posteriores a 06/10 não passaram pela orientadora (§9.6).

*Versão anterior deste resumo (29/11):* Fotografia: o OCR genérico falhou também em fotos reais; uma candidata (H-seg) foi promissora numa amostra pequena, mas ajuste não é validação, e adotá-la muda a decisão congelada. Voz: capacidade não é funcionalidade, localidade não é privacidade, e dublês não substituem o ensaio real; a revisão cruzada mostrou que a garantia da demo não chegava ao produto. PDF: Web validado pelo autor; Android só testado. Produção: rules publicadas, mas App Check sem enforcement. Limitações em §9.5.

## 9.1 Fotografia: o que o resultado negativo permite dizer

O resultado mais informativo do ciclo é negativo. Com um OCR genérico pré-treinado (ML Kit latino embarcado), a cadeia completa funcionou com texto tipográfico (cartão A) e falhou no estímulo de sete segmentos (cartão B), antes e depois de um pré-processamento conservador em memória. Ausência de dígitos já na saída do SDK (Text, Block, Line) indica que o problema **não** está nos filtros de associação do projeto. Isso, porém, não identifica a causa: o OCR bruto não foi inspecionado, a forma e o espaçamento dos segmentos variam e o OCR pode ter confundido segmentos com letras.

Esse resultado é coerente com o que os correlatos relatam. Shenoy e Aalami [R7] e Timofeev et al. [R8] dizem que o OCR genérico (Tesseract, SSOCR) tem dificuldade com sete segmentos, e os bons resultados vêm de modelos próprios. Isso sugere uma **tensão de escopo** que o planejamento não antecipou: a decisão de usar só modelos pré-treinados (TAP [P041](../fontes/tap-aferi-v1.0.md#p041)) talvez seja incompatível com o estímulo-alvo, mesmo que o TAP admita ajuste fino "se o cronograma permitir". Esta é uma **hipótese**, não uma conclusão, porque:

- só um motor foi aplicado ao estímulo segmentado (o Tesseract.js, previsto pela própria spec como comparador, só foi aplicado depois, às fotos reais do laboratório; ver a atualização abaixo);
- só um aparelho, um tipo de estímulo sintético e uma tentativa por condição;
- só uma variante de pré-processamento (`roi-1`);
- o visor real foi tentado uma vez, sem diagnóstico.

Portanto, **não se conclui inviabilidade universal**. A conclusão é que a viabilidade não foi demonstrada nas condições investigadas.

**Atualização de 28–29/11 (laboratório).** Com 20 fotos reais do autor, o Tesseract.js, motor Web da decisão, leu 0 de 21 campos na avaliação reservada, e um modelo de sete segmentos para o Tesseract também falhou. Isso reforça a hipótese do OCR genérico. O H-seg, que decodifica os segmentos com regras explícitas e um gabarito por modelo, leu 16 de 21 campos e 6 de 7 pares, sem número errado válido. Três ressalvas impedem tirar mais do que isso:

- **Ajuste não é validação.** A v2 foi desenhada olhando todas as 20 fotos, inclusive as 7 reservadas; seus números (51/57) medem ajuste. Só fotos novas, pelo protocolo pré-registrado, medem o desempenho (Q-028).
- **Zero errado-válido em amostra pequena não é taxa zero.** Pela "regra de três" [R20], 0 erro em 57 campos dá um limite superior de cerca de 5% (95%) nessas condições; só na avaliação reservada, cerca de 14% ([fotografia-lab §6](../fotografia-lab.md)).
- **É mudança de abordagem.** O gabarito por modelo e a escolha do modelo pelo usuário não estão na decisão congelada. A entrada na Web é ensaio experimental; adotar o H-seg depende da orientadora (P02, P106, P048).

## 9.2 Voz: capacidade × produto

**Atualização de 28/11 (revisão cruzada).** A revisão por leitura (#106) mostrou que o consenso do #102 protegia só a demo; o produto aceitava a hipótese top-1 do motor. O #109 levou o consenso ao produto. O episódio confirma o ponto desta seção: uma garantia demonstrada num cliente isolado não vale no produto até ser recomposta e verificada lá. No Android, o defeito M1 (o diálogo de permissão fechava a tela) foi confirmado pelo autor num APK real; a correção foi compatível no APK em 30/11 (E-090).


A V1 trocou a incerteza principal da voz, que era a existência de reconhecimento local em pt-BR, por um fato observado em dois ambientes do autor. Depois disso, a V2 e a V3 compuseram o caminho completo no produto, mas só com reconhecedor simulado. Isso é necessário, mas não suficiente:

- **Capacidade não é funcionalidade.** O caminho que grava uma leitura com `source: 'voice'` depois da confirmação existe no produto desde 27/11 (#99, #101), e só rodou com reconhecedor real em 30/11 e 01/12 (§9.6). Confirmação e cancelamento foram exercitados em aparelho em 30/11 e 01/12 (E-090, E-092); a troca de conta, só com dublês.
- **Dublês não revelam o comportamento do serviço.** Os testes simulados passavam, e a rodada real de 27/11 falhou em 10 de 10 frases curtas, porque o serviço devolve hipóteses de grafia diferente (E-042). A correção por consenso é plausível, mas é **hipótese**: o reteste de 30/11 teve 2 de 4 na 1ª tentativa, sem isolar o efeito do consenso. Pedir até cinco hipóteses também pode aumentar a chance de alguma interpretação divergir; o efeito líquido só a medição dirá.
- **Localidade não é privacidade.** Funcionar offline não prova ausência de retenção ou de envio posterior pelo serviço do SO ou do navegador. A spec exige essa evidência (VOZ-13, VOZ-15) e a deixa sem critério de suficiência definido (Q-019). Talvez a evidência exigida não possa ser obtida com as ferramentas disponíveis sem acesso privilegiado ao aparelho. Nesse caso, a habilitação dependeria de uma decisão explícita de aceitar um limite declarado.
- **Variabilidade pouco medida.** A V1 não tabulou tentativas. A rodada de 27/11 tem as primeiras contagens (10 e 6 tentativas), pequenas demais para estimar taxa. A comparação Android × Web continua qualitativa.

## 9.3 PDF: testado não é validado

O PDF Web é a entrega com evidência automatizada mais densa do ciclo: emulador, conferência do conteúdo com poppler no CI (#95), rede bloqueada, troca de conta e acessibilidade da interface. Testes de texto e snapshots, diz a própria spec, "não comprovam qualidade visual ou ausência de envio externo". Por isso a validação do autor em fluxo logado (E-045) muda o estado: com 53 registros reais, recortes conferidos, dados de teste com números esperados e impressão em cinza legível, o PDF Web passa a **validado pelo autor**. Ainda faltam leitor de tela, e o relato da validação é de produção, Chrome do PC, conta principal, em 27/11 (o navegador móvel foi conferido em 01/12, E-097).

O PDF Android foi demonstrado em aparelho em 30/11 (11 critérios), sem validação. O motor real (WebView do sistema) pode divergir da aproximação em Chromium em paginação, fontes e quebras, e o tempo de 3.000 registros no celular não foi medido.

## 9.4 Desenvolvimento assistido por agentes: ganhos e custos observados

- **Ganhos observáveis:**
  - Volume de verificação automatizada, de 384 testes (26/10) para 1.188 no CI do #112 (28/11, E-057).
  - Ferramentas de campo com checks no CI.
  - Rastreabilidade documental fina: ledger e notas datadas sem reescrita.
  - Defeitos reais achados pela própria verificação (lista completa no [capítulo 4-A, §4A.5](04a-desenvolvimento-assistido-por-agentes.md#4a5-defeitos-que-a-verificação-encontrou)).
- **Custos observáveis:**
  - Volume documental grande e às vezes redundante (o `tasks.md` tem 329 linhas), com divergências entre documentos que precisaram de consolidação.
  - Investigações longas antes de uma decisão de pausa (fotografia).
  - Os agentes não alcançam o mundo físico, o que concentrou no autor a parte mais lenta do ciclo.
  - Integração rápida sem validação física: o produto recebeu voz e PDF Android em um dia, mas a validação ficou para depois.
  - A autoria no Git não distingue os agentes.
- **Limite desta análise:** sem horas registradas, não dá para dizer se a assistência reduziu ou aumentou o esforço total. Também não houve grupo de controle. Esta seção descreve, não mede.

## 9.5 Limitações declaradas

1. **Homologação no ambiente de produção, com conta de teste e sem ambiente isolado** (D-003, D-016). Riscos: leituras de teste no histórico real se a conta de teste não for usada (a validação do PDF inseriu e depois removeu 8 registros de teste, E-045); caminho de escrita experimental em produção, agora com flags temporárias na própria Vercel de produção, protegidas por ACK; publicação de rules em produção, feita em 28/11, segundo o Console (E-099). A compatibilidade das rules novas com os dados reais não foi verificada (E-014). A implantação da Function `onUserDelete` não foi verificada (E-035). Segundo os PRs #103 e #112, a Vercel de produção é alimentada por `main`; a configuração da Vercel não foi verificada pelos agentes (Q-032).
2. **App Check sem enforcement** (relato do autor, E-061). A proteção do Firestore é só login e Security Rules: qualquer cliente com a configuração web, que é pública por desenho, pode chamar o Firestore sem atestação, embora as rules continuem exigindo login e isolando os dados por UID. Decisão pendente (Q-030).
3. **Validação no produto só no PDF Web, feita pelo autor** (E-045). Nenhum critério FOT ou VOZ validado; nenhum critério do PDF Android validado em aparelho. A fotografia Web em produção é experimental, com veredito 'não funcionou' (E-079).
4. **Comparação entre abordagens** só em laboratório de fotografia, com amostra pequena; TASK-20 e TASK-21 não executadas e sem corpus rotulado (capítulo 6).
5. **Um aparelho Android por frente**, contra os dois modelos exigidos (P107).
6. **Ensaios físicos são relatos do autor**, sanitizados e não reproduzidos por terceiros; parte deles não é reproduzível a partir de commits publicados (Q-016).
7. **Privacidade interna de SDKs e serviços** (ML Kit, DataTransport, serviço de voz do SO, Chrome) não demonstrada; os handlers globais do Crashlytics ainda enviam mensagens cruas (Q-022).
8. **Acessibilidade:** TalkBack só na fotografia (K1 retestado); sem leitor de tela real no PDF e na voz; o PDF não é marcado (não é PDF/UA); rádios da Web sem Espaço e setas (react-native-web 0.21). Não se declara conformidade WCAG AA completa.
9. **Desempenho:** nenhuma medição em celular de latência de OCR, STT ou PDF, nem do registro manual antes e depois.
10. **Código nativo compilado, mas não testado:** o Kotlin da voz compilou no APK `055bd125…` (E-058), sem teste executável (T4); demonstrado em aparelho em 30/11 (E-090).
11. **Marcos do TAP vencidos** (06/10, 27/10, 10/11, 24/11), declarados com as datas reais (capítulo 7, §7.7).
12. **Horas sem registro** (estimativa do autor de 50 a 100 h); despesa incremental R$ 0,00, com a assinatura Claude Pro declarada à parte (D-026, §7.8).
13. **Governança:** TAP sem aprovação evidenciada no arquivo (Q-008); P01 e P02 sem tratamento formal registrado.

## 9.6 Atualização de 01/12: o que os ensaios do autor permitem dizer

- **Fotografia: um erro em 93 campos reprova a versão.** O critério foi fixado antes das fotos e não depende do quanto o resto acertou. Isso é coerente com o objetivo de não mostrar ao usuário um valor errado como se fosse lido com segurança. O resultado também mostra que a confirmação obrigatória funciona como barreira: o valor errado apareceu para conferência e não foi salvo. Mas o critério existe justamente porque um usuário apressado pode confirmar sem conferir.
- **A luz pesa.** Com lâmpada e sem reflexo no visor, 6 de 6 pares saíram exatos; com janela, 1 de 7, incluindo o erro. A leitura de sete segmentos por luminosidade é sensível a reflexo e sombra. Uma luz de apoio foi implementada depois e, num ensaio exploratório de 5 capturas em 01/12, teve 12 campos certos, nenhum errado e 3 vazios, nas tentativas em que o próprio flash refletiu no visor (E-105). Sem pré-registro, com um aparelho e sem comparação com a Q-037, isso indica, mas não demonstra, que a luz reduz o problema do reflexo ambiente; o tamanho da amostra por condição é pequeno demais para afirmar mais do que uma tendência.
- **Um agente induziu um desvio de protocolo.** As quatro tentativas "longe" enquadraram o aparelho inteiro na guia, que é do visor, por uma instrução ambígua do chat de instrução de testes. O desvio foi declarado e os números foram apresentados com e sem essas tentativas, sem mudar o veredito. É um custo do método assistido que os documentos não previam (§4A.5).
- **Leitura do TAP.** O autor posicionou a fotografia pela cláusula de limites (P106) e entrega a modalidade como experimental, o que tensiona P117 (fotografia irredutível). Essa é uma **interpretação do autor**, não uma decisão aprovada. As mudanças posteriores a 06/10, inclusive a troca de abordagem e a inversão de prioridade (desvio real de P116, D-031), **não foram submetidas à orientadora** (D-029); P103 diz "sem revisão posterior".
- **Voz:** formas curtas e ditas de corrido continuam falhando no Android (F1 e F4), coerente com a recusa por hipóteses divergentes; falar pausadamente ajudou, mas sem contagem formal. A voz Web depende do navegador: no Chrome do PC funcionou; no Chrome do celular o navegador não oferece o pacote local, e o produto não cai para reconhecimento remoto (D-022).
- **PDF Android:** o uso em aparelho confirmou os critérios exercitados, inclusive a declaração de cobertura incompleta offline. Cinza legível e página cerca de 0,1 a 0,3 mm abaixo do A4 (E-098); multipágina real segue sem verificação.
- **Prazo.** Segundo o autor, a entrega passou a 01/12 (E-085), o que transformou a demonstração em pitch narrado (vídeo de até 5 minutos) e deixou como limites declarados S5, as fotos novas e a série pareada (a S3b foi feita depois, E-100).
- **Produção sem Functions.** O ponto mais grave encontrado no fim do ciclo não está nas modalidades novas: sem Functions implantadas, a exclusão de conta do legado promete apagar os dados de saúde e não apaga, e os lembretes push não são enviados (E-101, leitura de código, não testado). É um problema de LGPD e de honestidade com o usuário; até a correção, o caminho não deve ser usado (Q-046).
- **Decisões tomadas pelo autor, sem a orientadora, em 30/11:** comparação declarada como a existente, com limites (D-035); sem voz de terceiros (D-036); `source` como a primeira gravação confirmada (D-037); privacidade dos serviços de voz não inspecionada (D-038); telemetria sem mudanças (D-039); versão entregue com duas mudanças não testadas em aparelho (D-040).
