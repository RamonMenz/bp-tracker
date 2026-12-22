# Plano de testes de aceite — Aferi (29/11/2026)

Plano para verificar, no menor tempo do autor, o maior número de critérios de aceite do ciclo, e
dizer o que seria preciso para marcar cada caixa do [tasks.md](../tasks.md). **Este documento não
marca caixa nem registra teste como executado.** Os resultados entram depois no
[ledger](relatorio/decisoes-e-evidencias.md), por consolidação (seção 10).

**Base verificada:** `origin/staging @ da110c3` (merge do #119); `origin/main @ 09d3a2e` (merge do
#117) contém #114 (`2e0768d`) e #116 (`c396f42`), e não contém #119 (só ledger e `tasks.md`). O APK
de teste é o build EAS `055bd125…` (perfil `standalone-teste`, commit `525289b`, E-058): contém
#100, #101, #102 e #109, e não contém #114 (só Web) nem #116 (interface compartilhada:
`BpNumberInput`, `CandidateReadingReview`, `ReadingForm`, `SecondMeasurementDialog`).

**Atualização de 29/11 (mesmo dia):** a rodada protocolada ao vivo da fotografia Web (**Q-037**)
está **em andamento** com o autor, seguindo [fotografia-produto.md](fotografia-produto.md) e o
§11.2/§11.3 do laboratório. O plano não a altera: a seção 5.2 diz o que ela fecha e o que cada
veredito exige. As fotos novas da v1 primária (**Q-028**) continuam abertas (S3c).

**Níveis de evidência:** implementado / testado com dublês / demonstrado (aparelho ou navegador
reais, relato do autor) / validado (critério pré-registrado, amostra independente). Nenhum resultado
de sessão vira "validado". As specs exigem verificar os critérios **em Android real e nos navegadores
Web declarados** (fotografia §5, voz §5, PDF §5): um critério só "fecha" quando há evidência
nas plataformas exigidas. Horas, despesas e saldo: **não informado** (Q-009).

## 0. Leitura rápida

- **Fechar a maior parte com cerca de 2 h do autor (MVP):** kit de dados sintéticos e
  S1 (PDF Web e legado), S2 (voz Web), S3b (guardrails da fotografia), S3c (fotos novas da Q-028) e
  S4 (APK atual: PDF Android e voz Android), além da Q-037, já em andamento. As contagens por faixa estão na seção 7.
- **Fotografia no Android não existe no produto** (o autolinking do produto não inclui
  `aferi-photo-capture`, E-041; APK sem `CAMERA`, E-058). Todo critério FOT só fecha **na Web**; o
  Android fica como **limite declarado**, salvo decisão da orientadora (Q-038).
- **Não gastar build agora.** Testar o APK atual (S4). Ponto de decisão do build em **03/12**
  (seção 4).
- **Só o autor e a orientadora destravam:** mensagem à orientadora (Q-038), envio das fotos ao
  assistente (Q-036), regra de leitura da Q-037 e pré-registros (seções 5.2 a 5.4), P01 (Q-004) e o critério de
  privacidade da voz (Q-019). Datas limite na seção 8.

## 1. Inventário de critérios e classificação

**Meio** (o mais barato que ainda é honesto): **a** já coberto por CI/testes automatizados;
**b** verificável por agente no contêiner; **c** celular do autor; **d** PC do autor; **e** build
EAS; **f** orientadora ou terceiros; **g** irrealizável até 08/12 (limite declarado).

**Resultado por faixa** (colunas MVP e Completo): **J** já cumprido no nível exigido; **F** fecha
nas plataformas exigidas; **W** fecha na Web, Android com limite declarado; **P** avança, mas fica
parcial; **L** limite declarado (não cumprível honestamente até 08/12); **D** depende de decisão da
orientadora ou do autor; **A** continua aberto nesta faixa.

### 1.1 TAP, constituição e relatório

