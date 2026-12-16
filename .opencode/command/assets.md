---
description: Processa os assets de assets-source/ para public/ (sharp -> WebP; copia audio) e lista o resultado e pendencias.
agent: build
---

Processe os assets do jogo. Argumento opcional (tema especifico, ex.: story, school): $ARGUMENTS

Passos:
1. Se $ARGUMENTS indicar um tema, rode apenas o script correspondente em `scripts/process-<tema>-assets.mjs` (ex.: `node scripts/process-story-assets.mjs`); senão rode `npm.cmd run assets`.
2. Liste os arquivos gerados em `public/assets/<tema>/` e `public/audio/<tema>/`.
3. Confira os slots de audio pendentes em `assets-source/story/audio/`: `call-brunao.mp3`, `call-intimidacao.mp3`, `arrive-house.mp3`, `romantic-music.mp3` — informe quais existem/estao faltando.
4. Reporte o resultado de forma curta (gerados, faltando, erros).
