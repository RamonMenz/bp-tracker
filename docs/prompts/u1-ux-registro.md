# Prompt U1 — Análise e melhoria de UX/UI dos registros manual, fotografia e voz

Registro do prompt de 29/11/2026 (parte do plano em [reavaliação](../reavaliacao-2026-11-26.md)).
Destinatário: sessão do Claude Code (nuvem), com este repositório, a partir de `staging`.
Resultado: PR #116 (auditoria em [ux-registro-assistido.md](../ux-registro-assistido.md)).

**Origem.** Texto recuperado do histórico da sessão de planejamento; o autor pode tê-lo alterado
antes de enviar. **Motivação:** no registro por fotografia Web, em celular, a prévia da câmera ocupava
a tela inteira e o botão "Capturar" ficava bem abaixo, difícil de alcançar (relato do autor; a
hipótese sobre a causa, a partir da leitura do código, estava no prompt para ser confirmada por
medição).

**Configuração recomendada** (as opções do produto podem ter mudado; ajuste ao seu plano): sessão
**na nuvem** (Chromium e Playwright instalados permitem medir o layout); Opus 5.5 ou Fable 5.2 com
esforço **high**; permissões padrão; sem subagentes.

---

```
Contexto: projeto Aferi (repo RamonMenz/bp-tracker), app Expo/React Native (Android + Web) para
registro de pressão arterial, avaliado na disciplina "Projeto - Ciência e Tecnologia" (Feevale;
avaliação 03 em 08/12/2026). Esta tarefa é ANALISAR e MELHORAR a interface dos três registros: MANUAL,
por FOTOGRAFIA (Web) e por VOZ (Web e Android), aplicando boas práticas de UX/UI viáveis neste projeto.
Leia CLAUDE.md (§1 objetivo de UX e identidade visual, §3 arquitetura, §4.7 acessibilidade) e
constitution.md antes de qualquer coisa e siga-os.

Base: origin/staging (git fetch; se o clone for raso: git fetch --unshallow). Crie a branch
feat/ux-registro a partir dela. Antes de editar, escreva em até 20 linhas o plano, a ordem e os
arquivos que tocará; depois prossiga sem esperar resposta.
AUTORIZAÇÃO: commits, push da branch e PR PARA staging. NÃO faça merge. Nada de push em main/staging.

PROBLEMA PRIORITÁRIO (relato do autor, em celular, Chrome): no registro por fotografia Web, a prévia da
câmera ocupa a tela toda (isso é aceitável) mas o botão "Capturar" fica bem abaixo, difícil de alcançar.
Hipótese da leitura do código, a CONFIRMAR medindo: em src/screens/PhotoRegistration.web.tsx o
contêiner da prévia usa width:100% e aspectRatio das dimensões reais do vídeo (linha ~56); em retrato
o stream pode ser mais alto que largo e empurra o "Capturar" (dentro do Card, linha ~87, depois de
textos, escolha de modelo e status) para fora da dobra. Objetivo: experiência parecida com o app de
câmera do celular: visor ocupando a altura útil (100dvh, sem scroll durante a captura), botão de
captura grande e fixo na parte inferior, "Cancelar" acessível no topo ou na base, instruções curtas
sobre o visor (não em cartão abaixo), estado (lendo, liberando câmera) sem mover o layout.

ORDEM DE VALOR (se a sessão parar, o mais importante já deve estar feito e salvo; commit atômico
por item, push ao fim de cada um)
1. Câmera da fotografia Web (acima). Escolha do modelo do aparelho ANTES de abrir a câmera, em tela
   anterior ou seção compacta, não competindo com o visor.
2. Revisão assistida compartilhada (CandidateReadingReview, PhotoReadingReview, VoiceReadingReview):
   hierarquia, tamanho dos campos, destaque do botão "Confirmar e salvar medição", mensagem de
   campos vazios/incertos, ações secundárias (cancelar, refazer) sem competir com a primária.
3. Registro MANUAL (ReadingForm, BpNumberInput, home): a home é o formulário; meta ≤ 10 s e 4 toques.
   Auditar ordem dos campos, teclado numérico, avanço automático entre campos, mensagens de erro
   inline, estado de salvando/pendente de sincronização, e a posição dos pontos de entrada de
   fotografia e voz (hoje abaixo do formulário) para que não atrapalhem o fluxo manual.
4. Voz: mensagens de diagnóstico e instalação do pacote (Web), estado de escuta, cancelar, revisão.
   Android: apenas o que for ajuste de componente compartilhado; mudanças que exigem novo build
   nativo devem ser listadas, NÃO feitas sem aviso (o autor não quer gastar um build EAS agora).

PRÁTICAS A APLICAR (justifique cada decisão em uma linha; use só as que couberem)
- Mobile first, zona do polegar: ação primária na parte inferior, alvos ≥ 48x48dp (CLAUDE.md §4.7).
- Hierarquia visual: uma ação primária por tela; o resto secundário/ghost; azul é a cor primária,
  vermelho só para classificação e ação destrutiva; sem informação só por cor.
- Divulgação progressiva: textos longos de homologação/privacidade recolhíveis ou em uma linha com
  "saiba mais"; o rótulo "homologação, experimental" deve continuar visível.
- Feedback imediato e estável: status curto com aria-live, sem saltos de layout, sem alarmismo
  automatizado e sem linguagem de orientação médica.
- Câmera: convenções do app de câmera (visor, obturador embaixo, sair no topo), orientação retrato e
  paisagem, safe-area (env(safe-area-inset-*)), prefers-reduced-motion, contraste da guia sobre o visor.
- Acessibilidade WCAG 2.2 AA: tamanho de alvo, foco visível e ordem de foco, rótulos e papéis em todo
  elemento interativo, anúncio "120 por 80", texto ≥ 16 px, NUNCA desligar allowFontScaling, validar
  tema claro e escuro e fonte ampliada (200%).
- Heurísticas de Nielsen como lista de verificação da auditoria (visibilidade de estado, prevenção de
  erro, reconhecimento em vez de memória, saída fácil).

GUARDRAILS INEGOCIÁVEIS (não altere comportamento, só apresentação e organização)
- Nenhum valor reconhecido é salvo sem confirmação explícita ("Confirmar e salvar medição"); escrita
  única; origem source 'photo'/'voice'; consenso de hipóteses da voz; sem fallback remoto; imagem e
  áudio só em memória, nada enviado.
- Fotografia: o mapeamento entre a guia e o recorte (guideRect em web-photo-hseg.web.ts e o objectFit
  'fill' com aspectRatio do stream) NÃO pode quebrar. Se mudar o enquadramento (contain/cover,
  letterbox, altura máxima), preserve a correspondência guia→pixel do vídeo e acrescente teste que
  prove que a região lida é a mesma antes e depois, em retrato e paisagem. Não mexa em decodificação,
  gabaritos nem em parser.
- Flags (EXPO_PUBLIC_WEB_PHOTO_ENABLED, EXPO_PUBLIC_WEB_VOICE_ENABLED, EXPO_PUBLIC_ANDROID_VOICE_ENABLED)
  e os stubs do Metro continuam valendo: com flag desligada o bundle não ganha nada de foto/voz
  (os checks tools/*bundle-off* e a guarda tools/assisted-prod-flags.check.cjs devem seguir verdes).
- Sem dependências novas (justifique antes se achar indispensável), sem mudança em schema, rules,
  índices, Functions ou specs; app/ só composição; exports nomeados; alias @/; sem any; sem
  console.log; erros amigáveis em português.
- Privacidade (LGPD): nenhum valor de medição real em testes, logs, docs, capturas de tela ou commits;
  use apenas dados sintéticos.

EVIDÊNCIA (obrigatória, sem exagero)
- Antes de mexer, MEÇA e registre: em 360x640, 390x844, 412x915, 768x1024 e desktop, em retrato e
  paisagem quando fizer sentido, a posição do botão "Capturar" (visível sem rolar? coordenada y /
  altura útil), o número de toques e o tempo estimado do registro manual, e as falhas de
  acessibilidade encontradas. Use Playwright com o Chromium instalado, câmera simulada (flags
  --use-fake-device-for-media-stream e --use-fake-ui-for-media-stream) e dados sintéticos.
  Repita as medições depois e apresente a tabela antes/depois.
- Testes de comportamento com @testing-library/react-native (não teste implementação); suítes
  existentes e as de PhotoEntry/VoiceEntry/Review continuam verdes. Rode npm run lint, npm run typecheck
  e npm test. Não declare nada validado em aparelho: o autor testa depois.
- Não é avaliação de usabilidade com participantes (fora do escopo do TAP); é uma avaliação heurística
  feita por um agente. Escreva isso assim, sem prometer ganho de usabilidade medido.

DOCUMENTAÇÃO (um único arquivo novo, solicitado): docs/ux-registro-assistido.md com a auditoria
(achados por tela, severidade, o que foi corrigido e o que ficou), a tabela antes/depois, as decisões
com justificativa, o que exige build nativo ou decisão do autor, o roteiro curto para o autor conferir
no celular e o bloco "Registro para o relatório final" (fatos, decisões, limitações, comandos de
reprodução). NÃO edite tasks.md nem o ledger (o assistente consolida depois).

FORA DE ESCOPO: refatorar código não relacionado, trocar de biblioteca de UI ou de ícones (Lucide
continua), mexer em onboarding, PDF, lembretes, regras de classificação, e habilitar flags em qualquer
ambiente.

ENTREGA: Conventional Commits (feat(ui)/fix(ui)/test), push da branch e PR para staging com descrição
curta: o que mudou por tela, tabela antes/depois, o que NÃO foi verificado e o que o autor deve testar.
Relatório final no chat: achados, mudanças, números, pendências. Bloqueio persistente após duas
tentativas: pare e reporte o que foi tentado, sem contornar guardrails.
```
