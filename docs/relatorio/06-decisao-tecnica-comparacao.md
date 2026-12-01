# 6. Decisão técnica documentada e comparação entre abordagens

[← 5. Desenvolvimento](05-desenvolvimento.md) · [Índice](README.md) · [Próximo: 7. Resultados →](07-resultados.md)

> **Resumo (01/12).** A decisão técnica das specs não foi trocada. A candidata H-seg foi levada à Web como entrada **experimental** e, numa rodada ao vivo com critério pré-registrado, teve **um número errado** em 93 campos: veredito "não funcionou" (E-079). Por decisão do autor, a fotografia é entregue como experimental e posicionada como análise comparativa dos limites (P106, D-030), e as mudanças posteriores a 06/10 **não foram submetidas** à orientadora (D-029).

*Versão anterior deste resumo (29/11):* A decisão técnica está nas specs (26/10), depois do marco de 06/10, e não foi trocada. Em 28/11 surgiu uma abordagem candidata para a fotografia (H-seg), testada em laboratório e posta na Web como ensaio **experimental**, sem adoção: mudar a decisão depende da orientadora. A única comparação entre abordagens executada é a de laboratório (Tesseract.js × H-seg, 20 fotos), que não equivale à TASK-20.

## 6.1 O marco da decisão e o que de fato existe

