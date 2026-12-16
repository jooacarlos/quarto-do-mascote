---
name: quarto-do-mascote
description: Desenvolvimento do jogo Quarto do Mascote (Vue 3 + Vite + Phaser 3 + Netlify) — adicionar/alterar cenas Phaser (Mbranco, urna/votação, ligação do Brunão), processar assets com sharp (assets-source -> public), áudio/voz, estado salvo em localStorage, testes E2E com playwright-core/msedge e deploy Netlify + GitHub. Use quando a tarefa mencionar quarto-do-mascote, Mbranco, urna, votação, ligação do Brunão, sicnorp, Cão Orelha, assets-source, process-*-assets, deploy do jogo ou smoke test.
---

# Quarto do Mascote — guia de trabalho

Jogo de navegador (Vue 3 + Vite + Phaser 3.90), canvas lógico 1280x720 (Scale.FIT), salvo em `localStorage` (chaves `mbranco.*.save.v1`). Produção: https://quarto-do-mascote.netlify.app (site Netlify `afbf9a69-6834-446c-9976-37ab27ffa2ae`). Repo: `jooacarlos/quarto-do-mascote` (branch `main`).

## Mapa rápido

- `src/App.vue` + `src/style.css` — HUD e overlays HTML (modais, **ligação do Brunão**, aluguel, prêmio, morte, loja). Escuta eventos do `gameBus`.
- `src/game/scenes/` — cenas: `BedroomScene` (início), `DuckScene`, `StreetScene`/`BusScene`/`CeasaFacadeScene`/`CeasaScene` (CEASA), `Museum*`, `SchoolScene`/`SchoolVoteScene` (escola + urna), `StoryStreetScene` (ponto dia/noite), `StoryBusScene` (101/666), `HouseExteriorScene`, `HouseInteriorScene`, `SquareScene`, `OcaExteriorScene`, `OcaRitualScene`.
- `src/game/systems/` — `SoundManager` (voz/música HTMLAudio com ducking, SFX WebAudio, ringtone procedural), `WorkPlayer` (anda por teclado **ou** `setTouchVector`), `DialogueSystem`, `CharacterController`.
- `src/game/state.js` — `gameState.balance`, `addMoney()`, `buyDrink`, etc. (`mbranco.ceasa.save.v1`).
- `src/game/schoolState.js` — votos da urna (`mbranco.school.save.v1`), `VOTE_OPTIONS` com `photo` (13 LULA/PT, 22 BOLSONARO/PL, 67 CÃO ORELHA/AUAU, 00 MBRANCO/PAINEIRAS).
- `src/game/storyState.js` — FSM da história (`mbranco.story.save.v1`): branch/step, aluguel (`RENT_EXTRA=200`, sempre saldo+200), `HOUSE_REWARD=500`, sessão via `sessionStorage`.
- `src/game/gameBridge.js` — `setGameInstance` (feito em `GameCanvas.vue`), `startStoryScene`, `pauseActiveScenes`, `resumeActiveScenes`.
- `src/game/story/utils.js` — `STORY_ASSETS`, `STORY_MUSIC`, `preloadStoryAssets`, `addStoryCoverImage`, `addStoryCutout`. `src/game/school/utils.js` — idem escola.
- `src/game/constants.js` — `SCENES`, `AREA_LABELS`, `VOICE_LINES`. `events.js` — `EVENTS`. `dialogues.js` — falas de `DialogueSystem`.
- `assets-source/<tema>/` (+ `audio/`) → `scripts/process-<tema>-assets.mjs` → `public/assets/<tema>/` e `public/audio/<tema>/`. `npm run assets` roda todos.
- `C:\Users\enzod_cungjsj\.config\opencode\AGENTS.md` (memória global Windows) e `AGENTS.md` do projeto (deploy/ambiente/convenções).

## Dev hooks (para testes e depuração)
- Cenas definem `window.__mascot` em DEV: `{ scene, snapshot(), ...ações }` — `snapshot().scene` identifica a cena (ex.: `'school'`, `'house-inside'`, `'oca-ritual'`, `'story-bus'`).
- `App.vue`: `window.__phone` (`ring(variant)`, `accept()`, `decline()`, `sicnorp()`, `state()`, `rent()`, `reward()`, `death()`, `revive()`), `window.__story` (`get()`, `reset()`), e `window.game` (instância Phaser).

