---
description: Builda, publica no Netlify (produção) e sincroniza o GitHub com commit e push.
agent: build
---

Publique o jogo seguindo o AGENTS.md do projeto. Argumento opcional (mensagem de commit): $ARGUMENTS

Passos:
1. Rode `npm.cmd run build` e confirme que passou (ignorar aviso de chunk > 500 kB).
2. Verifique `git status --short` e identifique os arquivos relacionados à mudança.
3. Publique em produção:
   `npx.cmd -y netlify-cli deploy --prod --dir=dist --no-build --site afbf9a69-6834-446c-9976-37ab27ffa2ae`
   (se pedir login, informe o usuário para rodar `npx.cmd -y netlify-cli login`).
4. Confirme que assets novos respondem 200 na URL de produção (`Invoke-WebRequest -Method Head https://quarto-do-mascote.netlify.app/...`).
5. Commit apenas dos arquivos da mudança com mensagem sem acentos (use $ARGUMENTS se fornecido; senão derive do diff, padrão `feat:`/`fix:`/`docs:`), usando o caminho completo do git:
   `& "C:\Program Files\Git\bin\git.exe" add <arquivos>` / `commit` / `push origin main`.
6. Rode `& "C:\Program Files\Git\bin\git.exe" fetch origin --quiet; & "C:\Program Files\Git\bin\git.exe" status -sb` e confirme `main...origin/main` sincronizado.
7. Reporte: URLs do deploy, hash do commit e status final.