O TAP exige decisão técnica formalizada **até 06/10/2026, em documento próprio, "sem revisão posterior"** ([P021](../fontes/tap-aferi-v1.0.md#p021), [P103](../fontes/tap-aferi-v1.0.md#p103)). O registro verificável da decisão é a seção "Decisões do engenheiro" das três specs, no commit `e62181a`, de **26/10/2026**. Não foi encontrado no repositório artefato anterior a 06/10. Esse registro posterior não comprova o marco, e a lacuna está aberta como **P02** ([revisão das specs](../revisao-specs.md#p02-marco-decisao)). [PENDENTE: se existir documento de decisão anterior a 06/10 fora do repositório, o autor deve anexá-lo; senão, registrar o tratamento formal dado pela orientadora.] As decisões abaixo **não foram trocadas** depois do registro: a constituição proíbe alterar a stack com base em resultados de validação (Aplicação).

## 6.2 Decisões por modalidade e critérios aplicados

Critérios comuns da decisão (constituição; specs §6/§7): primeiro os **eliminatórios** (processamento em memória, sem log clínico, inferência local, confirmação obrigatória, legado preservado, teto de custo e prazo); depois os comparativos (acurácia, latência, memória, tamanho, custo recorrente, esforço dentro de cerca de 100 h).

| Modalidade | Escolha registrada | Alternativas consideradas | Motivo do descarte (como registrado na spec) |
|---|---|---|---|
| Fotografia Android | ML Kit Text Recognition v2, modelo latino **embarcado**, com quadro em memória | Cloud Vision, Gemini e Claude (APIs) | Transmitem imagem, dependem de rede e têm condições de retenção |
| | | LLaVA e Moondream (multimodais locais) | Memória e esforço incompatíveis com o ciclo individual de cerca de 100 h |
| | | Digital Ink | A entrada são traços de escrita, não fotografias |
| Fotografia Web | Tesseract.js, LSTM pré-treinado, em Web Worker | Mesmas APIs de nuvem | Idem |
| Voz Android | `SpeechRecognizer.createOnDeviceSpeechRecognizer` (API 31+), com pt-BR verificado | APIs da OpenAI, do Google e da Azure; hospedagem própria | Transmissão de voz, retenção e manutenção |
| | | Whisper.cpp multilíngue | Mantido como **comparador acadêmico** e contingência documentada, fora do produto |
| Voz Web | Web Speech com `processLocally = true` e pt-BR verificado | Reconhecedor remoto padrão do navegador | Envio de áudio, vedado pela escolha local |
| Interpretação | Parser determinístico compartilhado, sem LLM | Modelo generativo para "corrigir" a fala | Completaria ou corrigiria valores clínicos em silêncio |
| PDF Android | `expo-print` (HTML/CSS para PDF), gráfico SVG | pdfmake, pdf-lib, html2pdf.js, outra bridge HTML→PDF | Outro motor de layout; mais código de tabela; rasterização; duplicação da integração nativa |
| PDF Web | jsPDF com AutoTable, desenho vetorial | Os mesmos | Idem |

O custo de inferência e geração previsto é R$ 0,00 por uso, porque a inferência é local e não há tarifa de API. É uma **previsão**, não uma despesa medida (Q-009).

Decisões posteriores do ciclo, todas registradas no ledger com data real:

- **D-001**, 26/11: pausa da fotografia.
- **D-002**: PDF e voz em paralelo.
- **D-003**: homologação em produção.
- **D-004**: instalação explícita do modelo Web.
- **D-005**: pontos de entrada atrás de flag.
- **D-006**: regras entre agentes.
- **D-007**: PDF Web antes do Android.
- **D-008**: worker de PDF avaliado e não adotado, com medição de 567 KB na abertura.
- **D-009**: prévia embutida só com visualizador de PDF.
- **D-010**, 27/11: `RECORD_AUDIO` declarado no produto Android.
- **D-011**, 27/11: hipóteses de voz aceitas só com interpretação unânime.
- **D-012**, 27/11: `staging` levada a `main`.
- **D-013**, 27/11: Q-013 e Q-017 resolvidas no código (Crashlytics e prazo do PDF).

Nenhuma delas troca a stack congelada: o PDF Android foi implementado com o `expo-print` da decisão original (#100), e a voz no produto usa os reconhecedores locais escolhidos.

Decisões de 28–29/11:

- **D-014**: retomar a fotografia em laboratório.
- **D-015**: entrada experimental de fotografia Web com o H-seg v2, **fora da decisão congelada**.
- **D-016**: guarda de produção e homologação em produção com flags temporárias protegidas por ACK.
- **D-017**: segundo release para `main`.
- **D-018**: publicar as rules pelo console.
- **D-019**: não gastar outro build EAS por enquanto.

**Do OCR de uso geral à decodificação de segmentos.** A decisão registrada na spec de fotografia (§6.1) adotou OCR de uso geral com modelos pré-treinados e inferência local: ML Kit no Android e Tesseract.js na Web. A hipótese subjacente era que esses motores leriam os números do visor do aparelho de pressão, cujos dígitos são de sete segmentos, isto é, traços separados e não glifos de uma fonte. No laboratório e no aparelho, a hipótese não se sustentou: o Tesseract.js leu os rótulos impressos, mas não leu o número do visor em nenhum dos 57 campos avaliados, e a investigação no Android (ROI591) terminou com resultado negativo nas condições observadas ([E-015](decisoes-e-evidencias.md), [E-052](decisoes-e-evidencias.md)). Como o TAP deixa o método de reconhecimento "não definido a priori" ([P021](../fontes/tap-aferi-v1.0.md#p021)) e prevê que, se nenhuma abordagem for satisfatória, a entrega seja reposicionada como análise comparativa dos limites ([P106](../fontes/tap-aferi-v1.0.md#p106)), o autor optou em 28/11/2026 por retomar a investigação em laboratório, com pré-registro e divisão entre fotos de ajuste e fotos reservadas para avaliação (D-014). Nesse contexto foi avaliada a decodificação determinística de segmentos (H-seg): em vez de reconhecer texto, o método localiza o visor, separa os dígitos, decide pela luminosidade se cada segmento está aceso e converte o padrão em número, com um gabarito de layout por modelo de aparelho. Na avaliação reservada, a versão congelada (v1) leu 16 de 21 campos e 6 de 7 pares SIS/DIA, sem nenhum valor errado apresentado como válido; a v2, ajustada dentro da amostra, passou a integrar uma entrada experimental de fotografia Web, atrás de flag, em homologação (D-015, PR #110). Em um primeiro ensaio ao vivo, sem protocolo, a entrada leu 5 de 12 campos, sem valor errado e com 7 campos vazios (E-072). Na rodada ao vivo com critério pré-registrado (Q-037, 30/11), porém, houve **um número errado exibido** (sistólica, com reflexo de janela) em 93 campos de 31 tentativas, com 48 certos e 44 vazios; pelo critério, um único errado-válido define o veredito **"não funcionou"** (E-079). A frase "sem número errado" de E-072 fica superada (E-083). A revisão com confirmação obrigatória cumpriu o papel previsto: o valor errado apareceu para conferência e não foi salvo. Esses resultados têm limites que precisam ser lidos junto com eles: um aparelho de referência e um segundo genérico, um único autor, amostras pequenas, ajuste dentro da amostra (que não equivale a validação) e leitura restrita aos modelos que possuem gabarito. No Android, o registro por fotografia não está no produto, e o porte do H-seg foi apenas estudado, não implementado ([fotografia-lab, §15](../fotografia-lab.md)). O tratamento formal da mudança está no parágrafo seguinte.

**H-seg e a decisão congelada.** O H-seg (decodificação de segmentos por lógica pura, com gabarito por modelo de aparelho) **não substitui** o Tesseract.js na Web nem o ML Kit no Android. Ele não estava entre as alternativas da spec §6.1, e adotá-lo exigiria tratar P02 (decisão "sem revisão posterior"), P106 (limites) e P048 (mudança de escopo) com a orientadora (Q-026). A entrada na Web é um ensaio do autor, rotulado como experimental. **Atualização de 30/11:** o autor decidiu não submeter à orientadora as mudanças posteriores a 06/10 (D-029), posicionar a fotografia como análise comparativa dos limites, com base em P106 (D-030), e declarar a tensão com P117, que torna a fotografia irredutível. Essa leitura do TAP é **interpretação do autor**, sem aprovação registrada.

D-008 é o único caso deste ciclo em que **duas abordagens foram de fato experimentadas e comparadas por medição** antes de decidir.

## 6.3 Comparação entre abordagens: o que foi e o que **não** foi comparado

**Decisão do autor (30/11, D-035):** declarar como comparação a que existe, com limites explícitos: na fotografia, o laboratório (Tesseract.js × H-seg, 20 fotos) e o ensaio ao vivo da Q-037; na voz, uma comparação **qualitativa** entre o reconhecedor nativo do Android e o reconhecimento local do Chrome, sem Whisper.cpp e sem voz de terceiros (D-036). Não equivale às TASK-20 e TASK-21.

O TAP pede comparação entre abordagens alternativas de cada modalidade **sobre casos de teste rotulados** ([P024](../fontes/tap-aferi-v1.0.md#p024)); a fotografia e a comparação são irredutíveis ([P117](../fontes/tap-aferi-v1.0.md#p117)). O estado é:

### Não foi comparado

| Comparação exigida | Spec | Estado | Motivo |
|---|---|---|---|
| ML Kit × Tesseract.js sobre o mesmo conjunto rotulado (acerto por campo e par, trocas, falsos válidos, latência fria e aquecida, memória, tamanho; p50/p95) | Fotografia §6.3; TASK-20 | **Não executada** | Não existe corpus rotulado de aparelho (TASK-16 não iniciada); o ML Kit não foi aplicado às fotos do laboratório (o laboratório roda em contêiner, sem Android) |
| STT local × Whisper.cpp sobre o mesmo corpus de áudio (acerto após parsing, erro de escala por dez, falso preenchimento em ruído e silêncio, latência, memória; WER auxiliar) | Voz §7.3; TASK-21 | **Não executada** | Não existe corpus de áudio (TASK-17 não iniciada; coleta com terceiros depende de aprovação, Q-007); Whisper.cpp sem commit nem modelo adotado; dimensionamento em aberto (Q-006) |
| Pelo menos dois modelos de aparelho | TAP [P107](../fontes/tap-aferi-v1.0.md#p107) | **Não atendida** | Só um aparelho Android foi usado em cada frente |

### O que existe, e por que não equivale à comparação exigida

| Observação | Natureza | Por que não é a comparação do TAP |
|---|---|---|
| Cartão A (fonte comum) × cartão B (sete segmentos), **mesmo motor** (ML Kit), uma tentativa de cada | Contraste de estímulos, não de abordagens | Um motor só, n = 1 por estímulo, cartões sintéticos; não há taxa de acerto |
| Original × processado (ROI591) nos cartões A e B, ML Kit | Avaliação de uma variante de pré-processamento, com protocolo congelado | Compara configurações do mesmo motor, não abordagens alternativas; um par por cartão |
| Tesseract.js no Chromium 154 com cartão sintético em fonte comum (120/80/72) | Execução isolada de outro motor | Ambiente, estímulo e plataforma diferentes dos do ML Kit; sem sete segmentos |
| V1 de voz no Samsung × V1 de voz no Chrome | Duas plataformas da **mesma** escolha (STT local do sistema e do navegador) | Comparação **qualitativa** declarada como tal; tentativas não tabuladas; sistemas e microfones diferentes ([task-13 §resultado](../task-13-voz-web.md#resultado-da-v1-no-chrome)) |
| Worker × thread principal no PDF | Comparação de engenharia, medida | Válida para a decisão D-008, mas não é comparação de reconhecimento |
| **Laboratório de fotografia (28/11):** Tesseract.js `eng` e `ssd_int` × H-seg, 20 fotos reais do autor, pré-registro e avaliação reservada única (7 fotos) | **Comparação de abordagens**, a primeira do ciclo | Amostra pequena, um autor, dois aparelhos, sem ML Kit e sem latência de celular. O H-seg é candidata fora da decisão. Os números da v2 são de ajuste ([cap. 7, §7.3](07-resultados.md#73-fotografia)) |

**Conclusão desta seção:** o ciclo **não produziu** a comparação entre abordagens sobre casos rotulados exigida em P024 na forma das specs (TASK-20 e TASK-21). Para a fotografia, há uma comparação de laboratório com amostra pequena, que aponta o limite do OCR genérico e uma candidata a validar com fotos novas (Q-028). O que existe é uma análise documentada dos **limites** de uma abordagem (ML Kit no cartão de sete segmentos, nas condições observadas). A premissa [P106](../fontes/tap-aferi-v1.0.md#p106) admite reposicionar a entrega como "análise comparativa dos limites das abordagens investigadas", mas isso **não foi autorizado** e P117 continua valendo. A carta da etapa 6 pedindo definição à orientadora foi preparada, **sem registro de envio ou resposta** (Q-001). [PENDENTE: resposta da orientadora sobre a comparação mínima aceitável (Q-006) e o estado da fotografia (Q-001, Q-002).]

## 6.4 Rastreabilidade

Cada decisão tem localizador: spec e seção, commit ou ID no [registro](decisoes-e-evidencias.md). Cada requisito do TAP está ligado a specs, critérios e tarefas na matriz R01–R15 da [revisão das specs](../revisao-specs.md). As alternativas descartadas e seus motivos estão nas próprias specs (fotografia §6.1, voz §7.1, PDF §7.1). As fontes públicas consultadas para a decisão, com data, estão na revisão §3.
