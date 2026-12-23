# UX do registro: manual, fotografia (Web) e voz (Web e Android)

Branch `feat/ux-registro`, a partir de `staging`, em 29/11/2026. Trata-se de uma **avaliação heurística feita por um agente**, com medições automatizadas em navegador. **Não é uma avaliação de usabilidade com participantes**, que está fora do escopo do TAP. Nenhum ganho de usabilidade foi medido com pessoas. Os números abaixo descrevem a posição de elementos, os toques e os alvos, não o desempenho de usuários.

Referências: CLAUDE.md §1 (objetivo de UX, identidade "Medical Clean"), §3 (arquitetura) e §4.7 (acessibilidade); constitution.md §3 (confirmação explícita), §2 (LGPD) e §4 (caminho legado); heurísticas de Nielsen; WCAG 2.2 AA.

## 1. Método

- **Harness de medição** em `tools/ux-registro/`: renderiza a home real (`app/(app)/index.tsx`) com as entradas reais de fotografia e voz Web. Só são simulados sessão, repositório, listener de medições, logger e roteador (`fakes.tsx`). Não há Firebase nem rede.
- **Câmera**: `getUserMedia` substituído por um stream de canvas com visor **sintético** desenhado na guia, em retrato (720×1280) e paisagem (1280×720). O Chromium também recebe `--use-fake-device-for-media-stream` e `--use-fake-ui-for-media-stream`. O decodificador real lê o visor sintético, o que prova de ponta a ponta que a região lida continua certa.
- **Voz**: `SpeechRecognition` simulado, local e pt-BR, com uma transcrição sintética. O `webkitSpeechRecognition.available()` real derruba o renderizador do Chromium headless deste contêiner; isso é artefato do ambiente, não do app.
- **Viewports** (CSS px): 360×640, 390×844 (stream em retrato e em paisagem), 412×915, 640×360, 915×412, 768×1024, 1280×800 e 390×844 com zoom de 200% (viewport efetivo de 195×422).
- **Auditoria por script**: alvos interativos menores que 48 px, elementos interativos sem nome acessível e texto menor que 16 px. Foco, ordem de leitura e contraste foram conferidos por leitura do código e por capturas de tela, nos temas claro e escuro.
- **Tempo do registro manual**: estimado pelo modelo KLM (keystroke-level), não cronometrado com pessoas.

## 2. Antes e depois (medido)

"Capturar y" é a borda superior do botão em relação à janela, logo após abrir a câmera. "Se o visor estiver no topo" é a distância do topo do visor até o botão, ou seja, quanto o usuário precisava rolar para ver a prévia e alcançar o botão.

| Viewport (stream) | Visor e Capturar cabem juntos | Capturar com o visor no topo, antes | Capturar y/altura, depois | Confirmar visível sem rolar (antes → depois) | Voz: deslocamento do botão ao ouvir | Alvos < 48 px |
|---|---|---|---|---|---|---|
| 360×640 (retrato) | não → **sim** | 1.314 px abaixo | 544/640 | sim* → não (falta ~143 px) | 40 → **0** px | 0 → 0 |
| 390×844 (retrato) | não → **sim** | 1.295 px | 748/844 | não → **sim** | 40 → **0** | 0 → 0 |
| 390×844 (stream paisagem) | não → **sim** | 860 px | 748/844 | não → **sim** | 40 → **0** | 0 → 0 |
| 412×915 (retrato) | não → **sim** | 1.311 px | 819/915 | não → **sim** | 40 → **0** | 0 → 0 |
| 640×360 (paisagem) | não → **sim** | 855 px | 242/360 | não → não | 40 → **0** | 0 → 0 |
| 915×412 (paisagem) | não → **sim** | 938 px | 244/412 | não → não | 40 → **0** | 0 → 0 |
| 768×1024 (retrato) | não → **sim** | 1.797 px (fora da tela) | 928/1024 | não → **sim** | 40 → **0** | 0 → 0 |
| 1280×800 (desktop) | não → **sim** | 1.119 px (fora da tela) | 704/800 | não → **sim** | 40 → **0** | 0 → 0 |
| 390×844 com zoom de 200% | não → **sim**, com rolagem interna | 1.645 px | 428/422 (rola dentro do visor) | sim* → não | 356 → 24 | **8 → 0** |

\* Antes, o "Confirmar" só ficava visível porque a página continuava rolada até onde estivera o "Capturar", com o cabeçalho e a sistólica fora da tela. Depois, a revisão é trazida com o topo à vista: os valores aparecem primeiro e, nas telas mais baixas, o "Confirmar" pede uma rolagem curta.

