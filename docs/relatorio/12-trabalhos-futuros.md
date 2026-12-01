# 12. Trabalhos futuros

[← 11. Referências](11-referencias.md) · [Índice](README.md)

> **Resumo.** Antes de 08/12, a prioridade é validar em aparelho o que já está no produto: a correção da voz, a V2, a V3 e o PDF Android. Depois vêm a decisão sobre a fotografia, o corpus e as comparações.

Itens derivados das pendências registradas, sem prazo nem compromisso. Os que dependem de decisão da orientadora estão marcados como tal. Nenhum deles foi autorizado por este documento.

## 12.1 Para fechar as entregas deste ciclo, se o prazo e a orientadora permitirem

1. **Enviar a mensagem à orientadora** (Q-026): estado da fotografia e do H-seg, precedência de P116, comparação mínima, critério de privacidade da voz (VOZ-13/15) e P01.
2. **Voz Android:** instalar o APK `055bd125…`, registrar o SHA-256 e executar o roteiro de [voz-android-produto §28/11](../voz-android-produto.md#28112026--preparação-para-homologação): recusar e conceder o microfone (M1), frases com e sem pulso (consenso), cancelamento e aviso de sincronização, com a conta de teste.
3. **Voz Web:** investigar por que a entrada não apareceu em produção (Q-029) e decidir se o produto oferece a instalação explícita do pacote pt-BR (D-004).
4. **PDF Android:** no mesmo APK, roteiro de [pdf-android §9](../pdf-android.md#9-o-que-o-autor-precisa-conferir-no-aparelho-samsung): leitor externo, A4, paginação, cinza, temporários, tempo com 1.095 e 3.000 registros e TalkBack.
5. **PDF Web:** registrar ambiente e data da validação do autor (E-045); testar leitor de tela real, navegador móvel e prévia com visualizador de PDF (Q-011).
6. **Achados restantes da revisão cruzada:** B2, B5, B6 e T4 (Q-031).
7. **Produção:** decidir sobre o App Check (Q-030); verificar a Function `onUserDelete` (Q-021); remover a flag e o ACK depois dos ensaios (Q-032); decidir sobre os handlers globais do Crashlytics (Q-022).

## 12.2 Fotografia (depende da orientadora, Q-001/Q-002/Q-026)

- **Validar o H-seg v2 com fotos novas** pelo protocolo pré-registrado: ≥ 30 fotos ligadas de ≥ 20 medições, ≥ 3 desligadas, zero errado-válido como condição necessária ([fotografia-lab §11](../fotografia-lab.md#11-protocolo-de-validação-independente-fotos-novas), Q-028).
- Ensaiar a entrada experimental da Web no celular, com a conta de teste, registrando C/E/– por campo ([fotografia-produto](../fotografia-produto.md#roteiro-para-o-autor-testar-em-produção-conta-de-teste)).
- Se a orientadora aceitar a mudança de abordagem (P02, P106, P048): estudar o porte do H-seg para o Android ([fotografia-lab §15](../fotografia-lab.md#15-android--estudo-de-porte-sem-alterar-native-modules)) e o tratamento de aparelhos sem gabarito.
- Ensaiar o ML Kit no aparelho para distinguir as hipóteses da causa da falha; reensaiar o visor real num segundo modelo de aparelho.
- Investigar a telemetria e o ID de instância do ML Kit e do DataTransport com ferramenta qualificada antes de qualquer habilitação clínica.

*Nota:* a primeira ação prevista em 28/11 (aplicar o Tesseract.js) foi feita no laboratório, em fotos reais (E-052).

## 12.3 Comparação e corpus (TASK-16, 17, 20, 21)

- Construir corpus rotulado próprio com pelo menos dois modelos de aparelho e, para voz, locutores com consentimento escrito e aprovação prévia da orientadora (P048, P107; Q-007), separando ajuste de avaliação e mantendo o corpus fora do Git.
- Executar ML Kit × Tesseract.js e STT local × Whisper.cpp com as métricas das specs (acerto por campo e por par, trocas, falsos válidos, ausência de resultado, latência p50/p95, memória).

## 12.4 Para o TCC e além (exclusões do TAP, P038–P043)

- Avaliação de usabilidade com participantes, sobretudo pessoas idosas e com baixa acuidade visual ou limitação motora.
- Conversão deste relatório em artigo no formato SBC (P039).
- Indicadores agregados de adesão sobre os lembretes configurados (P028) e telemetria anônima e agregada das novas modalidades (P026).
- Acessibilidade do próprio PDF (marcação, PDF/UA) e navegação por teclado completa nos rádios da Web.
- Refatorar o renderizador jsPDF para usar as funções de geometria compartilhadas com o template Android ([pdf-android §2](../pdf-android.md#2-decisões)).
- Instalação explícita do modelo pt-BR no Android (`triggerModelDownload`, D-004), hoje ausente.

## 12.5 Ideias surgidas nos ensaios de 30/11 e 01/12

- **Fotografia:** transformar o ensaio exploratório da luz de apoio (01/12, E-105) numa rodada pré-registrada, com mais medições e aparelhos (D-033), a série pareada G-Tech × genérico (D-034) e as fotos novas da Q-028, cada uma com rodada própria e sem misturar números; orientar melhor o enquadramento (guia do visor, não do aparelho) e o reflexo.
- **Voz:** devolver ao usuário as hipóteses do reconhecedor para escolher, tentar de novo ou registrar à mão, o que exige reavaliar a decisão de 27/11 de não mostrar o texto reconhecido e a privacidade (Q-045); alinhar entre Android e Web a mensagem de recusa do microfone e o tratamento de F8 (E-094).
- **Documentação:** alinhar roteiros e documentos ao limite de 280 caracteres da observação e à posição real dos botões (E-094).
