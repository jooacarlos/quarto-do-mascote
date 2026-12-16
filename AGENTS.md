# AGENTS.md

## Deploy e sincronização com o GitHub

Sempre que fizer um deploy de produção deste projeto, mantenha o repositório atualizado:

1. Rode o build/deploy (`npm run build` e o deploy no Netlify).
2. Confirme com `git status` quais arquivos fazem parte da mudança.
3. Faça commit **apenas** dos arquivos relacionados ao deploy, com mensagem no padrão do repositório (ex.: `fix: ...`, `feat: ...`, `docs: ...`, sem acentos para evitar problemas de encoding).
4. Faça `git push origin main` em seguida.
5. Verifique que `git status` está limpo e que `main` está sincronizada com `origin/main`.

Regras:

- Nunca commitar segredos, tokens ou arquivos locais (`dist/`, `node_modules/` e `.netlify/` já estão no `.gitignore`).
- Não commitar ruído sem relação com o deploy (ex.: mudanças cosméticas no `package-lock.json` podem ser descartadas com `git checkout -- package-lock.json`).
- Se o push falhar por autenticação, avisar o usuário para autenticar e então concluir o push.

### Receita de deploy (usada nos últimos deploys)

```powershell
npm.cmd run build
npx.cmd -y netlify-cli deploy --prod --dir=dist --no-build --site afbf9a69-6834-446c-9976-37ab27ffa2ae
# git: caminho completo do executável (não está no PATH)
& "C:\Program Files\Git\bin\git.exe" add <arquivos>
& "C:\Program Files\Git\bin\git.exe" commit -m "feat: mensagem sem acentos"
& "C:\Program Files\Git\bin\git.exe" push origin main
& "C:\Program Files\Git\bin\git.exe" fetch origin --quiet; & "C:\Program Files\Git\bin\git.exe" status -sb
```

- Site Netlify: `quarto-do-mascote` — id `afbf9a69-6834-446c-9976-37ab27ffa2ae` — https://quarto-do-mascote.netlify.app
- Se o Netlify pedir login: `npx.cmd -y netlify-cli login` (abre o navegador para autorizar).
- Identidade git local do repo: `jooacarlos <jooacarlos@users.noreply.github.com>` (configurada com `git config user.name/user.email` sem `--global`).
- O `npm run deploy` só funciona se `netlify` estiver no PATH; no Windows usar o comando `npx.cmd -y netlify-cli ...` acima.

## Ambiente (Windows / PowerShell 5.1)

- `git` não está no PATH: `& "C:\Program Files\Git\bin\git.exe" ...`.
- `npm.ps1` bloqueado: usar `npm.cmd` / `npx.cmd`.
- Nunca usar `Set-Content -Encoding UTF8` em JS/JSON/CSS (adiciona BOM e quebra o PostCSS/Vite). Usar Write/Edit ou UTF8 sem BOM via `.NET`.
- PowerShell: `$nlimport` vira variável vazia; usar `${nl}` ou espaço. Não há `&&`.
- Scripts de teste Playwright: `playwright-core` (canal `msedge`), arquivo `.tmp.mjs` na raiz do projeto, rodar e apagar.

## Estrutura do jogo (resumo)

- Vue 3 + Vite + Phaser 3.90. Canvas lógico 1280x720 (FIT).
- `src/game/scenes/*` — cenas (`BedroomScene`, `DuckScene`, `StreetScene`/`BusScene`/`Ceasa*`, `Museum*`, `School*`, `StoryStreetScene`, `StoryBusScene`, `HouseExteriorScene`, `HouseInteriorScene`, `SquareScene`, `OcaExteriorScene`, `OcaRitualScene`).
- `src/game/systems/*` — `SoundManager` (voz HTMLAudio com ducking, música HTMLAudio, SFX WebAudio, ring procedural), `WorkPlayer` (andar por teclado **ou** vetor de toque), `DialogueSystem`.
- `src/game/state.js` — saldo (`gameState.balance`, chave `mbranco.ceasa.save.v1`), `addMoney()`.
- `src/game/schoolState.js` (`mbranco.school.save.v1`), `src/game/storyState.js` (`mbranco.story.save.v1`) — estado persistido versionado.
- `src/game/gameBridge.js` — `setGameInstance/startStoryScene/pauseActiveScenes/resumeActiveScenes` (criado em `GameCanvas.vue`).
- `src/game/story/utils.js` — `STORY_ASSETS`, `STORY_MUSIC`, `preloadStoryAssets`, `addStoryCoverImage`, `addStoryCutout`.
- `src/App.vue` — HUD, modais (loja, pagamento, aluguel, prêmio), overlay da ligação do Brunão, tela de morte; `src/style.css`.
- Assets: originais em `assets-source/<tema>/` (+ `audio/`), scripts `scripts/process-<tema>-assets.mjs` (sharp → WebP; áudio copiado), saída em `public/assets/<tema>/` e `public/audio/<tema>/`. `npm run assets` processa todos.

