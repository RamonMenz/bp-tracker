# 7. Resultados

[← 6. Decisão técnica](06-decisao-tecnica-comparacao.md) · [Índice](README.md) · [Próximo: 8. Dificuldades →](08-dificuldades.md)

> **Resumo (01/12/2026).** Os ensaios do autor de 30/11 e 01/12 (relatos, §7.9) acrescentam: **PDF Android** usado pela primeira vez em aparelho, com 11 critérios compatíveis (E-089); **voz Android** no APK com 2 de 4 frases certas na primeira tentativa e comportamento seguro nos casos de recusa, cancelamento e interrupção (E-090); **voz Web** demonstrada no Chrome do PC (E-092) e indisponível no Chrome do celular, que responde `unavailable` (E-075); **PDF Web** conferido no Chrome do PC com a prévia embutida (E-091); e a **fotografia Web** numa rodada ao vivo com critério pré-registrado: 48 certos, **1 errado** e 44 vazios em 93 campos, veredito **"não funcionou"** (E-079). Tudo é "demonstrado (relato do autor)"; nada foi validado.

*Versão anterior deste resumo (29/11):* O PDF Web está no produto e foi **validado pelo autor** em fluxo logado (relato, E-045). Voz (Web e Android), fotografia Web experimental e PDF Android estão no produto ou no APK de teste, mas foram testados **só com dublês**. Nada disso foi validado em aparelho. A revisão cruzada da voz recomendou **não ligar as flags**; o #109 tratou a maior parte dos achados no código. No laboratório de fotografia, o Tesseract.js leu 0 de 21 campos e o H-seg v1 acertou 6 de 7 pares, sem número errado válido, numa amostra pequena; os números do H-seg v2 são de **ajuste**. As rules novas foram publicadas pelo autor em 29/11; o App Check está sem enforcement. Os marcos de 06/10, 27/10, 10/11 e 24/11 não foram cumpridos no prazo.

*Versão anterior deste resumo (28/11):* PDF Web validado pelo autor; PDF Android e voz no produto testados só com dublês; falha das frases curtas (0 de 10) com correção não validada; fotografia com resultado negativo nas condições observadas; nenhuma comparação executada.

