# Prompt X8 — Escala de `rem` do NativeWind no Android (14 em vez de 16)

Destinatário: Codex (modelo de código mais capaz disponível, esforço alto), com este repositório, a partir de `staging` (depois do merge do #149). Registro de 22/12/2026; pode rodar sem acompanhamento: só PR, sem merge.

```
Tarefa: o X4 (PR #149) descobriu que, no nativo, o NativeWind resolve `text-base` como 14 px (o `rem`
padrão do NativeWind no nativo é 14), e corrigiu só corpo, campos, rótulos e legendas. Repo
RamonMenz/bp-tracker. Leia CLAUDE.md (§1, §4.7), metro.config.js, tailwind.config.js, babel.config.js,
global.css, src/theme/tokens.ts, src/components/ui/Text.tsx e docs/ux-registro-assistido.md (§8). Confirme
no código da versão instalada do NativeWind (node_modules/nativewind e react-native-css-interop) qual é o
valor padrão do rem no nativo e se existe opção suportada para defini-lo (por exemplo, inlineRem em
withNativeWind). git fetch; branch fix/rem-nativo a partir de origin/staging. AUTORIZAÇÃO: push da branch e
PR para staging; NÃO merge.
ESCOPO
1. Auditoria: liste todas as classes baseadas em rem usadas no app (tamanhos de texto, espaçamentos,
   raios) e o efeito de o rem valer 14 no nativo e 16 na Web.
2. Proponha e aplique a correção mais segura para que o nativo siga os tamanhos do design (os da Web),
   de preferência numa configuração única e suportada, sem trocar classe por classe. Se a opção
   não existir na versão instalada, não invente: proponha a alternativa e aplique só o que for seguro.
3. Testes que provem o valor efetivo no nativo (por exemplo, a transformação do NativeWind no Jest) e
   que os ajustes manuais do X4 (16 px fixos) continuam corretos ou deixam de ser necessários (sem
   duplicar).
4. No PR, liste o que muda visualmente no APK (espaçamentos e textos maiores) e o roteiro curto para o
   autor conferir no aparelho. Não há como renderizar o nativo no container: diga isso.
FORA DE ESCOPO: Web (não deve mudar), lógica, dependências novas. Lint, typecheck e testes verdes.
Bloqueio persistente após duas tentativas: pare e reporte.
```