Em todos os viewports, antes e depois: erro máximo entre a guia desenhada e a região lida de **0** (fração do quadro, medido no DOM); leitura correta do visor sintético; **0** exceção de runtime.

**Registro manual** (igual antes e depois, sem regressão): o "Salvar" fica visível sem rolar em todos os retratos (borda inferior em 577–623 px; precisa rolar só em paisagem e com zoom de 200%). São **2 toques** na tela (Sistólica, Salvar) e **5 teclas**, com avanço automático para a diastólica confirmado. Pelo KLM: M 1,35 + P/toque 1,3 + 3 dígitos 0,84 + 2–3 dígitos 0,56–0,84 + M 1,35 + P/toque 1,3 ≈ **6,7–7,0 s**. Isso fica dentro da meta de ≤ 10 s e 4 toques. Vindo do lembrete, que já foca a sistólica, é **1 toque**. Entradas de voz e fotografia: y = 696 e 792 em 390×844, abaixo do "Salvar" (623).

## 3. Achados por tela (heurística ou critério, severidade e situação)

### Fotografia Web (homologação, experimental)

| # | Achado | Heurística / critério | Sev. | Situação |
|---|---|---|---|---|
| F1 | Hipótese **confirmada**: a prévia ficava dentro do cartão, abaixo do formulário manual, com largura 100% e o aspectRatio do stream (em retrato, 583–676 px de altura), e era seguida de textos, modelo e estado. O "Capturar" ficava a cerca de 1.300 px do topo do visor; visor e botão nunca cabiam juntos (0 de 9 viewports) | Visibilidade; zona do polegar | Alta | **Corrigido**: visor fixo em 100dvh, obturador de 80 px na base, 9 de 9 viewports |
| F2 | A escolha do modelo ficava junto dos controles da câmera, competindo com o visor | Reconhecimento; prevenção de erro | Média | **Corrigido**: escolha no cartão, antes de abrir; o visor mostra "Modelo: …" |
| F3 | O texto longo de homologação e privacidade ficava sempre aberto | Estética e minimalismo | Média | **Corrigido**: uma linha com "Saiba mais"; o rótulo "homologação, experimental" segue visível no cartão, no visor e na revisão |
| F4 | Em "lendo" e "liberando", o "Capturar" virava "Abrir câmera" com indicador de carregamento, e o layout mudava | Visibilidade de estado; estabilidade | Média | **Corrigido**: o obturador fica no lugar, desabilitado e ocupado; o estado aparece numa faixa de altura reservada, com `aria-live` |
| F5 | O modelo selecionado aparecia em azul preenchido (segunda "primária") e era marcado só pela cor | Hierarquia; WCAG 1.4.1 | Média | **Corrigido**: os dois são secundários e o selecionado leva ícone de check; o `checked` do rádio se mantém |
| F6 | Sem saída por teclado e sem foco ao abrir a câmera | Saída fácil; WCAG 2.1.1 e 2.4.3 | Baixa | **Corrigido**: diálogo com foco ao abrir, Esc cancela e Tab fica dentro do visor |
| F7 | A revisão aparecia onde estava o cartão, muitas vezes fora da tela | Visibilidade | Média | **Corrigido**: o topo do cartão e o da revisão são trazidos para a tela |
| F8 | Fora do visor, a página continua no DOM. O `aria-modal` limita os leitores de tela modernos, mas a página não fica `inert` | WCAG 1.3.2 | Baixa | **Pendente** (ver §5) |
| F9 | Com zoom de 200%, o obturador exige rolar dentro do visor; o visor guarda 160 px | WCAG 1.4.10 (rolagem em um eixo é aceita) | Baixa | Aceito |

### Revisão assistida compartilhada (fotografia, voz Web e Android)

| # | Achado | Heurística / critério | Sev. | Situação |
|---|---|---|---|---|
| R1 | Três campos grandes empilhados, cada um com uma dica longa; o "Confirmar" ficava abaixo da dobra a partir de 390×844 | Minimalismo; zona do polegar | Média | **Corrigido**: sistólica e diastólica lado a lado, como no formulário manual, e pulso em meia largura; "Confirmar" visível em 390×844, 412×915, 768×1024 e desktop |
| R2 | A mesma dica ("Candidato reconhecido…") se repetia três vezes | Minimalismo | Baixa | **Corrigido**: os campos que pedem ação vêm primeiro, em negrito; os reconhecidos ficam juntos numa linha. Tudo em texto, nunca só por cor |
| R3 | "Confirmar" no mesmo tamanho dos demais botões; refazer e cancelar empilhados em largura total | Hierarquia | Baixa | **Corrigido**: "Confirmar e salvar medição" em 56 dp com ícone, logo após o motivo de disponibilidade; refazer e cancelar lado a lado, depois da primária, na ordem de foco e de leitura |
| R4 | A observação fica sempre aberta na revisão | Minimalismo | Baixa | **Mantido**: os testes de guarda verificam o campo diretamente; recolher fica a critério do autor |

