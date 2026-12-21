# Prompt X3 — Divergências de mensagens e UX da voz e da fotografia (E-080, E-094)

Destinatário: Codex (modelo de código mais capaz disponível, esforço alto), com este repositório, a partir de `staging`. Registro de 21/12/2026; contexto em [pos-disciplina-2026-12.md](../pos-disciplina-2026-12.md).

```
Tarefa: alinhar mensagens e comportamentos divergentes da voz e da fotografia do Aferi (repo
RamonMenz/bp-tracker), observados pelo autor em aparelho (docs/relatorio/decisoes-e-evidencias.md, E-080,
E-090, E-092 e E-094). Leia CLAUDE.md (§1, §3, §4.3, §4.7), constitution.md, specs/spec-voz.md,
specs/spec-fotografia.md, src/features/assisted-entry/ (useAndroidVoiceReview.ts,
useWebVoiceReview.web.ts, usePhotoHsegReview.web.ts), src/screens/ (VoiceEntry*, AndroidVoice*,
PhotoRegistration.web.tsx) e src/components/bp/CandidateReadingReview.tsx. git fetch; branch
fix/ux-divergencias-voz-foto a partir de origin/staging. Plano em até 15 linhas. AUTORIZAÇÃO: push da
branch e PR para staging; NÃO merge.

ITENS
1. Voz Android: ao NEGAR o microfone, mostrar a mensagem específica de permissão negada (como na Web), e
   não "Tentativa de voz interrompida". Hoje a perda de foco para o diálogo do sistema marca a tentativa
   como interrompida antes do resultado da permissão (leitura de código; confirme).
2. Voz Android: "Tentativa de voz interrompida" não pode aparecer depois que a medição já foi confirmada
   (ex.: puxar a barra de notificações para sair do modo avião durante a gravação pendente).
3. F8 (dois números em ordem invertida, ex. "oitenta por cento e vinte"): alinhar Android e Web. Escolha o
   comportamento mais seguro e coerente com a spec (abrir a revisão com erro por campo que bloqueia a
   confirmação, como a Web, ou recusar nas duas) e justifique.
4. Fotografia Web: quando nada é lido, não exibir "Confira os valores abaixo." junto de "Nenhum valor foi
   lido com segurança..."; só a segunda.
GUARDRAILS: confirmação explícita, escrita única, consenso de hipóteses, sem fallback remoto, flags e
guardas de bundle intactos; nada de transcrição ou valores em logs; sem dependências novas; mensagens
fixas em pt-BR. Testes com reconhecedor e câmera SIMULADOS para cada item. FORA DE ESCOPO: motor H-seg,
parser (salvo o necessário ao item 3, com testes), PDF, Ajustes, rules. Lint, typecheck e testes verdes.
Bloqueio persistente após duas tentativas: pare e reporte. Relatório final com o roteiro curto para o
autor conferir no APK e no Chrome (o APK atual é anterior: diga o que exige build novo).
```