## Layout fullscreen e rotacao
- Shell full-viewport: `.app-shell`/`.game-frame` 100% (100dvh, sem borda/padding/scroll); canvas Phaser `FIT + CENTER_BOTH` centralizado; sobras com fundo temático `.game-frame.is-*`. HUD em `.hud` com `inset: var(--safe-top) var(--safe-right) var(--safe-bottom) var(--safe-left)` (`env(safe-area-inset-*)` definidas no `:root`); modais/telefone/morte somam `var(--safe-*)` no padding.
- Mobile retrato bloqueado por `.rotate-lock` em `App.vue` (`matchMedia('(orientation: portrait) and (pointer: coarse)')`): pausa cenas, bloqueia toque; ao girar remove o overlay, retoma cenas e chama `refreshScale()` (`game.scale.refresh()` — Phaser faz throttle de 500 ms no resize). Fallback por `orientationchange`/`resize`.
- Testes de layout: `.game-frame` = viewport; canvas 1920x1080 em 1920x1080; 1440x810 centrado em 1440x900; 1920x1080 em 2560x1080; retrato 390x844 mostra `.rotate-lock` e pausa a cena; girar para 844x390 libera e o canvas vira 693x390.

## Receita: nova cena walkable
1. Criar `src/game/scenes/NomeScene.js`: `constructor`/`init` (resetar flags, `moveTarget`, `pending`), `preload` (só os assets da cena), `create` (fundo, `WorkPlayer` com `bounds`, `DialogueSystem`, marcadores, `LOCATION`, `SOUND_STATE`, `CHARACTER_STATE`, dev hook), `shutdown` (off de listeners, destroy, deletar `__mascot`).
2. Registrar em `constants.js` (`SCENES`, `AREA_LABELS`) e `config.js` (import + lista `scene`).
3. **Mobile é obrigatório**: adicionar `floorZone` clicável (`pointerdown` → `walkTo(pointer.worldX, pointer.worldY)`), processar `moveTarget` no `update` (teclado cancela o alvo), e fazer toque em marcador/porta **caminhar até o ponto e executar a ação sozinho** (`pending = 'stop'|'board'|...`), respeitando `busy`/`waiting`.
4. Prompts descritivos com `setPrompt('E — ...')` ou toast; em telas pequenas, dar zoom/controle de câmera quando a UI nativa for pequena (ver `SchoolVoteScene.applyUrnaZoom`).
5. Nos testes, o `snapshot()` deve expor o que precisar (ex.: `x`, `busy`, `step`, `phase`).

## Receita: assets com sharp
1. Originais em `assets-source/<tema>/` (fundos 16:9 ~2688x1512; cutouts PNG transparente; progresso branco/preto é removido via alpha no script).
2. Script `scripts/process-<tema>-assets.mjs`: fundos `resize(1600,900,{fit:'cover'}).webp({quality:84})`; cutouts ~900-1100px de altura, webp q88; copiar áudios para `public/audio/<tema>/` (o script da história copia qualquer `.mp3/.ogg/.wav` da pasta `audio/` — novos áudios entram sozinhos).
3. Adicionar o script no `"assets"` do `package.json`.
4. Declarar assets em `STORY_ASSETS`/equivalente + `preloadStoryAssets` (inclui texturas do personagem: `char-*`, `mb-walk-*`, `mb-happy-*`, `mb-talk-*`, `mb-drink-*`).
5. Se um arquivo opcional faltar, o `playMusic`/`playVoice` falham em silêncio (`onError`/`error` listener) — sempre testar com `voiceKey`/`isMusicPlaying`.

## Áudio
- Falas (`VOICE_LINES` → `speak(key, {volume, maxDuration, startAt})`): canal de voz único; nova fala corta a anterior; ducking da música é automático; `stopVoice()` ao embarcar/trocar de cena para não vazar.
- Música/loops: `soundManager.playMusic(file, {loop, volume, onError})`, `stopMusic()`; `STORY_MUSIC = { romantic, ritual, bus, room }` (room = gemidos, usado no quarto e no ritual; `VOICE_LINES.moans` aponta para o mesmo arquivo).
- SFX sintéticos: `soundManager.play('ui'|'door'|'clink'|'sip'|'error'|'cheer'|...)`; ringtone `startRing/stopRing`.
- Slots pendentes (tocam quando o arquivo existir): `call-brunao.mp3`, `call-intimidacao.mp3`, `arrive-house.mp3`, `romantic-music.mp3`.

