---
description: Roda o E2E completo (ligação do Brunão x3 ramos, votação, mobile) com playwright-core/msedge e reporta OK/FALHA.
agent: build
---

Valide o jogo rodando localmente. Argumento opcional (foco do teste): $ARGUMENTS

Passos:
1. Garanta o dev server: teste `http://localhost:5173`; se não estiver no ar, suba com `Start-Process npm.cmd -ArgumentList "run","dev" -WindowStyle Hidden` e aguarde responder (anote para encerrar depois, se você subiu).
2. Leia `.opencode/skills/quarto-do-mascote/SKILL.md` e siga o roteiro de E2E. Crie um script `.smoke.tmp.mjs` na raiz do projeto, rode com `node`, e apague o arquivo no fim (inclusive em caso de erro).
3. Cubra (se $ARGUMENTS restringir, foque no pedido):
   - boot sem erros de console;
   - ligação: aceitar (quarto ≥20s, prêmio 500, saldo +500), recusar (aluguel = saldo+200, praça, ligação insistente, aluguel pago automático) e sicnorp (ponta noturna → 666 → oca → ritual 5 estacas com `E` real e `voiceKey==='moans'` → morte → renascer);
   - votação: 13 negado, 67 registrado, foto no visor, Esc bloqueado com voz;
   - mobile 390x844 touch: `.phone-card` e `.rent-card` dentro do viewport, zoom 1.25 na urna, toque no ponto/porta da história anda e executa sozinho.
4. Se você subiu o servidor, encerre-o no fim (`taskkill /PID ... /T /F`).
5. Reporte OK/FALHOU por item com valores medidos e erros de console. Não commite nada.