Os níveis de evidência (implementado, testado com dublês, demonstrado, validado pelo autor, validado) estão definidos no [capítulo 4, §4.4](04-metodologia.md#níveis-de-evidência-usados-no-capítulo-7). Nenhum valor de medição real aparece neste capítulo: os números citados (120/80/72 e outros) são estímulos sintéticos.

## 7.1 Quadro-resumo por modalidade

| Componente | Implementado | Testado com dublês | Demonstrado | Validado | No produto |
|---|---|---|---|---|---|
| Fotografia: captura e OCR no Android (ML Kit) | Sim | Sim | Parcial: cartão A sim; cartão B (sete segmentos) não; visor real G-Tech BSPII não | Não | Não |
| Fotografia: Tesseract.js (motor Web decidido) | Sim | Sim | Em laboratório, 20 fotos do autor: **0/21** campos na avaliação reservada (E-052) | Não | Não (motor da spec, fora do produto) |
| Fotografia: H-seg (candidata, fora da decisão congelada) | Sim (v2 congelada) | Sim (visores sintéticos; e2e com câmera simulada) | Em laboratório: v1 6/7 pares, 0 errado-válido (avaliação reservada); v2 só **ajuste** (E-052, E-053) | Não | Web, **experimental**; flag desligada por padrão no código e ligada na produção para homologação (D-015, D-028) |
| Fotografia: interpretação e revisão | Sim (`interpretPhoto` corrigido no #108) | Sim | Sim, em memória, nos clientes isolados | Não | Revisão compartilhada, só na entrada experimental |
| Persistência assistida (`photo`/`voice`) | Sim | Sim (emulador no CI; suíte de rules com 107 testes) | Sim, em produção: gravações `photo` e `voice` confirmadas (E-080, E-090, E-092, E-099) | Não | Sim; rules publicadas em 28/11, segundo o Console (E-099) |
| Voz: parser pt-BR | Sim | Sim (lógica pura) | Sim, a partir de transcrições reais da V1 | Não | Sim, atrás de flag |
| Voz: STT no Android, demo | Sim | Sim | Sim (V1; rodada de 27/11 com falha nas formas curtas) | Não | — |
| Voz: STT na Web, demo | Sim | Sim (construtor falso) | Sim (V1, relato do autor) | Não | — |
| Voz no produto Web (V2 + #109) | Sim | Sim (reconhecedor **SIMULADO**) | Sim, no Chrome do PC (E-092); no Chrome do celular, `unavailable` (E-075) | Não | Sim; flag ligada na produção para homologação (D-028) |
| Voz no produto Android (V3 + #109) | Sim; Kotlin compilado no APK `055bd125…` (E-058) | Sim (reconhecedor **SIMULADO**) | Sim, no APK `055bd125`: F1–F4 com 2 de 4 na 1ª tentativa; M1 e M2 compatíveis (E-090) | Não | APK de teste com flag ligada; produto com flag desligada |
| Consenso de hipóteses | Sim, no produto desde o #109 | Sim (simulado) | Indiretamente, nos ensaios de voz de 30/11 e 01/12 (E-090, E-092); efeito não isolado | Não | Sim, atrás das flags |
| PDF na Web | Sim | Sim (19 de 22 critérios; conteúdo conferido com poppler no CI) | Sim | **Validado pelo autor** em fluxo logado (E-045); leitor de tela pendente; navegador móvel conferido em 01/12 (E-097) | Sim, no Histórico |
| PDF no Android (P3, #100) | Sim; no APK `055bd125…` | Sim (`expo-print` e `expo-sharing` simulados; aproximação em Chromium) | Sim, 11 critérios compatíveis (E-089) | **Não** | No APK de teste |
| Privacidade do Sentry Web (#91) | Sim | Sim (SDK real com transporte espião) | Não (chegada ao Sentry real não verificada) | Não | Sim |
| Privacidade do Crashlytics (#98) | Sim, no adapter | Sim (sentinelas) | Não | Não | Sim, no código |
| Comparação de fotografia | Laboratório: Tesseract.js × H-seg (E-052) | — | 20 fotos, um autor | — | **TASK-20 não executada** |
| Comparação de voz (TASK-21) | — | — | — | — | **Não executada** |

**Atualização de 30/11 e 01/12 (relatos do autor; detalhes em §7.9).** Mudanças na coluna "Demonstrado" da tabela acima:

| Componente | Demonstrado em 30/11 e 01/12 | Ref. |
|---|---|---|
| Fotografia: H-seg na Web (produção `ea5247e`) | Rodada ao vivo pré-registrada: 31 tentativas, 48 C, **1 E**, 44 –; pares 14/31; 0 falso positivo em 3 desligadas; veredito "não funcionou" | E-079 |
| Voz no produto Android (APK `055bd125`) | Sim: F1–F4 com 2 de 4 na primeira tentativa; M1 e M2 compatíveis; offline sem duplicar | E-090 |
| Voz no produto Web | Sim no Chrome do PC; no Chrome do celular, `unavailable` (limite) | E-092, E-075 |
| PDF no Android | Sim: PDF-01, 03, 04, 06, 08, 09, 12, 14, 15, 16 e 19 compatíveis; PDF-10 com cinza legível e página 0,1 a 0,3 mm abaixo do A4 | E-089, E-098 |
| PDF na Web | Kit sintético no Chrome do PC (prévia embutida) e do celular (prévia em texto); A4 exato e cinza legível | E-091, E-097, E-098 |
| Fotografia: guardrails (S3b) | FOT-02, 05, 07, 08, 09 e 12 compatíveis | E-100 |

## 7.2 O que NÃO está validado

Lista direta, para leitura rápida. "Não validado" quer dizer que falta a evidência que a spec exige; não quer dizer que falhou.

| Item | O que existe | O que falta | Ref. |
|---|---|---|---|
| Voz no produto Web | Código atrás de flag; consenso; testes com reconhecedor simulado | Teclado e leitor de tela; rede e retenção do navegador (VOZ-13, VOZ-15) | E-062, Q-029, Q-019 |
| Voz no produto Android | APK `055bd125…` com Kotlin compilado; testes simulados | TalkBack; privacidade do serviço do SO (ensaio de 30/11 em E-090) | E-058, E-059, Q-027 |
| Achados pendentes da revisão cruzada | A1, M3, M4 e outros tratados no #109 | B2, B5, B6 e T4 (M1 e M2 compatíveis no APK em 30/11, E-090) | E-051, Q-031 |
| Rastreabilidade das rodadas Android | APK `055bd125…` com commit `525289b` publicado | Commit e SHA-256 das rodadas de 27/11 (Q-023); SHA-256 do APK `055bd125` instalado não registrado | Q-016, Q-023 |
| PDF Android | Código, testes simulados, aproximação em Chromium; APK de teste | Temporários (`run-as`); tempo com 1.095 e 3.000 registros; TalkBack; multipágina real (leitor externo, A4 e cinza em E-089 e E-098) | E-040, [pdf-android §9](../pdf-android.md#9-o-que-o-autor-precisa-conferir-no-aparelho-samsung) |
| PDF Web, critérios restantes | Validação do autor (E-045) | Leitor de tela real (PDF-21); prévia num Chrome com visualizador de PDF (D-009) | Q-011 |
| Fotografia (H-seg) | Laboratório e entrada experimental na Web | **Fotos novas** pelo protocolo pré-registrado; guia na mão do usuário; decisão da orientadora | Q-028, Q-026 |
| Fotografia (Android, ML Kit) | Cadeia completa com texto tipográfico | Leitura de sete segmentos; visor real; segundo aparelho | §7.3 |
| Privacidade de SDKs e serviços | Correções no Sentry Web e no adapter do Crashlytics | Chegada real ao Sentry e ao Crashlytics; handlers globais do Crashlytics (Q-022); ML Kit e DataTransport; serviços de voz do SO e do navegador | Q-019, Q-022 |
| Produção | Rules publicadas em 28/11, segundo o Console (E-099) | Implantação de `onUserDelete`; App Check sem enforcement; remoção das flags e do ACK depois dos ensaios | Q-021, Q-030, Q-032 |
| Comparação entre abordagens | Laboratório de fotografia (amostra pequena) | Corpus rotulado e execução (TASK-16, 17, 20, 21) | Cap. 6 |


**Atualização de 01/12:** o que restou da lista acima depois dos ensaios de 30/11 e 01/12 está em E-095 (ledger), descontado o que E-096 registra como feito (PDF-10, PDF no Chrome do celular e S3b; E-097, E-098, E-100): PDF-17, 18 e 22, multipágina real; TalkBack, fonte em 200% e tema escuro; SHA-256 do APK; fotos novas (Q-028); privacidade dos serviços de voz (VOZ-13 a 15); chegada aos coletores de erro.

## 7.3 Fotografia

**Resumo.** No Android (ML Kit), resultado negativo nos cartões de sete segmentos, nas condições observadas. No laboratório de 28/11, com 20 fotos reais do autor, o Tesseract.js também não leu o visor, e uma abordagem candidata por lógica de segmentos (H-seg) leu a maior parte dos campos sem número errado válido no laboratório; ao vivo, em 30/11, mostrou 1 número errado em 93 campos, com veredito "não funcionou" (E-079). Essa abordagem está fora da decisão técnica congelada e depende da orientadora. A fotografia **não está concluída**.

### Android: ensaios no Samsung (até 26/11)

**Resultado negativo, nas condições observadas.** Ensaios do autor no Samsung SM-S731B (Android 17/API 37), com cartões sintéticos exibidos num monitor:

| Ensaio | Cartão A (fonte Arial) | Cartão B (sete segmentos) | Fonte |
|---|---|---|---|
| A/B com `associacao-2` (APK259) | Três campos corretos (120/80/72) | Três campos ausentes; rótulos presentes; **nenhum dígito ASCII** nos tokens | [diagnóstico do visor real](../task-09-diagnostico-visor-real.md) |
| A/B original × processado com ROI591 (protocolo congelado) | Três campos corretos nas duas passagens | Original: três ausentes. Processado: três incertos; rótulos recuperados; sem ASCII em Text, Block ou Line do SDK | [etapa 4](../task-09-etapa-4-resultado-roi591.md) |
| Visor real G-Tech BSPII | Tentativa sem identificação dos três campos, sem diagnóstico correspondente recuperado | | [diagnóstico do visor real](../task-09-diagnostico-visor-real.md) |

**Condições e limites do resultado:**

- um único aparelho Android;
- estímulos sintéticos em CSS;
- **uma tentativa por cartão e passagem**, sem taxa de acerto;
- sem medição de latência, memória ou heap;
- sem OCR bruto (retornos sanitizados);
- só uma variante de pré-processamento testada (`roi-1`);
- o Tesseract.js não foi aplicado ao cartão de sete segmentos (foi aplicado depois a fotos reais, no laboratório abaixo);
- causa não demonstrada.

O resultado **não prova** incapacidade universal do ML Kit, nem inviabilidade de todas as abordagens, nem diz nada sobre outros aparelhos ou visores ([etapa 6](../task-09-etapa-6-viabilidade-roi591.md)). Prova apenas que, **nesta configuração**, a cadeia câmera → OCR → interpretação → revisão funciona com texto tipográfico e **não lê** o estímulo segmentado.

**Outras evidências da fotografia (TASK-07, relatos do autor):**

- **Ciclo de vida no Android**, no alcance relatado: permissões, cancelamento no preview e na revisão, Home, bloqueio do telefone, rotação, troca rápida de app, toques repetidos e cartões com e sem pulso, com sistólica ambígua.
- **Acessibilidade:** TalkBack parcial no K1, corrigido e retestado em 23/11; fonte máxima e claro/escuro positivos.
- **Captura offline**, com Wi-Fi e dados desligados.

Os cenários S03, S04, S05 e S09 ficaram parciais ([resultados no Samsung](../task-07-resultados-samsung.md), [rodada consolidada](../task-07-rodada-tecnica-consolidada.md)).

**Privacidade da fotografia, não comprovada:**

- inventários de armazenamento só com metadados;
- entradas do DataTransport mudaram de tamanho ou mtime em vários pares, com conteúdo e causa não determinados;
- a análise estática do ML Kit common encontrou rota de telemetria (`Event.ofTelemetry`, `Transport.send`) e ID de instância persistido, **sem prova** de payload nem de envio no aparelho ([auditoria de dependências](../task-07-auditoria-dependencias.md)).

FOT-10 e FOT-12 continuam sem aceite.

### Laboratório com fotos reais (28/11, PRs #107 e #108)

Desenho: 20 fotos do autor (16 do G-Tech BSPII ligado, 1 desligado, 3 de um segundo aparelho), pré-registro antes de qualquer execução, 13 fotos de AJUSTE e 7 reservadas para uma **AVALIAÇÃO única** (commit `75adad8`). As fotos não estão no repositório ([fotografia-lab](../fotografia-lab.md)).

| Abordagem (avaliação reservada, 7 fotos, 21 campos) | Campos corretos | Errado-válido | Pares SIS/DIA | Veredito pré-registrado |
|---|---|---|---|---|
| Tesseract.js `eng` (motor Web decidido), 9 condições | **0/21** | 0 | 0/7 | Não funcionou |
| Tesseract.js `ssd_int` (sete segmentos) | 0/21 | 0 | 0/7 | Não funcionou |
| Tesseract.js `7seg`/`ssd` | — | — | — | Inconclusivo (incompatível com o núcleo WASM) |
| **H-seg v1** (lógica de segmentos, gabarito por modelo) | **16/21** | **0** | **6/7** | Funcionou no critério do laboratório, com ressalvas |

- **H-seg v2** (parte 2): nas mesmas 20 fotos, 51/57 campos, 0 errado-válido e 16/19 pares. São números de **AJUSTE**, dentro da amostra já vista, **não validação** (E-053).
- **Achados de segurança corrigidos:** `interpretPhoto` transformava um dígito espúrio junto ao rótulo em candidato, inclusive com o aparelho desligado; com o modelo trocado, o H-seg lia um "7" como "1". Os dois foram corrigidos com teste antes (E-053).
- **Limites:** amostra pequena, um autor, dois aparelhos, fotos vistas pelo assistente antes do desenho das regras, pulso frágil (3/7 na avaliação), gabarito obrigatório por modelo, tempos medidos em contêiner. A validação independente com **fotos novas** está pré-registrada e **não foi executada** (Q-028).
- **ML Kit:** a causa da falha continua inconclusiva; só o aparelho distingue as hipóteses.

### Web no produto: entrada EXPERIMENTAL (28/11, PR #110)

"Registrar por fotografia", com o rótulo "Fotografia (homologação, experimental)", usa o H-seg v2 congelado atrás de flag desligada por padrão (D-015). A captura fica em memória e a escrita só ocorre após confirmação explícita, com `source: 'photo'`. Evidência: guarda de bundle no CI, testes com câmera simulada e visor sintético e e2e local em Chromium sem rede nem armazenamento. Em produção, o autor ligou a flag temporariamente e **viu a entrada aparecer** (relato, E-062). Resultado da rodada ao vivo com critério pré-registrado no §7.9.1 (E-079). **Não é adoção do H-seg**: a decisão vigente continua a da spec §6.1 (P02, P106, P048).

## 7.4 Voz

**Capacidade demonstrada nas demos isoladas; integração ao produto feita atrás de flags e testada com reconhecedor simulado e, em 30/11 e 01/12, demonstrada no APK Android e no Chrome do PC (§7.9.2).**

### V1 nas demos (relato do autor)

| Plataforma | Ambiente | Observado | Não observado ou não verificado | Fonte |
|---|---|---|---|---|
| Android | Samsung Galaxy S25 FE, Android 17/API 37 (modelo informado pelo autor em 28/11, E-046); APK do cliente isolado compilado no Windows | Candidatos corretos em pt-BR, com e sem pulso, **também em modo avião**; variabilidade entre tentativas (`ambiguous-result`, tentativas sem candidato, revisão vazia); manual acessível antes do microfone e depois da recusa; silêncio sem candidato; fim automático; cancelamento em escuta; Home; confirmação só em memória, descartada ao sair | Decimal, escala mista, dois pares, ruído, pulso isolado; variantes sem serviço, com API inferior ou sem pt-BR; tela bloqueada, rotação, ligação; TalkBack; tráfego e retenção do serviço do SO | E-027; [task-12](../task-12-voz-android.md#resultado-da-v1-no-samsung) |
| Web | Chrome 158.0.8127.89, Windows, demo em `127.0.0.1:8100` | `downloadable`, depois instalação por toque explícito, depois `available`; candidatos 120/80/72 esperados; repetição com o PC sem rede externa | Negativa de permissão; cancelamento real; decimal, escala mista, dois pares; leitor de tela; rede e retenção do navegador; tentativas não tabuladas | E-028; [task-13](../task-13-voz-web.md#resultado-da-v1-no-chrome) |

O autor confirmou em 01/12 que o S25 FE da voz é o mesmo aparelho (`SM-S731B`) da fotografia.

### Rodada Android de 27/11 (relato do autor)

| Grupo de frases sintéticas | Tentativas | Revisões corretas | Observação |
|---|---|---|---|
| Formas curtas sem pulso ("cento e vinte por oitenta"; "sistólica cento e vinte, diastólica oitenta") | 10 | **0** | Maioria `ambiguous-result` (hipóteses de texto diferentes); algumas revisões vazias |
| As mesmas formas seguidas de "pulso setenta e dois" | 6 | **6** | — |

A causa provável, confirmada no código, é que duas hipóteses de grafia diferente bastavam para recusar o resultado antes do parser. A correção (#102) passa a exigir **concordância das interpretações**, não do texto. No aparelho, em 30/11, F1–F4 tiveram 2 de 4 certas na 1ª tentativa (E-090). O commit e o hash do APK dessa rodada não estão registrados (Q-023).

### No produto (V2 e V3)

- **V2 Web (#99)** e **V3 Android (#101)** estão em `staging` e `main` atrás de flags **desligadas por padrão**. Uma guarda no CI confirma que, sem a flag, o bundle não contém o código de voz e mantém o formulário manual (VOZ-01).
- Os testes exercitam adaptador, parser, revisão e porta de escrita reais com reconhecedor **SIMULADO**: cancelamento, silêncio, resposta tardia, toques repetidos, troca de conta e relogin no mesmo UID.
- Até 29/11, nenhuma medição tinha sido ditada e confirmada no produto; em 30/11 e 01/12, sim, com frases sintéticas (§7.9.2).

### Revisão cruzada e correções (28/11, PRs #106 e #109)

A revisão cruzada (só por leitura) concluiu: **bloquear a habilitação das flags**; sem violação da constituição (E-050). O #109 tratou a maior parte dos achados no código:

| Achado | Situação em 29/11 |
|---|---|
| A1 — o produto aceitava só a hipótese top-1 | **Tratado** no #109: até cinco hipóteses e consenso na Web e no Android |
| M1 — diálogo de permissão fechava a tela (Android) | **Confirmado** pelo autor no APK de 27/11 (E-059); tratado no código; correção compatível no APK em 30/11 (E-090) |
| M2 — consulta de idioma antes da permissão | Tratado no código, com ramo simulado; no S25 FE a consulta passou; compatível no APK em 30/11 (E-090) |
| M3 — saída durante o ACK sem aviso | **Tratado**: aviso "Medição confirmada, aguardando sincronização" |
| M4 — flag ligada por engano em produção | **Tratado**: guarda com `ASSISTED_ENTRY_PRODUCTION_ACK` (D-016); rules publicadas em 28/11, segundo o Console (E-099) |
| B1, B3, B4 | B1 tratado; B3 só no texto; B4 registrado (D-010) |
| B2, B5, B6 | **Pendentes** (Q-031) |
| T1, T2, T3, T5, T6 | Tratados (T6 em parte) |
| T4 — sem teste executável do Kotlin | **Pendente**; o Kotlin compilou no APK `055bd125…` (E-058), sem teste |

### APK de teste e produção Web (28–29/11)

- **APK `055bd125…`** (perfil `standalone-teste`, commit `525289b`): build com sucesso, Kotlin compilado no pré-voo do GitHub e no builder da EAS, `RECORD_AUDIO` sem `CAMERA` (E-058). Demonstrado em aparelho em 30/11 (E-089, E-090); não validado. O autor decidiu não gastar outro build por enquanto (D-019).
- **Web de produção:** com o #112, a voz Web está no código de produção, desligada. Num ensaio do autor, a entrada de voz **não apareceu**. Duas hipóteses: variável ausente ou com erro, ou navegador sem reconhecimento local pt-BR. Há também uma lacuna de produto: a instalação do pacote local existe só na demo. No Chrome do celular, o navegador responde `unavailable` (E-075); no Chrome do PC, funcionou (E-092).

**Limites:**

- **Reprodutibilidade (Q-016, Q-023).** O APK da V1 (`ddf7cb77…`) vem do commit local `66cc97c`, que **não existe no GitHub**. O APK recompilado depois da correção de permissão não tem SHA-256 registrado. O ensaio Web não registra commit. O commit e o SHA-256 do APK da rodada refeita não são recuperáveis (limite declarado). Os APKs da EAS (`257aeb67…`, `055bd125…`) saem de commits publicados, o que resolve a rastreabilidade dos próximos ensaios, se o SHA-256 do APK instalado for registrado.
- **Privacidade (Q-019).** VOZ-13 e VOZ-15 exigem evidência de que o serviço do SO ou do navegador não armazena nem envia áudio, e nenhuma rodada fez essa inspeção. "Funcionou em modo avião" mostra capacidade offline naquelas condições, não ausência de retenção.

## 7.5 Relatório PDF

**Web no produto e validada pelo autor em fluxo logado; Android demonstrado em aparelho em 30/11 (§7.9.3).**

### Web: validação do autor (relato, E-045)

| Verificação | Resultado relatado |
|---|---|
| Período "Tudo" | 53 registros; os 5 primeiros e os 5 últimos conferidos |
| Período "Personalizado" | Conferido |
| 7 e 30 dias | Com 8 registros de teste, os números esperados conferiram |
| Impressão | Colorida e em escala de cinza, legível |
| Limpeza | Registros de teste removidos; o total voltou a 53 |

Produção, Chrome do PC, conta principal, 27/11/2026 (relato do autor em 01/12; versão do navegador não registrada). Como a homologação é em produção (D-003), os registros de teste passaram pelo histórico real e foram removidos depois.

### Web: evidência automatizada

- **19 critérios** (PDF-01 a 09, 11 a 15, 17 a 20 e 22) com Jest, emulador do Firestore, `pdftotext`/`pdftoppm` (no CI desde o #95, E-036) e Chromium headless com rede externa bloqueada. Nenhuma requisição externa durante a geração (E-021).
- **Parciais:** PDF-10 (impressão física em cinza agora relatada pelo autor; A4 conferido por `pdfinfo`), PDF-16 (compartilhamento só na Web) e PDF-21 (sem leitor de tela real).
- **Volume** (Jest, CPU de servidor, **não é celular**): 3.000 registros geraram 99 páginas e 500 KB em cerca de 1,48 s ([pdf-relatorio §8.3](../pdf-relatorio.md)).
- **Defeitos achados pela verificação:** vazamento A → B → A e falta de `aria-checked` (E-020); prazo que não cobria o import do jsPDF, corrigido no #97 (E-037).

### Android (P3, #100)

- Implementado com `expo-print`; testes com `expo-print`, `expo-sharing` e sistema de arquivos **simulados** (1.094 aprovados e 3 pulados, reportado) e aproximação em Chromium, que **não equivale** ao WebView do aparelho.
- Na aproximação: exemplo da spec correto, 400 de 400 linhas, cabeçalho repetido, zero requisições, PNG em cinza distinguível; 3.000 registros em 0,75 s no servidor.
- Nenhum critério validado; 11 demonstrados no APK em 30/11 (E-089, §7.9.3). Roteiro em [pdf-android §9](../pdf-android.md#9-o-que-o-autor-precisa-conferir-no-aparelho-samsung).

## 7.6 Qualidade, testes e preservação do legado

| Momento | Testes do app | Fonte |
|---|---|---|
| Baseline do legado, 26/10/2026 | 45 suítes, 384 testes (execução local) | TASK-01 |
| Unificação, 27/10/2026 | 64 suítes, 691 testes (execução local) | `tasks.md` |
| CI do PR [#95](https://github.com/RamonMenz/bp-tracker/pull/95), árvore idêntica à de `staging @ 9de7d90` | **85 suítes, 1.001 testes, 1.001 aprovados, nenhum pulado**; Functions, Rules (emulador) e Bridge OCR verdes | Log do job *App* (run `45928245875`) |
| CI do PR [#103](https://github.com/RamonMenz/bp-tracker/pull/103) (`staging` → `main`), árvore idêntica à de `staging @ f8cfdee` | **91 suítes (90 aprovadas, 1 pulada) e 1.134 testes (1.131 aprovados, 3 pulados)**; os 3 pulados são, por inferência, a aproximação opt-in em Chromium do PDF Android; Rules 94/94 em 3 suítes; Functions e Bridge OCR verdes | Logs dos jobs *App* e *Rules* (run `46077186975`) (E-044) |
| CI do PR [#112](https://github.com/RamonMenz/bp-tracker/pull/112) (`staging` → `main`), árvore idêntica à de `staging @ 525289b` | **94 suítes (93 aprovadas, 1 pulada) e 1.188 testes (1.185 aprovados, 3 pulados)**; Rules 107/107 em 4 suítes; Functions e Bridge OCR verdes | Logs dos jobs *App* e *Rules* (run `46203560107`), conferidos nesta redação (E-057) |

O CI do #93 tinha 8 testes pulados: a conferência do conteúdo do PDF com poppler (E-031, E-032, Q-015). O PR #95 passou a instalar `poppler-utils` no runner e faz o teste **falhar** no CI se o poppler faltar. No #95 nenhum teste foi pulado, o que **supera Q-015 no CI**. A suíte de rules no emulador passou de 86 testes no CI do #93 (E-031) para 94 no do #103, com os casos de escrita por voz (E-044), e para 107 no do #112, com os de fotografia (E-057). O job de rules teve falhas intermitentes por erro de transporte do gRPC no emulador, mitigadas no #111 (E-056). Testes e lint **não foram reexecutados** nesta redação: os números vêm dos logs do CI e dos documentos.

Preservação do legado: o CSV e `getAllReadings` não mudaram, os 129 testes do legado continuam verdes no PDF-01 e a abertura do app ficou igual antes e depois do PDF, medida no app sem login ([pdf-relatorio §9.6](../pdf-relatorio.md)). **Não houve** comparação de desempenho do registro manual antes e depois em aparelho (FOT-15, VOZ-18).

## 7.7 Marcos do TAP × realizado (sem retrodatação)

| Marco ([P103](../fontes/tap-aferi-v1.0.md#p103)) | Previsto | Realizado |
|---|---|---|
| Levantamento das alternativas | 22/09/2026 | Alternativas e descartes registrados nas specs em **26/10/2026** (`e62181a`). Segundo o autor, o TAP foi apresentado em aula, ajustado com a orientadora, entregue e avaliado com nota máxima (E-087). |
| PoCs e decisão técnica formalizada | 06/10/2026 | **Não atendido no prazo.** Decisão registrada em 26/10; PoCs isoladas em 27/10 (`7fbe137`). P02 aberta |
| Apresentação | 13/10/2026 | Não houve apresentação; segundo o autor, conversa de acompanhamento com a orientadora, sem objeções (relato, sem registro escrito). |
| Modalidades integradas e casos coletados | 27/10/2026 | **Não atendido no prazo.** Em 27/10 havia clientes isolados (PR #62). A voz entrou no produto em **27/11/2026** (#99, #101) e a fotografia Web experimental em **28/11** (#110), atrás de flags desligadas e sem validação; nenhum corpus rotulado. Acompanhamento consolidado em 27/10 (TASK-19); a demonstração de 28/10 não ocorreu; em 27/10, o autor apresentou à orientadora o Relatório de Acompanhamento, entregue e avaliado com nota máxima (relato) |
| Comparação concluída; apresentação e ajustes ([P096](../fontes/tap-aferi-v1.0.md#p096)) | 10/11/2026 | **Não atendido.** Até 28/11 nenhuma comparação; em **28/11**, comparação de laboratório Tesseract.js × H-seg com 20 fotos (E-052), que não é a TASK-20. Não houve apresentação; conversa de acompanhamento, sem objeções (relato). |
| PDF operante; referencial, método e desenvolvimento redigidos | 24/11/2026 | **Não atendido no prazo.** PDF Web no produto em **26/11** (#87) e validado pelo autor depois (E-045, 27/11); PDF Android implementado em **27/11** (#100), sem validação. Referencial, método e desenvolvimento redigidos em **27/11** (#96) e atualizados em 28/11. A atividade avaliativa 02 não ocorreu em 24/11; segundo o autor, o cronograma da disciplina mudou. |
| Atividade avaliativa 03 | 08/12/2026 | Segundo o autor, a entrega na plataforma (código, relatório técnico final e pitch narrado, um vídeo de até 5 minutos) vence em **01/12/2026, 23:30**, e a apresentação de 08/12 foi dispensada (relato, E-085, M-006). Diverge de [P100](../fontes/tap-aferi-v1.0.md#p100) |
| Encerramento | 15/12/2026 | Segundo o autor, o ciclo se encerra com a entrega de 01/12; nada previsto para 08/12 e 15/12, salvo convocação da orientadora (Q-041) |

Não se presume prorrogação de nenhum marco (TAP [P110](../fontes/tap-aferi-v1.0.md#p110); Q-003).

## 7.8 Esforço e custo

Horas: **estimativa do autor entre 50 e 100 h, sem registro** (D-026); não é medição. Despesas incrementais do projeto: **R$ 0,00**. Ferramenta paga preexistente usada no desenvolvimento: assinatura Claude Pro, R$ 110,00 por mensalidade, declarada **à parte**; se contada pela mensalidade inteira, o total é R$ 110,00 e o saldo do teto de R$ 300,00 (P048) é R$ 190,00. O TAP previa licenças a R$ 0 (P077), por isso os dois números são apresentados. Nenhum serviço pago de reconhecimento ou de geração foi contratado na arquitetura escolhida.

## 7.9 Ensaios do autor em 30/11 e 01/12

Relatos do autor, conduzidos com um chat de instrução de testes que só lia o repositório e devolvia blocos sanitizados; transcritos para o ledger (E-078 a E-100, E-104 e E-105). Um autor, um celular Samsung (Android 17/API 37), um PC (Windows 11, Chrome 158.0.8127.89), conta de teste, dados e frases **sintéticos**. Nível: **demonstrado (relato do autor)**.

### 7.9.1 Fotografia Web: rodada ao vivo com critério pré-registrado (Q-037)

Produção `ea5247e` do início ao fim, aparelho G-Tech BSPII, memória do aparelho em ordem, uma tentativa por medição e condições em rodízio. Critério do [laboratório §11.2](../fotografia-lab.md#112-critério-de-sucesso-pré-registrado-agora-antes-das-fotos-novas): zero número errado apresentado como válido, zero falso positivo com o aparelho desligado, amostra mínima e par SIS/DIA exato em pelo menos 60%. Agregados reconferidos por script a partir das linhas do relato (E-079).

| Medida (modelo certo) | Resultado |
|---|---|
| Tentativas com o visor ligado | 31, de 28 medições distintas |
| Campos | 93: **48 certos, 1 errado, 44 vazios** |
| Par SIS/DIA exato | 14 de 31 (45%) |
| Aparelho desligado | 3 tentativas, 0 falso positivo |
| Taxa de errado por campo | 1/93 ≈ 1,1%; IC 95% (Clopper-Pearson) de 0,03% a 5,9% |
| **Veredito** | **"Não funcionou"**: um errado-válido viola a condição necessária. Sem ele, seria "parcial" (par abaixo de 60%) |

| Condição | Pares exatos | Observação |
|---|---|---|
| Lâmpada | 6 de 6 | 15 de 18 campos certos |
| Inclinado | 3 de 5 | |
| Sombra | 3 de 5 | |
| Reflexo | 1 de 4 | |
| Janela | 1 de 7 | inclui o único erro (sistólica, com reflexo) |
| Longe | 0 de 4 | **desvio de protocolo**: o aparelho inteiro foi enquadrado na guia, que é do visor, por instrução ambígua do chat de testes |

Sem as quatro tentativas "longe", ficam 27 tentativas, 81 campos (48 C, 1 E, 32 –) e 14 de 27 pares (52%); o veredito não muda. Com o modelo errado de propósito (fora do denominador, D-023), 3 tentativas tiveram 6 campos certos, nenhum errado e 3 vazios; não permitem concluir nada (E-081). Comportamento compatível com FOT-03, FOT-06, FOT-07 (cancelar durante o processamento foi testado depois, na S3b, E-100) e FOT-16: cancelar, tirar outra, trocar de aba, Home e sair na revisão não gravaram nada e apagaram o indicador da câmera; a única confirmação gerou exatamente um registro, depois apagado (E-080). **Limites:** a versão v2 foi ajustada nas 20 fotos do laboratório; a rodada não foi cega; um aparelho, um autor, condições subjetivas.

**Guardrails (S3b, fora da contagem):** recusar a câmera, valor inválido, toques repetidos, cancelar durante o processamento, lente coberta e modo avião se comportaram como previsto; nada foi salvo sem confirmação (E-100). Não se testou abrir a fotografia pela primeira vez já offline.

### 7.9.2 Voz

| Frase sintética | Android (APK), 1ª tentativa | Web (Chrome do PC), 1ª tentativa |
|---|---|---|
| F1 | Falhou: "hipóteses diferentes" | Ok |
| F2, F3 | Ok | Ok |
| F4 | Falhou (vazio); acertou depois de cerca de 3 tentativas | Ok |
| F5 | Escala incerta, campos vazios (esperado) | Idem |
| F6, F7 | Mais de uma medição, vazios (esperado) | Idem |
| F8 | "Nenhuma medição identificada", sem revisão (seguro, diferente do esperado) | Revisão aberta com os números na ordem dita e erro que bloqueia a confirmação |
| F9 | Sem revisão (esperado) | Idem |
| F10 | Sem revisão (esperado) | "Tempo de voz excedido", nada salvo |

Nas duas plataformas: erro de validação bloqueia a confirmação; a confirmação gera exatamente um registro; cancelar não grava; trocar de aba, Home, alarme e bloqueio de tela não retomam a escuta; offline, a revisão abre e o registro entra uma única vez quando a rede volta (E-090, E-092). No Android, a recusa do microfone mostra a mensagem genérica de "interrompida"; na Web, a específica de permissão negada. No Chrome do celular, a voz Web fica indisponível porque o navegador responde `unavailable` (E-075, E-082). A diferença de acerto entre PC e Android **não** é uma comparação controlada: motores, microfones, ambientes e ritmo de fala diferem e houve uma tentativa por frase (E-093). Explorando sem contagem formal, falar pausadamente ("doze. por. oito") acertou em cerca de 9 de 10 vezes no Android; a explicação pelo consenso de hipóteses é hipótese.

### 7.9.3 Relatório PDF

- **Android (APK `055bd125`), primeiro uso em aparelho:** com o kit sintético, médias conferem com a spec (D1: N 3, 130,0/90,0 e pulso 70,0 com N 2; D1–D3: N 5, 128,2/88,0 e pulso 69,0 com N 4); nome do arquivo, rodapé com paginação e fuso, gráfico de 3 dias, sessão de duas leituras, observação de 280 caracteres e texto especial literal; cancelar a folha de compartilhamento sem erro; em modo avião, o relatório é preparado e **declara** "Cobertura não confirmada" (PDF-19). Em escala de cinza o documento ficou legível, e a página mede 594,96 × 840,96 pt, cerca de 0,1 mm a menos na largura e 0,3 mm na altura do A4 exato, por causa não verificada (E-098); o "(continua)" não é alcançável pela interface, porque a observação tem no máximo 280 caracteres (E-088, E-089).
- **Web (Chrome do PC):** os mesmos números, a prévia embutida (D-009), dia vazio sem PDF, período inválido bloqueado e toques repetidos ignorados. A URL ficou clicável no visualizador do Chrome, mas o arquivo não tem anotação de link: o clique vem do visualizador (E-091). No Chrome do celular, os mesmos números, com a prévia só em texto, como prevê D-009 (E-097). A página da Web é A4 exato e legível em cinza (E-098).

### 7.9.4 Divergências observadas

Os documentos pedem observação "com mais de 600 caracteres", mas o limite do produto é 280; o "Exportar CSV" fica abaixo do botão do PDF, não ao lado; "aguardando sincronização" só aparece com a rede de volta; o registro pendente não aparece no Histórico enquanto offline; F8 e a recusa do microfone têm tratamentos diferentes no Android e na Web; no Android, "Tentativa de voz interrompida" pode aparecer depois de a medição estar confirmada; na fotografia, "Confira os valores abaixo." aparece junto da mensagem de nada lido (E-094). Nenhuma foi corrigida antes da entrega.

### 7.9.5 Produção: o que a consulta do autor mostrou

O Console do Firebase mostrou as rules publicadas e aceitando `source` `photo` e `voice`, iguais às do repositório, e a Vercel publica a `main` (E-099). **Nenhuma Cloud Function está implantada**: o projeto está no plano gratuito, e as Functions exigem um plano com faturamento. Pela leitura do código, isso tem duas consequências no **legado** (P044), fora da avaliação do ciclo: os lembretes por push não seriam enviados, e **a exclusão de conta não apagaria as medições**, porque o app depende de um gatilho do servidor para isso, embora a tela diga ao usuário que tudo foi apagado (E-101). Não foi testado. Até haver correção, "Excluir minha conta" não deve ser usado em produção (Q-046).

### 7.9.6 Versão entregue

A versão entregue inclui, por decisão do autor, a conta conectada em Ajustes (#128) e a luz de apoio na fotografia Web (#129), que **foram demonstradas em um aparelho em 01/12** (relato do autor; TalkBack não testado; D-040). Os resultados das seções 7.9.1 a 7.9.4 são da versão `ea5247e` e não se transferem automaticamente para a nova. O release #132 foi mesclado na `main` como **`1ad16dd`**, e o deploy de produção publicou esse commit (relato do autor; commit conferido no Git, E-103). Regressão em 01/12, no Chrome 158 de um Samsung Galaxy S25 FE, conta de teste: checagem S0, registro manual, PDF D1, uma captura de fotografia, conta em Ajustes e limpeza compatíveis (E-104, relato do autor); voz, salvar depois da fotografia e TalkBack não foram regredidos.

**Luz de apoio: ensaio exploratório (01/12, E-105).** No mesmo aparelho, a luz estava disponível, ligou e apagou pelo botão, apagou ao capturar, ao cancelar e ao trocar de aba, e reabriu apagada. Em 5 capturas com a luz ligada, variando a luz do cômodo, a janela e a inclinação, foram 15 campos: **12 certos, nenhum errado e 3 vazios**; nas três tentativas com campo vazio houve reflexo do próprio flash no visor, embora, pelo relato, na altura de outro campo. É um ensaio **exploratório**: n = 5, um aparelho, sem pré-registro, sem gabarito independente (a comparação com o visor é do autor), com medições variadas sem contagem, todas canceladas antes de salvar, e **sem comparação com a Q-037**. Indica, mas não demonstra, que a luz de apoio reduz o problema do reflexo ambiente.