### Registro manual (home)

| # | Achado | Heurística / critério | Sev. | Situação |
|---|---|---|---|---|
| M1 | Meta de ≤ 10 s e 4 toques cumprida: 2 toques, 5 teclas, ~7 s (KLM), avanço automático, teclado numérico, erros inline com `role=alert` | — | — | Conforme, sem mudança de fluxo |
| M2 | Uma sistólica de 2 dígitos não dispara o avanço automático, e é preciso tocar na diastólica | Eficiência | Baixa | **Corrigido**: tecla "próximo" na sistólica |
| M3 | No celular, o teclado virtual tende a cobrir o "Salvar" depois da diastólica (análise de layout, não medida: o Chromium de teste não tem teclado virtual) | Visibilidade | Média | **Parcial**: tecla "concluído" recolhe o teclado. Conferir no aparelho |
| M4 | **Offline**: `addReading` espera o ACK do servidor (`await addDoc`), então o "Salvar" ficaria em "salvando" até a rede voltar, contrariando o "offline não é erro" do CLAUDE.md §4.3. Achado por leitura do código, sem teste offline | Visibilidade de estado | Alta | **Pendente, decisão do autor**: mexe no caminho de escrita e no id usado pela segunda medição |
| M5 | Rótulos e unidades com 13 px (variantes `label` e `caption` do sistema de tipos) | §4.7 (corpo ≥ 16 px) | Baixa | **Pendente**: é decisão de sistema de design, fora do escopo |
| M6 | Com zoom de 200%, os campos lado a lado encolhiam para 39 px de largura (8 alvos < 48 px); isso já acontecia no formulário manual | WCAG 2.5.8 e 1.4.10 | Média | **Corrigido**: largura mínima de 120 px com quebra de linha (0 alvos < 48) |
| M7 | Entradas de fotografia e voz abaixo do formulário | — | — | **Mantido** (decisão): não atrasam o caminho manual |

### Voz

| # | Achado | Heurística / critério | Sev. | Situação |
|---|---|---|---|---|
| V1 | O botão descia 40 px ao começar a ouvir, porque a linha de estado só aparecia nessa hora | Estabilidade | Média | **Corrigido**: 0 px; 24 px só com zoom de 200% |
| V2 | A revisão da voz ficava fora da tela (y de 1.251 a 1.502 px) | Visibilidade | Média | **Corrigido**: "Confirmar" visível em 390×844 e maiores |
| V3 | Os diagnósticos sem ação possível não apontavam saída | Saída fácil; ajuda com erros | Baixa | **Corrigido**: "O registro manual acima continua disponível." |
| V4 | O pacote pt-BR era oferecido sem dizer o que acontece | Ajuda e documentação | Baixa | **Corrigido**: uma linha antes do botão de instalação |
| V5 | Android: as telas próprias (`AndroidVoiceRegistration`) não foram alteradas | — | — | Ver §5 |

## 4. Decisões (uma linha cada)

- Visor fixo de 100dvh, com "Cancelar" no topo e obturador na base: convenção do app de câmera, com o polegar na ação principal.
- O visor vai para um portal no `<body>`: dentro da home, cada View do react-native-web cria um contexto de empilhamento e o "Última medição" era pintado por cima do visor.
- Caixa do vídeo em modo **contain**, com a proporção do stream, `objectFit: 'fill'` e guia em percentuais: a correspondência guia → pixel do vídeo depende só da proporção, que é mantida. Está provado em `src/lib/viewfinder-geometry.test.ts` (retrato, paisagem, os dois modelos, enquadramento antigo e novo) e no e2e com o decodificador real.
- Paisagem baixa: controles na coluna da direita, sem dica e sem modelo abaixo de 420 px de altura, para o obturador nunca sair da tela.
- `prefers-reduced-motion`: o visor não tem animação própria, e o indicador de atividade para de girar; o estado continua em texto.
- Guia amarela `#FACC15` com contorno interno escuro e escurecimento de 55% fora dela, legível sobre visor claro e escuro. Texto branco sobre slate-900 (`#0F172A`), contraste de cerca de 17:1.
- Uma primária por tela: "Abrir câmera", o obturador, "Confirmar e salvar medição", "Começar/Terminar fala". O resto é secundário ou ghost. O azul segue como cor primária e nada novo usa vermelho.
- Divulgação progressiva apenas no texto de homologação; o rótulo experimental nunca é escondido.
- Sem dependência nova. `react-dom` já vem com o react-native-web; foi acrescentada só uma declaração de tipo mínima (`src/types/react-dom-portal.d.ts`).