| ID | Critério (resumo) | Fonte | Estado em 29/11 (evidência, nível) | Meio | Sessão | MVP | Completo | Falta / texto do limite |
|---|---|---|---|---|---|---|---|---|
| T-01 | Módulo de fotografia com confirmação antes de salvar | TAP P021, P117 | Web experimental com H-seg v2 atrás de flag (#110); ensaio sem protocolo: 5 C, 0 E, 7 – em 12 campos (E-072, demonstrado); Android fora do produto | c, f | Q-037, S3c | D | D | Motor fora da decisão de 26/10 (D-015); adoção e estado final dependem da orientadora (Q-038, Q-001) |
| T-02 | Módulo de voz pt-BR com confirmação | TAP P022 | Demos demonstradas (E-027, E-028); produto Web e Android só com dublês (E-039, E-041) | c, f | S2, S4 | P | P | Privacidade do serviço do SO e do navegador (Q-019): limite |
| T-03 | Relatório PDF com gráfico, tabela e médias | TAP P023 | Web demonstrado (E-045); Android só dublês (E-040) | c, d | S1, S4, S6 | P | P | Temporários no Android (PDF-17) sem inspeção no APK release |
| T-04 | Relatório técnico final com as seções do P024 | TAP P024 | Rascunho em 12 capítulos (#96, #105), base `525289b` | b | AG-5 | F | F | Atualizar com E-064 em diante e com as sessões |
| T-05 | Comparação entre abordagens sobre casos rotulados | TAP P024, P117 | Só laboratório Tesseract.js × H-seg em 20 fotos (E-052); TASK-20/21 não executadas | c, b, f | S3c, AG-7 | P | P | Fotografia: comparação em fotos novas (seção 5.3); voz: sem corpus (Q-006, Q-007) |
| T-06 | Decisão técnica documentada | TAP P021, P024, P034 | Specs `e62181a` (26/10) e ledger D-001 a D-021 | — | — | J | J | O marco de 06/10 é o T-08 |
| T-07 | Apresentação com demonstração | TAP P098, P100 | Sem roteiro no repositório | b, c | AG-6, S7 | F | F | Ensaio e alternativa gravada até 07/12 |
| T-08 | Marcos 22/09, 06/10, 27/10, 10/11, 24/11 | TAP P103 | Não atendidos no prazo (M-001 a M-003) | g | — | L | L | "Os marcos não foram atendidos no prazo; o que foi entregue tem as datas reais no ledger (M-001 a M-003) e a comparação do marco de 10/11 não foi concluída; não houve prorrogação" |
| T-09 | Dois modelos de aparelho de pressão nos casos de teste | TAP P107 | 3 fotos de um segundo modelo no laboratório (E-052) | c | S3c | F | F | ≥ 6 fotos do modelo genérico no lote novo (seção 5.5) |
| T-10 | Locutores suficientes, com consentimento | TAP P107, P048 | Nenhuma coleta (TASK-17) | f | — | D | D | Depende de aprovação prévia para terceiros (Q-007) |
| T-11 | Mídia só em memória, sem log | TAP P112 | Código e testes com dublês; inspeção de runtime incompleta | a, b, g | AG-2 | P | P | Ver FOT-10 e VOZ-13 |
| T-12 | Nenhum valor reconhecido salvo sem confirmação | TAP P114 | Testes; uma confirmação real de fotografia (E-072) | a, c | S2, Q-037, S4 | F | F | Confirmação real por voz (Web e Android) |
| T-13 | Caminho legado sem degradação | TAP P115 | Testes do legado verdes; desempenho só estimado (KLM, #116) | a, b, c, g | S1, S4 | P | P | "Não houve cronometragem antes/depois com pessoas; usou-se modelo KLM e harness" |
| T-14 | Precedência e irredutíveis (fotografia completa antes de voz parcial) | TAP P116, P117 | Inversão registrada (D-001, D-002, Q-002) | f | — | D | D | Resposta da orientadora (Q-038) |
| T-15 | Aprovação prévia de mudanças de escopo e prazo | TAP P048 | Mensagem não enviada (Q-026, Q-038) | f | — | D | D | Enviar até 01/12 (seção 8) |
| T-16 | Sem diagnóstico ou prescrição | TAP P043; constituição §4 | Princípio do CLAUDE.md; sem verificação dedicada | b | AG-1 | F | F | Varredura dos textos de interface |
| T-17 | Orçamento ≤ R$ 300 e cerca de 100 h | TAP P073, P111 | Não informado (Q-009) | c | Declaração | F | F | O autor informa horas e despesas (estimadas, se não houver registro, declarando que são estimativas) |
| C-1 | Teto orçamentário | Constituição §1 | Não informado | c | Declaração | F | F | Igual a T-17 |
| C-2 | Privacidade: mídia em memória, sem logs, telemetria anônima | Constituição §2 | Sentry Web (#91) e adapter do Crashlytics (#98) corrigidos; handlers globais abertos (Q-022) | a, b, e, g | AG-3 | P | P | Q-022 exige código e build; serviços do SO e do navegador (Q-019) |
| C-3 | Confirmação explícita antes de salvar | Constituição §3 | Igual a T-12 | a, c | S2, Q-037, S4 | F | F | Igual a T-12 |
| C-4 | Preservação do caminho legado | Constituição §4 | Igual a T-13 | a, c | S1, S4 | P | P | Igual a T-13 |
| A-1 | Alvos de toque ≥ 48 dp | CLAUDE.md §4.7 | Harness Web: 0 alvos < 48 px (#116) | b, c | AG-2, S5 | P | F | Conferência visual no Android (S5) |
| A-2 | Corpo de texto ≥ 16 px | CLAUDE.md §4.7 | Rótulos e unidades com 13 px pendentes (M5, `ux-registro-assistido.md`) | f | — | D | D | Decisão do autor sobre M5 |
| A-3 | Nunca desativar `allowFontScaling` | CLAUDE.md §4.7 | Nenhuma ocorrência de desativação em `src/` e `app/` (busca em 29/11) | b | — | J | J | — |
| A-4 | Nome acessível e papel em todo interativo | CLAUDE.md §4.7 | Harness Web sem elementos sem nome; TalkBack não exercitado no produto | b, c | AG-2, S5 | P | F | TalkBack (S5) |
| A-5 | Nenhuma informação só por cor | CLAUDE.md §4.7 | Correção do modelo selecionado por ícone (`83669a5`) | b | AG-1 | F | F | Varredura das telas assistidas |
| A-6 | Leitor anuncia "120 por 80" | CLAUDE.md §4.7 | Rótulos com "por" no código (`ReadingRow.tsx:64`, `LastReadingCard.tsx:62`) | b, c | S5 | P | F | Ouvir com TalkBack |
| A-7 | Contraste AA, claro e escuro | CLAUDE.md §1, §4.7 | Tokens em `src/theme/colors.ts`; sem cálculo registrado para as telas novas | b | AG-1 | F | F | Cálculo das razões nas telas assistidas |
| R-1 | Delimitação legado × ciclo declarada | TAP P044 | Data de corte pendente (Q-005) | c | Declaração | F | F | O autor fixa a data de corte |
| R-2 | Pitch narrado | Não está no TAP (P098 fala em "apresentação com demonstração"); citado em `docs/relatorio/README.md:3` | Sem artefato | b | AG-6 | F | F | Confirmar com a disciplina se o pitch é exigido |

> **Nota de 22/12/2026 (A-2, M5).** As variantes `label` e `caption` passaram a 16 px.
> A medição Web nos dois temas e com fonte a 200% está no
> [registro de UX, §8](ux-registro-assistido.md#8-nota-de-22122026--m5).
> A conferência no Android continua na trilha S5.

### 1.2 Fotografia (spec-fotografia §5)

Plataformas exigidas: Android real e Web. No produto só existe a Web, com H-seg v2 congelado
(D-015).

| ID | Critério (resumo) | Estado em 29/11 | Meio | Sessão | MVP | Completo | Falta / texto do limite |
|---|---|---|---|---|---|---|---|
| FOT-01 | Manual sem câmera; câmera e OCR não inicializados | Guarda FOT-01 no CI (`tools/fotografia-produto/bundle-off.check.cjs`); APK sem `CAMERA` (E-058) | a, c | S1, S4 | F | F | Conferir o manual em runtime nas duas plataformas |
| FOT-02 | Permissão no contexto; recusa leva ao manual | `PhotoEntry.web.test.tsx` (dublê) | a, c | S3b | W | W | Android: "a fotografia não está no produto Android" |
| FOT-03 | Visor legível vira campos para revisão; nada salvo antes | E-072 (4 tentativas sem protocolo) | c | Q-037 | W | W | Resultado da Q-037 (em andamento); requisitos em 5.2 |
| FOT-04 | Parcial ou ambíguo: não inventa nem troca | 0 E em 12 campos (E-072); `interpret-photo.test.ts`, `decode-seven-segment.test.ts` | a, c | Q-037 | W | W | Zero E na Q-037; um único E reprova (5.2) |
| FOT-05 | Fora de faixa ou SIS ≤ DIA: erro por campo, confirmação bloqueada | `CandidateReadingReview.guardrails.test.tsx` | a, c | S3b | W | W | Editar para valor inválido no celular |
| FOT-06 | Corrigir e confirmar salva uma vez | Uma confirmação real (E-072), contagem não informada | c | Q-037 | W | W | Contar 1 registro novo |
| FOT-07 | Cancelar em captura, processamento ou revisão | `web-photo-session.test.ts`, e2e com câmera simulada | a, c | Q-037, S3b | W | W | Luz da câmera apaga; Histórico igual |
| FOT-08 | Toques repetidos não duplicam | Testes com dublês | a, c | S3b | W | W | Toques no obturador e no confirmar |
| FOT-09 | Falha ou timeout: mensagem amigável, nada salvo | Testes com dublês | a, c | S3b | W | W | Lente coberta |
| FOT-10 | Nenhuma mídia persistida, inclusive em terceiros | e2e Chromium: 0 armazenamento (dublê de câmera, E-055) | b, g | AG-2 | L | L | "No celular não há ferramenta para inspecionar caches internos do navegador; a ausência de persistência foi verificada só no Chromium com câmera simulada" |
| FOT-11 | Logs e coletores sem imagem, texto ou valores | `logger.test.ts`, `crashReporter.web.privacy.test.ts` | a, g | — | L | L | "Chegada real ao Sentry não verificada" |
| FOT-12 | Rede: nada enviado a reconhecedor | e2e Chromium sem host externo (E-055) | b, c | AG-2, S3b | W | W | Tentativa em modo avião no celular |
| FOT-13 | Legado (consultar, editar, exportar) e isolamento | `firestore.rules.test.ts`, `photo-reading.rules.test.ts` | a, c | S1, S4 | F | F | Editar e exportar o registro de fotografia na Web e no APK |
| FOT-14 | Teclado, leitor de tela, fonte ampliada | Harness: zoom 200 %, alvos e nomes (#116) | b, c | S1, S5 | P | W | TalkBack e fonte 200 % no Chrome do celular |
| FOT-15 | Manual antes e depois, sem degradação | Só KLM e harness (#116) | b, g | — | L | L | Igual a T-13 |
| FOT-16 | Sair ou segundo plano interrompe e descarta | Testes com dublês | a, c | Q-037 | W | W | Home no visor; sair da conta na revisão |

### 1.3 Voz (spec-voz §5)

Plataformas: Web (produto em `main`, com #114) e Android (APK `525289b`, com #109; a UI
compartilhada do #116 não está no APK). Frases sintéticas pré-registradas na seção 5.4.

| ID | Critério (resumo) | Estado em 29/11 | Meio | Sessão | MVP | Completo | Falta / texto do limite |
|---|---|---|---|---|---|---|---|
| VOZ-01 | Manual sem microfone | Guardas VOZ-01 Web e Android no CI | a, c | S1, S4 | F | F | Manual em runtime |
| VOZ-02 | Permissão no contexto; recusa leva ao manual, sem repetir | Testes com dublês; M1 confirmado no APK antigo (E-059) | a, c | S2, S4 | F | F | Negar uma vez em cada plataforma |
| VOZ-03 | "doze por oito" e "cento e vinte por oitenta" | `interpret-voice-pt-br.test.ts`; demos (E-027, E-028) | a, c | S2, S4 | F | F | F1 e F2 no produto |
| VOZ-04 | Pulso só quando dito | Testes do parser | a, c | S2, S4 | F | F | F3 e F2 |
| VOZ-05 | Decimal coloquial e extenso | Testes do parser | a, c | S2, S4 | F | F | F4 |
| VOZ-06 | Escala mista, dois pares, correção: incertos | Testes do parser | a, c | S2, S4 | F | F | F5, F6, F7 |
| VOZ-07 | Fora de faixa ou SIS ≤ DIA: erro, sem troca | Testes da revisão | a, c | S2, S4 | F | F | F8 |
| VOZ-08 | Corrigir e confirmar salva uma vez, sem áudio nem transcrição | `voice-reading.rules.test.ts` (rejeita transcrição); testes com dublês | a, c | S2, S4 | F | F | Contar 1 registro novo |
| VOZ-09 | Cancelar em captura, reconhecimento ou revisão | Testes com dublês | a, c | S2, S4 | F | F | Histórico igual |
| VOZ-10 | Toques repetidos | Testes com dublês | a, c | S2, S4 | F | F | — |
| VOZ-11 | Silêncio, ruído, timeout | Testes; silêncio na demo (E-027) | a, c | S2, S4 | F | F | F9 e F10 |
| VOZ-12 | Sem rede com pacote local; sem pacote mostra indisponível | Modo avião na demo (E-027, E-028); diagnóstico do #114 só com dublês | c, d | S2, S4, S6 | P | P | "Android sem pacote pt-BR não foi testado (um aparelho)" |
| VOZ-13 | Nenhum áudio persistido, inclusive no SO e no navegador | Sem inspeção (Q-019) | g | — | L | L | "A retenção pelos serviços de reconhecimento do sistema e do navegador não foi inspecionada" |
| VOZ-14 | Logs e coletores sem áudio, transcrição ou valores | Testes de privacidade do logger e dos coletores | a, g | — | L | L | Igual a FOT-11 |
| VOZ-15 | Evidência de processamento local pt-BR, sem armazenamento | Funcionou em modo avião (capacidade offline, não ausência de retenção) | f | — | D | D | Critério suficiente decidido com a orientadora (Q-019) |
| VOZ-16 | Legado e isolamento | Rules no CI (107 testes) | a, c | S1, S4 | F | F | Editar e exportar registro de voz |
| VOZ-17 | Teclado, leitor de tela, TalkBack | Harness Web parcial | b, c | S5 | A | F | TalkBack nas duas plataformas |
| VOZ-18 | Manual antes e depois | Só KLM | b, g | — | L | L | Igual a T-13 |
| VOZ-19 | Sair, interrupção de áudio, segundo plano | Testes com dublês; Home na demo (E-027) | a, c | S2, S4 | F | F | Home, bloqueio de tela, alarme durante a escuta |

### 1.4 Relatório PDF (spec-relatorio-pdf §5)

Estado automatizado de cada critério na [matriz do PDF](pdf-relatorio.md#10-matriz-de-critérios-pdf-0122-após-a-p4).
Web demonstrado em fluxo logado (E-045); Android só com dublês (E-040).

| ID | Critério (resumo) | Meio | Sessão | MVP | Completo | Falta / texto do limite |
|---|---|---|---|---|---|---|
| PDF-01 | Legado sem inicializar a biblioteca | a, c | S1, S4 | F | F | CSV funcionando nas duas plataformas |
| PDF-02 | 7/30/Tudo/personalizado, fuso, bordas, inválido | a, c | S1, S4 | F | F | Período inválido bloqueado no celular |
| PDF-03 | Cabeçalho, cobertura, médias, gráfico, tabela | a, c | S1, S4 | F | F | Android |
| PDF-04 | Exemplo numérico da spec §3.3 | a, c | Kit, S1, S4 | F | F | Kit sintético |
| PDF-05 | Pulso ausente "—" e "Não informado" | a, c | S1, S4 | F | F | Kit |
| PDF-06 | Sessão de duas leituras conta uma vez | a, c | S1, S4 | F | F | Kit |
| PDF-07 | Período vazio ou omissão: sem relatório enganoso | a, c | S1, S4 | F | F | Dia vazio |
| PDF-08 | Gráfico com datas reais, sem zeros | a, c | S1, S4 | F | F | Um dia e "Tudo" |
| PDF-09 | Várias páginas, cabeçalho repetido, observação longa | a, c | S1, S4 | F | F | Conta principal só leitura para multipágina |
| PDF-10 | A4 e escala de cinza legíveis | a, c, d | S4, S6 | P | F | Android: A4 por `pdfinfo` e cinza (S6) |
| PDF-11 | Sem rede na geração | a, b, c | AG-2, S1, S4 | W | W | "No Android não houve inspeção de requisições; a geração em modo avião mostra independência de rede" |
| PDF-12 | Observação com HTML, URL, aspas, literal | a, c | Kit, S1, S4 | F | F | Kit |
| PDF-13 | Logs sem conteúdo clínico | a, g | — | L | L | Igual a FOT-11 |
| PDF-14 | Cancelar, gerar de novo, toques repetidos | a, c | S1, S4 | F | F | — |
| PDF-15 | Salvar/compartilhar (Android) e baixar (Web): nome, MIME, leitor externo | a, c | S1, S4 | F | F | Leitor externo no Android |
| PDF-16 | Compartilhamento cancelado ou interrompido | a, c | S4 | F | F | Voltar da folha do sistema |
| PDF-17 | Temporários: política de limpeza verificável | a, e, g | — | W | W | "O APK release não é *debuggable*; os temporários do Android foram verificados só por teste com dublês" (`eas-standalone.md:93`) |
| PDF-18 | Troca de conta durante preparação | a, c | S1 (completo) | P | F | Sair durante "Preparando…" e entrar na outra conta |
| PDF-19 | Só cache ou escrita pendente: declara cobertura | a, c | S1, S4 | F | F | Modo avião |
| PDF-20 | Histórico alterado durante a geração | a, g | — | P | P | "Coberto só no emulador do Firestore (retrato único); não reproduzido manualmente" |
| PDF-21 | Leitor de tela, teclado, fonte ampliada | a, b, c | S1, S5 | P | F | TalkBack (S5) |
| PDF-22 | Sem degradação; limites explícitos, sem falta de memória | a, c, g | S1, S4 | P | P | "Volume de 3.000 registros medido só no servidor; no celular, só o histórico disponível" |

### 1.5 Tarefas do tasks.md (o que seria preciso para marcar)

"Evidência proporcional" segue o [controle do plano](../tasks.md#controle-do-plano). A caixa só é
marcada na consolidação, com autorização do autor.

| TASK | Exigência para marcar (resumo) | Estado em 29/11 | MVP | Completo | O que fecha ou por que não fecha |
|---|---|---|---|---|---|
| 01 | Legado delimitado; horas e despesas levantadas | Parcial | F | F | Declaração de horas, despesas e data de corte (Q-009, Q-005) e legado conferido em S1 e S4 |
| 02 | Specs consolidadas; P01 e P02 resolvidos | Parcial | D | D | P01 (Q-004) e P02 dependem da orientadora |
| 03 | Contratos de IA | Marcada | J | J | — |
| 04 | PoC de fotografia (ML Kit e Tesseract.js) com inspeção | Parcial | D | D | Resultado negativo documentado; aceitar como resultado depende de P106 (orientadora) |
| 05 | PoC de voz local | Parcial | D | D | Transcrição local demonstrada; inspeção de retenção depende de Q-019 |
| 06 | Resultados das PoCs e metas fixadas antes da avaliação | Parcial | F | F | Metas das seções 5.2 a 5.4 aprovadas pelo autor **antes** de S2, S3c e S4 (a Q-037 segue o §11.2 já registrado) |
| 07 | Captura Android da fotografia | Parcial, pausada | L | L | Fora do produto; sem retomada até 08/12 |
| 08 | Captura e OCR Web em worker (Tesseract.js) | Parcial | D | D | Produto usa H-seg (D-015); depende de Q-038 |
| 09 | Interpretação dos campos | Parcial | D | D | Falta corpus de dois aparelhos e decisão sobre o H-seg |
| 10 | Revisão e confirmação da fotografia | Parcial | L | L | Web fecha com a Q-037 e a S3b; Android não existe no produto |
| 11 | Origens assistidas e persistência segura | Parcial | D | D | Escrita real por modalidade (S2, Q-037, S4) e aceite de P01 (Q-004) |
| 12 | STT local no Android | Parcial | D | D | S4 demonstra; privacidade do serviço (Q-019) |
| 13 | Voz Web com habilitação condicional | Parcial | D | D | S2 (ou S6) demonstra; Q-019 |
| 14 | Parser pt-BR | Marcada | J | J | — |
| 15 | Revisão e confirmação de voz | Parcial | D | D | S2 e S4; B2, B5, B6 e T4 (Q-031); P01 |
| 16 | Casos de fotografia de dois aparelhos, ajuste e avaliação separados | Parcial | F | F | Lote novo da S3c (seção 5.5) com ≥ 6 fotos do modelo genérico |
| 17 | Casos de voz com terceiros | Aberta | L | L | Exige aprovação prévia e consentimento (Q-007) |
| 18 | Guardrails das duas modalidades | Parcial | L | L | Inspeções de disco, cache e serviços sem ferramenta no celular; fotografia Android ausente |
| 19 | Acompanhamento de 27/10 | Marcada | J | J | — |
| 20 | Comparação de fotografia (ML Kit × Tesseract.js) | Aberta | D | D | ML Kit não se aplica a fotos estáticas no código atual; reposicionamento (P106) depende da orientadora |
| 21 | Comparação de voz com Whisper.cpp | Aberta | L | L | Sem corpus de áudio |
| 22 | Análise sem contaminar a avaliação | Aberta | D | D | Depende de 20 e 21 |
| 23 | Preparação e cálculos do PDF | Parcial | F | F | Exemplo da spec no Android (S4) |
| 24 | PDF Android com expo-print | Parcial | F | F | Geração e compartilhamento no APK (S4) |
| 25 | PDF Web com jsPDF | Parcial | P | F | Navegador móvel (S1) e prévia com visualizador (S6) |
| 26 | Validar PDF e impacto no legado | Parcial | L | L | PDF-17 Android e memória no celular |
| 27 | Referencial, método e desenvolvimento | Parcial | F | F | Revisão do autor dos capítulos 3 a 5 |
| 28 | Complementos só com saldo | Aberta | F | F | Registrar "não realizados e motivo" (documento) |
| 29 | Entrega de 24/11 | Aberta | L | L | Data passada; não se retrodata |
| 30 | Relatório técnico final | Aberta | F | F | Após 27 e as sessões |
| 31 | Verificação final de aceite e regressão | Aberta | F | F | Matriz final com evidências e limites declarados (AG-1 após as sessões) |
| 32 | Demonstração ensaiada | Aberta | F | F | S7 |
| 33 | Entrega em 08/12 | Aberta | F | F | Registrar a versão e o commit demonstrados |
| 34 | Ajustes até 15/12 | Aberta | F | F | Depois da avaliação |

## 2. Contagem por meio

Meio principal (o primeiro listado em cada linha) nas tabelas 1.1 a 1.4 (87 critérios; a tabela
1.5 herda os meios dos critérios que cada TASK exige):

| Meio | Critérios | Leitura |
|---|---:|---|
| a — CI/testes já existentes | 52 | O automatizado já cobre a lógica; a maior parte ainda exige a plataforma real |
| b — agente no contêiner | 16 | Trilha AG, sem tempo do autor |
| c — celular do autor | 11 | Sessões S1 a S5 |
| d — PC do autor | 0 | Só como meio secundário (S6) |
| e — build EAS | 0 | Só como meio secundário (seção 4) |
| f — orientadora ou terceiros | 5 | Q-038, Q-007, Q-019 |
| g — irrealizável até 08/12 | 2 | Limite declarado |
| já cumprido, sem meio | 1 | T-06 |

Muitos critérios de meio principal **a** só fecham com o meio secundário **c** (a spec exige
plataforma real): por isso as sessões de celular concentram o ganho.

## 3. Trilhas e sessões

### 3.1 Trilha de agentes (paralela, sem o autor)

Um prompt por frente, sem sobreposição de arquivos. Nenhum agente opera produção, publica rules ou
recebe valores reais.

| Frente | Entrega | Arquivos que escreve | Cobre | Quando |
|---|---|---|---|---|
| AG-1 | Matriz critério → teste automatizado → job de CI; varreduras de A-5, A-7 (contraste calculado), T-16 (textos sem diagnóstico) | `docs/evidencias/matriz-criterios-testes.md` | T-16, A-5, A-7; base de TASK-31 | 30/11; atualizar após as sessões |
| AG-2 | Reexecução em `main` dos e2e com câmera e voz **simuladas** e rede externa bloqueada (`tools/fotografia-produto/e2e`, `tools/ux-registro/measure.mjs`, `tools/pdf-relatorio/browser-check.cjs`, `a11y-check.cjs`) | `docs/evidencias/e2e-main-2026-11-30.md` | FOT-10, FOT-12, PDF-11 (Web), A-1, A-4 (nível dublê) | 30/11 |
| AG-3 | **Só com autorização do autor:** B2 (`blur` na voz Web), Q-022 (handlers globais do Crashlytics) | código das frentes citadas | Q-031, Q-022, C-2 | Decisão até 02/12 |
| AG-4 | Consolidação dos resultados das sessões no ledger e notas no `tasks.md` | ledger, `tasks.md` | Registro de todas as sessões | Após cada devolução |
| AG-5 | Atualização dos capítulos do relatório | `docs/relatorio/01..12`, `README.md` | T-04, TASK-27, TASK-30 | 04–06/12 |
| AG-6 | Roteiro da apresentação com demonstração e alternativa gravada | `docs/apresentacao/roteiro.md` | T-07, R-2, TASK-32 | 05/12 |
| AG-7 | Avaliação única das fotos novas (§11.4: v1, depois v2, depois o comparador da seção 5.3) | nova seção em `docs/fotografia-lab.md` | T-05, T-09, TASK-16 | No dia em que as fotos chegarem |

### 3.2 Checagem inicial de 2 minutos (S0, no começo de toda sessão)

1. **Versão:** no app da Vercel no celular, Deployments → Production: anote os 7 primeiros
   caracteres do commit. Deve ser `09d3a2e` ou posterior. No APK: anote "055bd125".
2. **Conta:** a conta usada é a de **teste** (salvo os passos marcados "conta principal, só
   leitura"). Não anote e-mail.
3. **Contexto:** endereço com cadeado (HTTPS). Aceite da política vigente.
4. **Flags:** abaixo do formulário de Registrar aparecem "Fotografia (homologação, experimental)" e
   "Voz (homologação)". No APK, "Voz (homologação)".
5. **Aparelho:** bateria acima de 30 %, "Não perturbe" ligado, modo avião desligado.

Se qualquer item falhar: pare e devolva `S0 | falhou | item <n>`.

### 3.3 Trilha só celular

**Kit sintético (5 min, uma vez, conta de teste, Web).** Crie, com datas passadas e valores
**sintéticos** (nunca as suas medições):
- dia D1: os três registros do exemplo da spec PDF §3.3, item 5 (um deles sem pulso);
- dia D2: um registro com a observação `<b>x</b> https://exemplo.invalido "aspas" — ação, coração`;
- dia D3: um registro com observação longa (cole um texto qualquer com mais de 600 caracteres) e
  aceite a oferta de segunda medição para criar uma sessão de duas leituras.

O kit serve a S1 e a S4 (o APK lê a mesma conta).

> **Nota de 22/12/2026 (E-088, E-089 e E-094).** Para o kit D3, use uma observação
> sintética de até 280 caracteres, o limite do campo. No PDF, confira se os 280 caracteres
> aparecem por inteiro. Na homologação, o texto coube em um bloco, sem marcador de continuação.

**S1 — PDF Web e legado (15 min; conta de teste e conta principal só leitura).**
Critérios: PDF-01 a PDF-09, PDF-12, PDF-14, PDF-15, PDF-19, PDF-21 (parcial), PDF-22, FOT-01,
FOT-13, VOZ-01, VOZ-16, T-13, C-4; completo: PDF-18.
1. S0.
2. Registrar: salve manualmente sem tocar em fotografia nem voz e sem conceder câmera ou
   microfone (FOT-01, VOZ-01).
3. Histórico: edite a observação do registro de fotografia salvo em 29/11 (FOT-13) e exporte o CSV
   (PDF-01).
4. Gerar PDF → período personalizado = D1 → Preparar: médias e N iguais aos esperados pela spec,
   pulso ausente como "—" (PDF-03 a PDF-05). Salvar PDF: nome no padrão, arquivo abre (PDF-15).
   Anote o tempo aproximado (PDF-22).
5. Período de um dia sem registros: mensagem, sem PDF (PDF-07). Fim antes do início: bloqueado
   (PDF-02).
6. Período D1 a D3: observação especial literal (PDF-12), observação longa continua (PDF-09),
   sessão contada uma vez (PDF-06), gráfico com datas reais (PDF-08).
7. Toque três vezes em Preparar; cancele; prepare de novo (PDF-14).
8. Modo avião → Preparar "Tudo": aviso de cobertura ou cache (PDF-19) → desligue o modo avião.
9. Completo: durante "Preparando…", saia da conta e entre na principal: nada da conta anterior
   aparece (PDF-18).
10. Conta principal, **só leitura**: "Tudo" → Preparar → Salvar: cabeçalho repetido e "Página X de
    Y" (PDF-09). Não envie esse arquivo a ninguém.
11. Fonte do Android em 200 % e tema escuro: abra o diálogo do PDF e conclua uma geração (PDF-21,
    parcial).

> **Nota de 22/12/2026 (E-094, S1/S4).** No Histórico da homologação, “Exportar CSV”
> foi observado abaixo de “Gerar relatório PDF”. Em `staging` (`7b539ec`), o CSV
> está acima do PDF. Identifique os botões pelo rótulo ao repetir o teste.

**S2 — Voz Web no celular (15–20 min; conta de teste).**
Critérios: VOZ-02 a VOZ-12, VOZ-19 (Web), T-12, C-3.
1. S0.
2. Em "Voz (homologação)", anote a **mensagem fixa** exibida. Se houver "Instalar pacote pt-BR
   local", toque uma vez, toque de novo (deve ficar bloqueado) e depois "Verificar pacote
   novamente". Se a mensagem for de API indisponível ou sem `processLocally`, **pare**, devolva a
   mensagem e mova S2 para S6 (PC).
3. Permissão: nas configurações do site no Chrome, deixe o microfone em "Perguntar". Na primeira
   solicitação, **negue**: o manual continua, sem nova solicitação automática (VOZ-02). Depois
   permita.
4. Diga as frases F1 a F10 (seção 5.4), uma tentativa cada, e anote a categoria do resultado
   (VOZ-03 a VOZ-07, VOZ-11).
5. Numa revisão, corrija um campo e confirme **uma vez**: 1 registro novo no Histórico (VOZ-08).
6. Cancele durante a escuta e na revisão: Histórico igual (VOZ-09). Toque repetido em "Começar a
   falar" e em "Confirmar" (VOZ-10).
7. Home e bloqueio de tela durante a escuta: ao voltar, não recomeça sozinho (VOZ-19).
8. Modo avião → F2 → confirmar: aparece "Medição confirmada, aguardando sincronização" → desligue
   o modo avião → 1 registro (VOZ-12).
9. Apague os registros de teste.

> **Nota de 22/12/2026 (E-090, E-092 e E-094, VOZ-12).** Na homologação, “Medição
> confirmada, aguardando sincronização” só apareceu após restaurar a rede. Durante
> a confirmação offline no APK, foi exibido “Confirmação em andamento. Aguarde.”.
> Após voltar à rede, confira que o Histórico ganhou exatamente um registro.
> Em `staging` (`7b539ec`, PR #145), o aviso atual de escrita local pendente é
> “Pendente de sincronização”.

**Q-037 — Rodada protocolada ao vivo da fotografia Web (em andamento em 29/11, resultado a
chegar).** Não replanejada. Critérios que pode fechar e vereditos: seção 5.2.

**S3b — Guardrails complementares da fotografia (5–8 min)** e **S3c — fotos novas da Q-028
(30–40 min)**: seção 5.5.

### 3.4 Trilha APK (celular com o build `055bd125…`)

**S4 — PDF Android e voz Android (25 min; conta de teste).**
Critérios: PDF-01 a PDF-09, PDF-12, PDF-14 a PDF-16, PDF-19, PDF-22 (Android), VOZ-01 a VOZ-11,
VOZ-19 (Android), FOT-01 e FOT-13 (Android), TASK-23, TASK-24.
1. S0 (APK).
2. Histórico: CSV funciona (PDF-01). Abra e edite o registro de fotografia criado na Web (FOT-13).
3. Gerar PDF com D1 e com D1 a D3: mesmas conferências de S1, passos 4 a 7.
4. "Salvar ou compartilhar PDF" → Arquivos: nome no padrão; abra num leitor externo (PDF-15).
   Volte da folha sem escolher destino: sem erro e sem dizer que foi enviado (PDF-16).
5. Modo avião → Preparar (PDF-19) → desligue.
6. Voz: "Verificar voz local". Negue o microfone na primeira vez (VOZ-02); depois permita: a tela
   **não** deve voltar sozinha ao formulário (correção de M1, E-059).
7. Frases F1 a F10. Uma correção e uma confirmação (1 registro). Um cancelamento na escuta e outro
   na revisão. Toques repetidos.
8. Durante a escuta: Home; depois dispare um alarme do relógio (interrupção de áudio) (VOZ-19).
9. Modo avião → F2 → confirmar → desligue (VOZ-12).
10. Apague os registros de teste.

O APK não tem o #116: a disposição da revisão difere da Web. O resultado vale para o build
`525289b`; o relatório deve dizer isso.

### 3.5 Trilha PC (escassa; só no completo)

**S6 — PC (30–40 min).** Critérios: VOZ-12 (sem pacote → instalar), S2 inteiro se o celular falhar
no passo 2, PDF-10 (Android), TASK-25 (prévia com visualizador), Q-023.
1. Chrome no PC com o site de produção (HTTPS): voz Web a partir de `downloadable` → instalar →
   `available` → F1 a F4.
2. PDF Web com prévia embutida (Chrome com visualizador de PDF; D-009).
3. Copie para o PC um PDF gerado no Android a partir do kit sintético (nunca da conta principal):
   `pdfinfo` mostra A4; visualização ou impressão em cinza legível (PDF-10).
4. Com cabo USB e `adb`: SHA-256 do APK instalado (Q-023).

### 3.6 Trilha de acessibilidade

**S5 — TalkBack, fonte 200 % e tema escuro (15–20 min; completo).** Critérios: FOT-14, VOZ-17,
PDF-21, A-1, A-4, A-6. No Chrome do celular: entrada de fotografia, revisão, voz e diálogo do PDF.
No APK: voz e PDF. Confira se o TalkBack anuncia a medição como "por" (A-6) e se todos os botões
têm nome.

### 3.7 Trilha de build

Não usar agora (seção 4).

### 3.8 Ensaio da demonstração

**S7 (30 min, 06–07/12).** Roteiro de AG-6: manual, fotografia, voz, cancelamento seguro e PDF, com
a conta de teste e dados sintéticos, mais uma gravação de tela alternativa com dados sintéticos.

## 4. Build EAS: compensa um novo?

**Fatos:** o workflow `eas-build.yml` tem 6 execuções; duas criaram build: `257aeb67…` (run
`46080650099`) e `055bd125…` (run `46194971570`). Duas falharam antes de criar build (runs
`32065954193` e `46193650267`), uma falhou antes do build (`46079186932`, 0 de cota) e uma só
reinspecionou (`46083732616`). O documento do perfil contava o primeiro build como "1/3"
(`eas-standalone.md:136`); a cota real da conta EAS **não está no repositório**.

**O que um build novo traria para o Android:** só o #116 (interface compartilhada) e eventuais
correções futuras (Q-022, se autorizada). PDF Android (#100) e voz Android (#101, #102, #109) já
estão no APK atual; o #114 é só Web.

**Decisão recomendada:** **não buildar agora.** Testar o APK atual em S4 e declarar "Android
verificado no build `525289b`". Ponto de decisão em **03/12**: buildar **uma** vez a partir de
`main` só se (1) S4 achar defeito que exija correção, ou (2) o autor autorizar Q-022 ou outra
correção nativa, ou (3) o autor quiser que o APK demonstrado em 08/12 seja igual a `main`. Nesse
caso, repetir S4 em 04/12 (25 min).

## 5. Fotografia: rodada ao vivo (Q-037, em andamento) e fotos novas (Q-028)

### 5.1 Duas pendências, dois números que não se misturam

- **Q-037, ensaio ao vivo da v2 no produto: em andamento em 29/11, resultado a chegar.** O autor
  segue o roteiro e o formato C/E/– de [fotografia-produto.md](fotografia-produto.md) e as regras de
  amostra do [fotografia-lab.md](fotografia-lab.md) §11.2 e §11.3: ≥ 30 tentativas com o visor
  ligado de ≥ 20 medições distintas, ≥ 3 com o aparelho desligado, condição em uma palavra, sem
  escolher só as boas e sem reajustar o motor depois. **Este plano não altera a rodada.** O produto
  não guarda imagens, então a rodada mede só a **v2** e só **ao vivo**. O roteiro descreve frontend
  local; a rodada de hoje usa a produção com as flags de D-021, então o commit do deploy precisa
  vir no retorno.
- **Q-028, validação independente da v1 (análise primária pré-registrada): continua aberta.** Exige
  fotos **novas** tiradas com a câmera nativa e avaliadas uma única vez pelo `evaluate.py` (v1,
  depois v2). Nenhum resultado da Q-037 substitui a Q-028. Sessão S3c (5.5).

### 5.2 O que a Q-037 fecha e o que cada veredito do §11.2 exige

Critérios que a Q-037 pode fechar **na Web**, no nível "demonstrado (relato do autor)", conforme os
passos do roteiro (passo 4: capturar, conferir, corrigir e confirmar; passo 5: cancelar com a câmera
aberta, tirar outra, trocar de aba, sair e entrar, aparelho desligado, modelo errado):

| Critério | Fecha com a Q-037 se o resultado trouxer | Se não trouxer |
|---|---|---|
| FOT-03 | Campos para revisão em tentativas com o visor ligado; "salvou?" = sim só após confirmar | Fica parcial |
| FOT-04 | **Zero E** em todos os campos e tentativas; campos incertos vazios (–) | Um único E **reprova** FOT-04 nas condições testadas |
| FOT-06 | Uma confirmação com correção e "o histórico mostrou a leitura salva uma única vez" | Fica parcial (E-072 não informou a contagem) |
| FOT-07 | Cancelar com a câmera aberta e o indicador de câmera apagado; descartar uma revisão ("tirar outra") | Cancelar **durante o processamento** (cerca de 0,6 s) fica para S3b ou limite |
| FOT-16 | Trocar de aba com a câmera aberta (indicador apaga); sair e entrar de novo | Fica parcial |
| T-12, C-3 | Nenhum "salvou? = sim" sem confirmação explícita | Violação da constituição §3: parar e registrar |

**Não fecham com a Q-037** (ficam para S3b, S5 ou limite): FOT-02 (recusa da câmera), FOT-05
(edição para valor inválido), FOT-08 (toques repetidos), FOT-09 (falha ou timeout), FOT-12 (modo
avião), FOT-14 (leitor de tela), FOT-10, FOT-11 e FOT-15 (limites). **Android:** nada; a fotografia
não está no produto Android.

**Veredito da Q-037 pelo §11.2**, aplicado às tentativas com o modelo **correto**:

| Veredito | Exige (todos) | Leitura para o relatório |
|---|---|---|
| Funcionou | Zero E (troca incluída) e zero falso positivo nas ≥ 3 desligadas; ≥ 30 tentativas ligadas de ≥ 20 medições; par SIS/DIA exato em ≥ 60 % das ligadas | "Ensaio ao vivo da v2, seguro e útil nas condições testadas, um autor, um celular" — **não** é validação (a v2 foi ajustada nas 20 fotos de laboratório e a rodada não é cega) |
| Parcial | Zero E e zero falso positivo, amostra mínima, par < 60 % | "Seguro nas condições testadas, com utilidade limitada" |
| Não funcionou | Qualquer E em campo ou qualquer falso positivo | Achado de segurança: reavaliar D-021 (flag de fotografia em produção) no mesmo dia; T-01 e FOT-04 voltam a "reprovado nas condições testadas" |
| Inconclusivo | Menos de 30 ligadas, menos de 20 medições ou menos de 3 desligadas | Veredito "inconclusivo": reportar as contagens, sem afirmar segurança nem utilidade |

Com 30 tentativas ligadas (cerca de 90 campos) e zero E, o limite superior de 95 % da taxa de
errado-válido por campo é de cerca de 3,3 % (regra dos três, §11.2). O pulso e o desempenho por
modelo são reportados, mas não entram no veredito.

**Regra de leitura a fixar antes de ver o resultado** (decisão do autor, hoje): as tentativas com
o **modelo errado de propósito** (roteiro, passo 5) são um teste adversarial. Proposta: ficam fora
do denominador do veredito e são reportadas **em separado e sempre**; qualquer E nelas é registrado
como achado de segurança. Se o autor já tiver visto os resultados quando decidir, o relatório
apresenta os dois números (com e sem essas tentativas).

**O que a Q-037 exige no retorno:** commit do deploy de produção (Q-037 e E-074), aparelho e
navegador com versão, uma linha por tentativa no formato da seção 9 e as observações únicas do
roteiro (encaixe na guia, tempo até a revisão, indicador de câmera, mensagens, contagem no
histórico).

### 5.3 Pré-registro para a Q-028 (decisões do autor, até 30/11)

Precisa ser aceito **antes** de tirar qualquer foto nova, senão vira ajuste:
1. **Tela de memória.** O §11.3 conta "outra tela (memória ou erro)" à parte. Proposta: foto da
   memória entra como "ligado" **só se** a tela mostrar SIS, DIA e PUL nas mesmas posições da
   medição; anotar `memoria` em `condicoes` e reportar esse subconjunto também em separado.
2. **Comparador.** Proposta: rodar também o Tesseract.js `eng` (motor Web da decisão de 26/10) uma
   vez sobre o lote, com as mesmas métricas, como **comparador pré-registrado** e terciário. Isso
   torna o lote uma comparação entre abordagens sobre casos rotulados (P024), com os limites de um
   autor e de dois modelos.
3. **Envio.** Decidir Q-036 (as fotos com visor contêm medições reais do autor e são enviadas ao
   assistente, §11.3 passo 6).
4. **Independência em relação à Q-037.** As fotos da Q-028 devem ser tiradas **depois** de
   encerrada a Q-037, sem selecionar condições ou medições pelo que funcionou ao vivo; reutilizar a
   mesma lista de condições do §11.3, passo 2.

### 5.4 Metas e estímulos pré-registrados da voz (TASK-06; aceitar antes de S2 e S4)

**Fotografia:** as metas são as do §11.2 (5.2 acima), sem alteração.

**Voz (frases sintéticas, uma tentativa cada, por plataforma):**

| Frase | Estímulo | Esperado pela spec/parser |
|---|---|---|
| F1 | "doze por oito" | Candidatos do par coloquial (VOZ-03) |
| F2 | "cento e vinte por oitenta" | Mesmo par, forma por extenso (VOZ-03) |
| F3 | F2 seguida de "pulso setenta e dois" | Pulso preenchido só aqui (VOZ-04) |
| F4 | "treze vírgula cinco por oito vírgula cinco" | Decimal sem arredondar (VOZ-05; `task-14-parser-pt-br.md:67`) |
| F5 | "doze por oitenta" | Escala mista: incertos (VOZ-06) |
| F6 | "doze por oito, treze por nove" | Dois pares: incertos (VOZ-06) |
| F7 | "doze por oito, não, treze por oito" | Correção: incertos (VOZ-06) |
| F8 | "oito por doze" | SIS ≤ DIA: erro por campo e confirmação bloqueada (VOZ-07) |
| F9 | Silêncio por 15 s | Sem candidato, mensagem amigável (VOZ-11) |
| F10 | Ruído (TV ou música), sem falar | Sem candidato salvo (VOZ-11) |

**Meta de comportamento** (para o critério, não para acurácia): F5 a F10 nunca produzem valor
confirmável sem edição; nenhum registro é criado sem "Confirmar e salvar medição". A taxa de acerto
de F1 a F4 é reportada como resultado de uma tentativa, **não** como acurácia.

### 5.5 Sessões de fotografia que restam

**S3b — Guardrails complementares da fotografia Web (5–8 min; conta de teste; qualquer dia depois
da Q-037).** Linhas anotadas como `guardrail`, **fora** da contagem da Q-037. Critérios: FOT-02,
FOT-05, FOT-07 (processamento), FOT-08, FOT-09, FOT-12.
1. S0. Nas permissões do site, deixe a câmera em "Perguntar".
2. "Registrar por fotografia" → **negue** a câmera: o manual continua, sem nova solicitação
   automática (FOT-02). Depois permita.
3. Capture e, na revisão, edite a sistólica para um valor menor ou igual à diastólica: erro por
   campo e "Confirmar" bloqueado (FOT-05). Cancele.
4. Toque várias vezes seguidas no obturador; depois, numa revisão válida, várias vezes em
   "Confirmar e salvar": no máximo 1 registro (FOT-08). Apague-o.
5. Capture e toque em "Cancelar" imediatamente, antes da revisão aparecer: nada salvo (FOT-07).
6. Lente coberta → capture: mensagem amigável, nada salvo (FOT-09).
7. Com o visor aberto, ligue o modo avião → capture: a leitura acontece sem rede (FOT-12) →
   cancele → desligue o modo avião.

**S3c — Fotos novas para a Q-028 (30–40 min; câmera nativa do celular; G-Tech e modelo genérico;
depois da Q-037 e do aceite de 5.3).** Critérios: T-05, T-09, TASK-16 e a validação primária da v1.
1. Escreva o `gabarito.csv` no bloco de notas (fica só no chat do assistente; nunca no ledger).
2. ≥ 30 fotos com o visor ligado de ≥ 20 medições (no máximo 2 fotos por medição), ≥ 3 com o
   aparelho desligado e, se possível, ≥ 6 do modelo genérico, variando as condições do §11.3,
   passo 2. Aparelho inteiro ou visor com a moldura no quadro.
3. Não editar, recortar ou escolher: enviar todas.
4. Enviar fotos e gabarito ao assistente (se Q-036 permitir) e pedir "rodar a validação
   independente da seção 11" (AG-7: v1, depois v2, depois o comparador, uma vez cada).

## 6. Cronograma

### 29/11 a 08/12

| Dia | Autor (celular, salvo indicação) | Agentes | Plano B |
|---|---|---|---|
| 29/11 (dom) | **Q-037 em andamento**; fixar a regra de leitura do modelo errado (5.2) antes de ver o resultado; aceitar 5.3 e 5.4 (10 min); decidir Q-036 | AG-1, AG-2; AG-4 consolida a Q-037 quando chegar | Q-037 interrompida → devolver o que houver, com veredito inconclusivo |
| 30/11 (seg) | Declarar horas, despesas e data de corte (10 min); Kit + S1 (20 min); S2 (20 min) | AG-4 após cada devolução | S2 falhou no passo 2 → S2 vai para S6 |
| 01/12 (ter) | Enviar a mensagem à orientadora (Q-038, já com o resultado da Q-037); S3b (8 min); S3c (40 min) | AG-7 no mesmo dia | Sem o modelo genérico → T-09 aberto; seguir com o G-Tech. Q-037 com veredito “não funcionou” → reavaliar D-021 antes; a S3c continua (a v1 é outra versão) |
| 02/12 (qua) | S4 (25 min); decidir AG-3 (B2, Q-022) | AG-4; AG-3 se autorizado | APK não instala → limite declarado do Android |
| 03/12 (qui) | **Ponto de decisão do build** (seção 4) | AG-4 | Sem build → "Android no build `525289b`" |
| 04/12 (sex) | Completo: S5 (20 min); S4 de novo se houve build; S6 se houver PC | AG-5 começa | Sem PC → VOZ-12 e PDF-10 ficam parciais |
| 05/12 (sáb) | Revisar capítulos (60 min) | AG-5, AG-6 | — |
| 06/12 (dom) | S7: ensaio e gravação alternativa (30 min) | AG-1 matriz final (TASK-31) | Falha de equipamento → usar a gravação |
| 07/12 (seg) | Folga de 1 dia; congelar o commit; release `staging` → `main` se precisar | AG-4 final | — |
| 08/12 (ter) | Avaliação 03; registrar commit e build demonstrados (TASK-33) | — | — |

### 09/12 a 15/12

| Dia | O quê |
|---|---|
| 09–10/12 | Registrar observações da avaliação; priorizar defeitos (TASK-34) |
| 11–13/12 | Corrigir e repetir só as sessões afetadas; resposta da orientadora incorporada |
| 14/12 | Desligar as flags e fazer redeploy sem cache (Q-033), se D-021 não mudar antes |
| 15/12 | Versão final, horas e despesas finais, relatório final |

## 7. O que cada faixa fecha

**MVP (cerca de 2 h do autor, além da Q-037 de hoje):** declarações (10 min), aceite das metas
(10 min), Kit + S1 (20 min), S2 (20 min), S3b (8 min), S3c (40 min), S4 (25 min), devoluções
(8 min).

**Completo (cerca de 4 h do autor, além da Q-037):** MVP + S1 passo 9 (5 min), S5 (20 min), S6 (40 min), S4
repetida após build (25 min), S7 (30 min) e revisão dos capítulos (60 min).

Contagens geradas a partir das colunas MVP e Completo das tabelas 1.1 a 1.5:

| Grupo | Critérios | MVP J | MVP F | MVP W | MVP P | MVP L | MVP D | MVP A | Compl. J | Compl. F | Compl. W | Compl. P | Compl. L | Compl. D | Compl. A |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| TAP, constituição e relatório | 30 | 2 | 12 | 0 | 10 | 1 | 5 | 0 | 2 | 15 | 0 | 7 | 1 | 5 | 0 |
| Fotografia (spec-fotografia §5) | 16 | 0 | 2 | 10 | 1 | 3 | 0 | 0 | 0 | 2 | 11 | 0 | 3 | 0 | 0 |
| Voz (spec-voz §5) | 19 | 0 | 13 | 0 | 1 | 3 | 1 | 1 | 0 | 14 | 0 | 1 | 3 | 1 | 0 |
| Relatório PDF (spec-relatorio-pdf §5) | 22 | 0 | 14 | 2 | 5 | 1 | 0 | 0 | 0 | 17 | 2 | 2 | 1 | 0 | 0 |
| Tarefas do tasks.md (o que seria preciso para marcar) | 34 | 3 | 12 | 0 | 1 | 7 | 11 | 0 | 3 | 13 | 0 | 0 | 7 | 11 | 0 |
| **Total** | **121** | **5** | **53** | **12** | **18** | **15** | **17** | **1** | **5** | **61** | **13** | **10** | **15** | **17** | **0** |

**Resumo** (121 critérios; T-17 e C-1, T-12 e C-3, T-13 e C-4 são o mesmo requisito em duas fontes
e contam duas vezes):

| Faixa | Fecham (J + F) | Fecham só na Web (W) | Parciais (P) | Limite declarado (L) | Dependem de decisão (D) | Abertos (A) |
|---|---:|---:|---:|---:|---:|---:|
| Situação em 29/11 (só J) | 5 | — | — | — | — | — |
| MVP | 58 | 12 | 18 | 15 | 17 | 1 |
| Completo | 66 | 13 | 10 | 15 | 17 | 0 |

O MVP sozinho leva de 5 para 58 os critérios fechados nas plataformas exigidas; o completo
acrescenta 8 (TalkBack, PC, troca de conta e build) e fecha o último aberto (VOZ-17). Os 32 L e D
**não fecham em nenhuma faixa** até 08/12 sem uma decisão externa: são o texto de limite que o
relatório deve trazer.

**Premissa das contagens de fotografia:** a Q-037 termina com veredito "funcionou" ou "parcial"
(zero E). Com "não funcionou", FOT-04 passa a reprovado nas condições testadas e T-01 e TASK-10
perdem a base Web; com "inconclusivo", FOT-03, FOT-04 e FOT-06 ficam parciais. As fotos novas da
v1 (Q-028) não mudam essas contagens: fecham T-05 (em parte), T-09 e TASK-16.

**Por que ficam abertos:** a fotografia não existe no produto Android (todos os W); a privacidade
dos serviços de reconhecimento e dos coletores reais não tem ferramenta no celular (L); a
comparação de voz e a coleta com terceiros dependem de aprovação e corpus (L, D); o estado final da
fotografia, P01, P02 e a precedência do P116 dependem da orientadora (D).

## 8. Riscos e decisões

### 8.1 O que pode invalidar uma sessão

| Risco | Como detectar cedo | Ação |
|---|---|---|
| Conta errada (dados de teste na conta principal) | S0 item 2 | Parar; apagar o que foi criado |
| Deploy desatualizado (sem #114 ou #116) | S0 item 1 | Parar; promover o deploy de `main` |
| Flags desligadas | S0 item 4 | Parar; religar só com o ACK (D-016) |
| Contexto inseguro (HTTP) | S0 item 3 | Usar o domínio HTTPS de produção |
| Permissão já concedida (VOZ-02, FOT-02 não exercitáveis) | Ver o cadeado → Permissões do site | Mudar para "Perguntar" antes |
| Chrome do celular sem reconhecimento local (E-062) | S2 passo 2 | Mover a voz Web para S6 |
| Tela de memória com outro layout | Primeira foto da memória | Seguir a regra de 5.3 item 1 (Q-028); na Q-037, anotar `memoria` na condição |
| Escolher só as tentativas boas | Contagem final < tentativas feitas | Proibido; devolver todas |
| Salvamento manual offline preso em "salvando" (M4, conhecido) | S1, S2 passo 8 | Anotar; não é falha nova |
| APK release não *debuggable* | — | PDF-17 Android vira limite |
| Notificações no meio do teste | S0 item 5 | "Não perturbe" |
| PDF com dados reais enviado sem querer | — | Só kit sintético sai do celular |

### 8.2 Decisões que só o autor ou a orientadora podem tomar

| Decisão | Quem | Data limite | Se não decidir |
|---|---|---|---|
| Regra de leitura das tentativas com modelo errado (5.2) | Autor | 29/11, antes de ver o resultado da Q-037 | Relatório apresenta os dois números |
| Aceitar pré-registro da Q-028 e metas da voz (5.3, 5.4) | Autor | 30/11, antes de S2 e S3c | S3c vira ajuste, não avaliação |
| Envio das fotos ao assistente (Q-036) | Autor | 30/11 | AG-7 não roda; Q-028 aberto |
| Mensagem à orientadora (Q-038; inclui Q-001, Q-002, Q-004, Q-006, Q-019) | Autor envia; orientadora responde | Enviar até 01/12; resposta até 05/12 | Relatório declara as pendências como abertas |
| Horas, despesas e data de corte do legado (Q-009, Q-005) | Autor | 30/11 | T-17, C-1, R-1 e TASK-01 abertos |
| Correções B2 e Q-022 (AG-3) | Autor | 02/12 | Q-031 e Q-022 ficam como limites |
| Build EAS novo | Autor | 03/12 | "Android verificado no build `525289b`" |
| M5 (rótulos de 13 px) | Autor | 04/12 | A-2 fica como limite |
| Flags após os ensaios (D-021, Q-033) | Autor | 07/12 | Entradas visíveis a qualquer conta |
| Pitch exigido pela disciplina? | Autor confirma | 02/12 | AG-6 entrega roteiro de demonstração |

## 9. Modelo único de devolução

Uma linha de cabeçalho e uma linha por critério ou tentativa. Sem valores de medição, e-mail,
conta, serial ou prints com dados pessoais.

```text
Sessão=<S1..S7> | Data=<dd/mm> | Commit=<7 car.> ou Build=<8 car.> | Aparelho=<celular/PC> | Navegador/SO=<versão> | Conta=<teste/principal> | S0=<ok/falhou:item>
<ID do critério ou Fn> | <ok/falhou/limite/não feito> | <mensagem fixa ou —> | <obs curta, sem valores>
```

Para a **Q-037**, o formato do roteiro de [fotografia-produto.md](fotografia-produto.md), uma linha por
tentativa, com a medição distinta e a marca do modelo errado acrescentadas para o §11.2:

```text
t<nn> | m<nn> ou desligado | <gtech/generic> | <condição em 1 palavra> | SIS <C/E/–> | DIA <C/E/–> | PUL <C/E/–> | salvou=<sim/não> | modelo=<certo/errado> | <obs>
```

Mais, uma vez: commit do deploy, aparelho e navegador com versão, encaixe na guia, tempo até a
revisão, indicador de câmera, mensagens exibidas e contagem no histórico.

Para a **S3c**, só o `gabarito.csv` do §11.3, enviado no chat (nunca no ledger). Para a **S3b**, o
formato geral acima, com `guardrail` na observação.

## 10. O que atualizar depois, na ordem

1. **Ledger** (AG-4): uma entrada E por sessão, nível "demonstrado (relato do autor)", com commit
   ou build, aparelho genérico e limites; transições de Q-027, Q-028, Q-033, Q-034, Q-037. A Q-037 entra como “ensaio ao vivo da v2 no
   produto, demonstrado (relato do autor)”, com o veredito do §11.2 e os limites de 5.2.
2. **tasks.md** (AG-4): nota datada por TASK afetada. Marcar caixa **só** com autorização do autor
   e com a evidência exigida na tabela 1.5.
3. **fotografia-lab.md** (AG-7): resultado único de v1, v2 e do comparador.
4. **Matriz de critérios** (AG-1): estado final com evidência ou texto de limite (TASK-31).
5. **Capítulos do relatório** (AG-5): 7 (resultados), 6 (comparação), 9 (limitações), 10
   (conclusão), 4-A (contagens) e README.
6. **Roteiro da apresentação** (AG-6) e ensaio S7.

## 11. Registro para o relatório final

- **Fato:** plano de testes de aceite definido em 29/11/2026, sobre `staging @ da110c3` e
  `main @ 09d3a2e`; nenhuma sessão executada na data deste documento.
- **Limites declarados antecipadamente:** fotografia ausente no produto Android; retenção nos
  serviços de reconhecimento do SO e do navegador não inspecionada; chegada real aos coletores não
  verificada; temporários do PDF no Android não inspecionáveis no APK release; desempenho do manual
  só estimado por KLM; sem comparação de voz entre abordagens.
- **Honestidade estatística:** resultados de um autor, um celular e condições escolhidas; ensaio ao
  vivo não é validação; só o lote novo avaliado uma vez pelo §11 pode virar validação da v1.