## Layout fullscreen (importante)

- `.app-shell`/`.game-frame` são **full-viewport** (sem width limitada, spect-ratio, borda, sombra ou padding). Não voltar a limitar o frame: o palco 16:9 é o canvas Phaser (`FIT + CENTER_BOTH`) e as sobras usam fundo temático por classe `is-duck`/`is-work`/`is-museum`/`is-school`/`is-story`/`is-ritual`.
- `.hud` usa `inset: var(--safe-*)` (`env(safe-area-inset-*)`); overlays/modais dentro de `.game-frame` devem somar `var(--safe-*)` no padding e continuar clicáveis em telas pequenas.
- **Mobile em retrato** é bloqueado por `.rotate-lock` (`App.vue`, `matchMedia('(orientation: portrait) and (pointer: coarse)')`): pausa as cenas via `gameBridge` e retoma ao girar; `refreshScale()` chama `game.scale.refresh()` porque o Phaser faz throttle de 500 ms no resize. Fallback: eventos `orientationchange`/`resize` (não depende de `screen.orientation.lock`).
- Elementos de mundo (marcadores, prompts, urna desenhada em Phaser) continuam em coordenadas 1280x720; a urna usa zoom 1.25 em `displaySize.width < 820`.

## Convenções ao criar/alterar cenas

- Toda cena nova: registrar em `constants.js (SCENES)` + `config.js`, `init()` reseta estado, `preload()` carrega só o necessário, `shutdown()` limpa listeners (`gameBus.off`, `window.removeEventListener`, `input`), `LOCATION` emitido em `create()`.
- **Suporte a toque obrigatório** (o usuário joga no celular): zona clicável no chão (`floorZone` → `walkTo`) e toque em marcadores deve caminhar até o ponto e executar a ação (auto-interação ao chegar). Nunca depender só de teclado/E.
- Dev hook em `import.meta.env.DEV`: `window.__mascot = { scene, snapshot(), ...ações }` com `snapshot().scene` identificando a cena; usado pelos testes E2E.
- Efeitos visuais/UI de jogo desenhados em Phaser (painéis, markers com glow, prompts `setPrompt`); menus/overlays HTML no `App.vue`.
- Cenas walkáveis usam `WorkPlayer` (bounds + `obstacles`), com prompt textual e `DialogueSystem` para falas.

## Áudio

- `VOICE_LINES` em `constants.js`: falas/efeitos (HTMLAudio) via `speak(key)` — tocar uma nova voz corta a anterior; `maxDuration` limita; `startAt` fatia o arquivo; ducking da música é automático.
- Música/loops: `soundManager.playMusic(file, {loop, volume, onError})` + `stopMusic()`; arquivos em `public/audio/story/`.
- SFX sintéticos: `soundManager.play(name)` (WebAudio); ringtone procedural: `startRing/stopRing`.
- Ao trocar de cena/embarcar: `stopVoice()`/`stopMusic()` para não vazar áudio entre cenas.
- Slots de áudio ainda **pendentes** (o jogo funciona com transcrição, tocam sozinhos quando os arquivos forem adicionados em `assets-source/story/audio/` e rodar `npm run assets`): `call-brunao.mp3`, `call-intimidacao.mp3`, `arrive-house.mp3`, `romantic-music.mp3`.
- Imagens alternativas não usadas (fora do repo): `assets-source/Pentagram_ritual_sigil_on_floor_75608733.jpg`, `assets-source/story-house-livingroom3.jpg`.

## Testes

- Sem framework unitário: smoke/E2E com `playwright-core` (`chromium.launch({ channel: 'msedge' })`) contra o dev server (`npm.cmd run dev` → http://localhost:5173).
- Sempre: coletar `console` type=error e `pageerror` e exigir lista vazia.
- Usar dev hooks para navegar (`window.__phone.ring/accept/decline/sicnorp`, `window.__mascot.*`, `window.__story.reset`) e teclado/toque reais para validar interação.
- Atenção: `addInitScript` roda a cada navegação/reload e limpa storage — para testar persistência de saldo use um contexto sem init script e limpe via `evaluate`.
- QA mobile: viewport 390x844 (`isMobile/hasTouch`) — verificar que overlays cabem na tela e que dá para jogar só com toque.
- Comandos/atalho: ver `.opencode/command/smoke.md`; skill completa em `.opencode/skills/quarto-do-mascote/SKILL.md`.

## Skills de Game Development recomendadas
`phaser-core`, `game-ui-ux`, `audio-design`, `save-systems` (e `game-feel` se for polir impacto/tremor). Aplicar antes de mexer nessas áreas.

## Comandos úteis

```bash
npm install
npm run assets      # processa todos os assets-source/* -> public/
npm run dev         # http://localhost:5173
npm run build
git status --short
```