## 5. Garantias preservadas e o que fica com o autor

**Preservado** (verificado por testes e pelo e2e): nada é salvo sem "Confirmar e salvar medição"; escrita única com `source` `'photo'`/`'voice'`; consenso de hipóteses da voz; sem fallback remoto; imagem e áudio só em memória; nenhuma requisição externa, nenhum armazenamento e nenhum valor no console (e2e). As flags e os stubs do Metro não mudaram: FOT-01, VOZ-01 Web e Android e `assisted-prod-flags` continuam verdes. Não houve mudança em schema, rules, índices, Functions, specs, decodificação, gabaritos ou parser.

**Exige build do Android** (nenhuma mudança é nativa, mas o APK só recebe JS novo com um build EAS; nada foi buildado): `CandidateReadingReview`, `BpNumberInput`, `ReadingForm` e `SecondMeasurementDialog` são compartilhados, então revisão, campos que quebram linha e teclas próximo/concluído chegam ao Android no próximo build. A tecla de ação do teclado numérico depende do teclado instalado (o Gboard mostra).

**Decisão do autor**: (1) M4, o salvamento manual offline preso em "salvando"; (2) tornar a página `inert` sob o visor (F8); (3) recolher a observação na revisão (R4); (4) rótulos de 13 px (M5); (5) melhorias equivalentes nas telas próprias da voz Android (linha de estado reservada e rolagem até a revisão), que exigiriam build.

## 6. Roteiro curto para conferir no celular (Chrome, Android)

1. Home em retrato: digite a sistólica com 2 dígitos e toque em "próximo" no teclado. O foco deve ir para a diastólica. Depois de digitá-la, "concluído" deve recolher o teclado com o "Salvar" à vista.
2. "Registrar por fotografia": o cartão deve subir para a tela; troque o modelo (o check deve acompanhar) e toque em "Abrir câmera".
3. No visor: prévia, guia, "Cancelar" no topo e obturador na base, tudo sem rolar. Gire para paisagem: os controles vão para a direita e o obturador continua visível. Confira se o entalhe e a barra de gestos não cobrem nada.
4. Capture com um visor real; a revisão deve aparecer com o topo à vista. Confira se a região lida corresponde ao que estava na guia.
5. "Cancelar" e "Tirar outra fotografia" voltam corretamente. A câmera deve apagar a luz indicadora.
6. Voz Web: "Começar a falar". O botão não deve se mover ao passar a "Ouvindo".
7. Repita 1 a 3 com fonte grande do Android (200%) e com o tema escuro.

## 7. Registro para o relatório final

- **Fatos**: avaliação heurística por agente, sem participantes. Em 9 viewports simulados, o "Capturar" passou de "nunca visível junto com o visor" (0/9) para visível junto com ele (9/9; 8/9 sem rolar). A região lida ficou idêntica antes e depois (erro 0; teste de geometria em retrato e paisagem; e2e com o decodificador real nos dois modelos). O registro manual não mudou de fluxo: 2 toques, 5 teclas, ~7 s pelo KLM. Os alvos < 48 px com zoom de 200% caíram de 8 para 0. O deslocamento do botão da voz caiu de 40 px para 0.
- **Decisões**: as da §4.
- **Limitações**: câmera e voz simuladas; sem aparelho físico, sem teclado virtual e sem leitor de tela real; tempo estimado por KLM, não cronometrado; Android não buildado; achado offline (M4) apenas por leitura do código.
- **Reprodução** (a partir da raiz):
  ```bash
  npm ci
  node tools/ux-registro/measure.mjs --out medicoes.json [--shots pasta] [--escuro]
  node tools/fotografia-produto/e2e/e2e.mjs
  npx jest src/lib/viewfinder-geometry.test.ts src/screens/PhotoEntry.web.test.tsx src/components/bp/PhotoReadingReview.test.tsx src/screens/VoiceEntry.web.test.tsx "__tests__/app/(app)/index.test.tsx"
  npm run lint && npm run typecheck && npm test
  node tools/fotografia-produto/bundle-off.check.cjs && node tools/voz-produto/bundle-off.check.cjs && node --test tools/assisted-prod-flags.test.cjs
  ```
  Para o "antes", rode o mesmo `measure.mjs` sobre `origin/staging` com a pasta `tools/ux-registro/` copiada.