## História da ligação (resumo de estado)
- Ligação global: armada 1x por sessão (`sessionStorage`), 5–55 s após o 1º `READY` (adia se `traveling`); pausa a cena ativa (`pauseActiveScenes`).
- Aceitar → `StoryStreetScene(day)` → toque no ponto (3,4 s) → `StoryBusScene(house)` → `HouseExteriorScene` → `HouseInteriorScene` (conversar com Brunão → gin → narguilé → romance → porta → ~18 s no quarto → sair/falas → +$500 → quarto). Recarga necessária para nova ligação (texto no modal/toast).
- Recusar → aluguel = saldo+200 → praça → ligação insistente (a cada ~8 s) → aceitar segue a casa → aluguel pago automático no prêmio.
- sicnorp → glitch (6 s de áudio) → ponto noturno → ônibus 666 → oca → ritual (venda 4,6 s + revelação + estacas com `E` e cooldown 1,6 s, só gemidos) → Brunão → morte → renascer no quarto.

## Testes E2E (playwright-core + msedge)
- Rodar dev server: checar `http://localhost:5173` antes; se preciso `Start-Process npm.cmd "run","dev" -WindowStyle Hidden`.
- Script `.tmp.mjs` na raiz do projeto (ESM resolve `playwright-core` de `node_modules`), rodar com `node`, apagar depois.
- Esqueleto: `chromium.launch({ channel: 'msedge' })`; coletar `console` (type=error) e `pageerror` e exigir `errors.length === 0`; `page.addInitScript(() => { localStorage.clear(); sessionStorage.clear() })` para estado limpo; usar `waitForFunction(() => window.__mascot?.snapshot?.().scene === '...')`.
- Cobrir: ramo aceitar (toque/E reais, esperar `.reward-card`, saldo +500), recusar (`.rent-card` = saldo+200, praça, prêmio paga aluguel), sicnorp (transições, `voiceKey === 'moans'`, 5 estacas, `.death-overlay`), votação (13 negado, 67/22/00 registram, foto no visor, Esc bloqueado com voz), mobile 390x844 (`isMobile: true, hasTouch: true`) medindo `getBoundingClientRect` de `.phone-card`/`.rent-card` dentro do viewport e câmera com zoom ≈1.25 na urna.
- Cuidado: `addInitScript` roda também em `reload()` e limpa storage — para persistência use contexto novo sem init script.

## Deploy (sempre seguir o AGENTS.md)
```powershell
npm.cmd run build
npx.cmd -y netlify-cli deploy --prod --dir=dist --no-build --site afbf9a69-6834-446c-9976-37ab27ffa2ae
& "C:\Program Files\Git\bin\git.exe" add <arquivos relacionados>
& "C:\Program Files\Git\bin\git.exe" commit -m "feat: ..."   # sem acentos
& "C:\Program Files\Git\bin\git.exe" push origin main
& "C:\Program Files\Git\bin\git.exe" fetch origin --quiet; & "C:\Program Files\Git\bin\git.exe" status -sb
```
- Deploy só de arquivos relacionados; não commitar `dist/`, `.netlify/`, imagens alternativas não usadas.
- Após deploy, conferir que assets novos respondem 200 na URL de produção (HEAD via `Invoke-WebRequest`).

## Armadilhas (já custaram tempo)
- `Set-Content -Encoding UTF8` no PowerShell 5.1 grava BOM → quebra PostCSS. Usar Write/Edit.
- `$nlimport` em string PowerShell vira variável vazia; usar `${nl}`.
- `.Replace()` com CRLF não casa com arquivos criados pelo Write (LF); preferir Edit.
- Cenas novas: esquecer input de toque (mobile travado) ou handler de E (ritual só com hook) — sempre validar com teclado/toque reais.
- Ao mostrar um modal de estado persistido (ex.: aluguel), checar a cena atual para não reaparecer em outra cena.
- `stopVoice()`/`stopMusic()` ao trocar de cena para não vazar áudio.
