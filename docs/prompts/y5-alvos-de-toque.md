# Prompt Y5 — Medir e corrigir alvos de toque menores que 48 px (lista do X10)

Destinatário: sessão nova do **Claude Code na nuvem**, a partir de `staging`. Registro de 23/12/2026; pensado para rodar sem acompanhamento: só PR, sem merge. Modelo sugerido: Opus 5.5, esforço high.

```
Trabalhe de forma autônoma até o fim: não pare para perguntar. Repo RamonMenz/bp-tracker. Leia CLAUDE.md
§4.7 (alvos ≥ 48x48dp), a seção "Alvos para conferência manual" do corpo do PR #158 (gh api
repos/RamonMenz/bp-tracker/pulls/158 --jq .body), tools/e2e-web/ (e2e com emuladores e login
sintético) e tools/ux-registro/font-scale.check.mjs. git fetch; branch fix/alvos-de-toque a partir de
origin/staging. AUTORIZAÇÃO: commits, push da branch e PR para staging; NÃO merge.
1. Script Playwright (reaproveite o harness do e2e da Web, só dados sintéticos e emuladores) que abre
   Registrar, Histórico (com registros), Ajustes, diálogos de CSV e PDF e o visor da fotografia, a
   360x740 e a 1280x800, com zoom de 100% e 200%, e mede a área clicável efetiva (getBoundingClientRect
   do elemento com role interativo, considerando hitSlop/padding) de cada controle. Saída: tabela com
   controle, tela, tamanho e se passa em 48x48.
2. Corrija os que reprovarem com a menor mudança (min-h/min-w, padding ou hitSlop), sem mudar o visual
   além do necessário. Os switches e controles nativos do navegador entram na tabela, mas só corrija o
   contêiner tocável.
3. Rode de novo e ponha a tabela antes/depois no PR. Script npm opcional; se criar, atualize a seção de
   comandos do CLAUDE.md no mesmo commit.
Lint, typecheck, npm test e npm run test:e2e:web verdes. NÃO edite o ledger nem o tasks.md.
```