## 8. Nota de 22/12/2026 — M5

`label` e `caption` passaram de **13 para 16 px**. Foi fixado o mesmo mínimo para
`body` e para a entrada de texto de `Field`, pois o NativeWind resolvia `text-base`
como 14 no nativo. O peso e a cor continuam distinguindo os papéis. O texto
`muted` tem contraste de 4,55:1 ou mais sobre o fundo e a superfície dos dois temas.

Playwright no Chromium 154 do contêiner, com as telas reais de registro manual, revisão de voz,
Histórico, PDF e Ajustes. Sessão, dados e transcrição simulados. A fonte foi ampliada por CSS a
200%, com a largura do viewport fixa. Foram feitas as mesmas medições a 100%.
Base da comparação: `origin/staging` em `7b539ec`.

| Viewport | Tema | `label` e `caption` a 200% | Borda inferior de “Salvar medição” a 200%, antes → depois | Rolagem horizontal da página |
|---|---|---|---|---|
| 360×640 | Claro | 26 → 32 px | 759 → 777 px | 0 → 0 px |
| 360×640 | Escuro | 26 → 32 px | 759 → 777 px | 0 → 0 px |
| 412×915 | Claro | 26 → 32 px | 640 → 689 px | 0 → 0 px |
| 412×915 | Escuro | 26 → 32 px | 640 → 689 px | 0 → 0 px |

“Salvar medição” e “Confirmar e salvar medição” continuaram alcançáveis por rolagem vertical e
mediram pelo menos 48×48 px. O cartão de última medição passou a acomodar valor, unidades, pulso
e estado de sincronização sem corte lateral. A classificação e as opções de tema podem quebrar
linha. A prova de tamanho falhou na base (13 px) e passou com a correção.

O teste já encontrava corte de um valor sistólico de três dígitos a 360 px com fonte a 200%,
além de cortes no seletor de período do PDF a 200% nas duas larguras. Os mesmos cortes foram
medidos após a mudança. A fonte a 200% foi simulada no navegador e a escala do Android em
aparelho ainda requer conferência.

### 22/12/2026 — Reteste dos cortes a 200%

Playwright no Chromium 154 do contêiner, com a home e o Histórico reais e sessão e dados
sintéticos. O aviso inicial foi dispensado. O mesmo teste mediu `origin/staging` (`b086451`) e a
correção, com tamanho de fonte e entrelinha ampliados por CSS e largura do viewport fixa. Na
home, foi digitado `118/76`. No PDF, foram abertas as opções de período e as datas de
“Personalizado”. [Teste de regressão](../tools/ux-registro/font-scale.check.mjs).

| Viewport | Tema | Fonte | Excesso de largura da sistólica (px) | Controles com corte no PDF (maior excesso lateral) | Borda inferior de “Salvar medição” (px) | Rolagem horizontal (px) |
|---|---|---|---|---|---|---|
| 360×640 | Claro | 100% | 0 → 0 | 0 → 0 | 545 → 545 | 0 → 0 |
| 360×640 | Claro | 200% | 21 → 0 | 4 (42,9 px) → 0 | 946 → 946 | 0 → 0 |
| 360×640 | Escuro | 100% | 0 → 0 | 0 → 0 | 545 → 545 | 0 → 0 |
| 360×640 | Escuro | 200% | 21 → 0 | 4 (42,9 px) → 0 | 946 → 946 | 0 → 0 |
| 412×915 | Claro | 100% | 0 → 0 | 0 → 0 | 515 → 515 | 0 → 0 |
| 412×915 | Claro | 200% | 0 → 0 | 3 (29,9 px) → 0 | 858 → 858 | 0 → 0 |
| 412×915 | Escuro | 100% | 0 → 0 | 0 → 0 | 515 → 515 | 0 → 0 |
| 412×915 | Escuro | 200% | 0 → 0 | 3 (29,9 px) → 0 | 858 → 858 | 0 → 0 |

A 200%, “Personalizado”, “Início” e “Fim” excediam o espaço nas duas larguras. “Últimos 30 dias”
também excedia a 360 px. Após a correção, os alvos medidos continuaram ≥ 48×48 px, os rótulos do
PDF mediram 16/32 px e os números mediram 44/88 px. O avanço automático para a diastólica e o
registro com dois toques fora do teclado foram confirmados, com rolagem vertical para salvar
quando necessário. A escala de fonte nativa ainda requer conferência em aparelho Android.
