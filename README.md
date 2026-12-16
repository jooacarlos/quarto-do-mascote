# Quarto do Mascote & Duck

Jogo de mascote virtual 2D no navegador, feito com Vue 3, Vite e Phaser 3. O Mbranco conversa, pisca, acena, descansa no quarto e pode ir para a balada Duck, onde dança, bebe um gin e curte o camarote.

## Rodar

```bash
npm install
npm run dev
```

Abra o endereço indicado pelo Vite. Funciona com mouse e toque.

## Build

```bash
npm run build
npm run preview
```

## O que tem no jogo

- Quarto organizado com cama, abajur e janela interativos, piscada automática e aceno.
- Falas obrigatórias do Mbranco, incluindo a apresentação, o convite e os planos para a Duck.
- Botão **Balada** com sequência de felicidade, caminhada, transição pela fachada e chegada à pista.
- Duck com três áreas: **Pista**, **Bar** e **Camarote**.
- Pista com globo de discoteca, DJ interativo, NPCs clicáveis, piso interativo e animação de dança.
- Bar com bartender animado, pedido de gin e animação de bebida.
- Camarote com brinde, sparkles e NPC.
- Diálogo animado em balão, status contextual, navegação por áreas e retorno ao quarto sem recarregar a página.
- Travas de ação para evitar animações e diálogos sobrepostos.
- Efeitos sonoros sintetizados, incluindo batida de clube, com botão de mute.

## Controles

- Clique/toque no personagem, no abajur, na cama ou na janela no quarto.
- **Acenar**, **Conversar** e **Balada** na parte inferior.
- Na Duck, use **Pista**, **Bar** e **Camarote** para trocar de ambiente.
- **Dançar** / **Parar**, **Pedir gin** e **Brindar** aparecem conforme a área.
- Clique no DJ, no bartender, no globo e nos NPCs para interações extras.
- **Quarto** retorna ao quarto.
- O botão de alto-falante no canto superior direito liga/desliga o som.

## Assets

Os originais ficam preservados em `assets-source/`. As versões otimizadas usadas pelo jogo ficam em `public/assets/` e podem ser regeneradas com:

```bash
npm run assets
```

O pipeline usa `sharp` para remover fundo, recortar sprites, normalizar os frames do personagem, preparar os NPCs e o globo e otimizar os cenários. O catálogo completo está em [docs/ASSETS.md](docs/ASSETS.md).

## Estrutura

```text
src/
  game/
    animations.js        registro das animações do Mbranco
    dialogues.js         falas e prioridades
    effects.js           texturas de brilho, sombra e sparkle
    scenes/
      BedroomScene.js    quarto e saída para a Duck
      DuckScene.js       pista, bar e camarote
      TravelScene.js     transição pela fachada
    systems/
      CharacterController.js
      DialogueSystem.js
      InteractiveRegistry.js
      SoundManager.js
    scenes/
      SchoolScene.js        corredor da seção eleitoral
      SchoolVoteScene.js    ginásio com urna 13/22/67/00
      StoryStreetScene.js   ponto de ônibus da história (dia/noite)
      StoryBusScene.js      ônibus (linha 101 ou 666)
      HouseExteriorScene.js fachada da casa do Brunão
      HouseInteriorScene.js sala (gin, narguilé, quarto)
      SquareScene.js        praça do aluguel
      OcaExteriorScene.js   oca na mata
      OcaRitualScene.js     ritual + minigame de estacas
scripts/
  process-assets.mjs     pipeline do quarto
  process-v2-assets.mjs  pipeline da Duck e animações
  process-school-assets.mjs pipeline da escola
docs/ASSETS.md           catálogo de assets
```

## Repositório e site

- GitHub: https://github.com/jooacarlos/quarto-do-mascote
- Site ao vivo: https://quarto-do-mascote.netlify.app

Clonar e rodar em outro PC:

```bash
git clone https://github.com/jooacarlos/quarto-do-mascote.git
cd quarto-do-mascote
npm install
npm run dev
```

O deploy de produção usa o `netlify.toml`; depois de instalar o Netlify CLI, rode:

```bash
npm run deploy
```


## Trabalho no CEASA

O ciclo completo agora inclui **Quarto -> ponto de ônibus -> CEASA -> Duck**. O botão **Ir Trabalhar** aparece no quarto e inicia o expediente. Se a página for recarregada no meio de um turno já registrado, o botão retoma o trabalho no galpão preservando as caixas entregues.

### Controles do trabalho

- **WASD** ou **setas** para andar; o personagem respeita paredes, displays, caminhão e limites do cenário.
- **E** ou **Interagir** quando o aviso de interação aparecer.
- Clique/toque nos objetos, colegas e áreas do galpão também interage quando o Mbranco está perto.
- No celular, use o direcional na tela; ele não cobre os botões de interação.

### Fluxo do expediente

1. Sair do quarto e ir até o ponto do ônibus 101; quando o aviso aparecer, pressione **E** (ou **Interagir**) para esperar o ônibus.
2. Quando as portas abrirem, aproxime-se da porta dianteira e pressione **E** para embarcar.
3. Desembarcar, entrar no galpão e bater o ponto.
4. Falar com Seu Nilton para receber a tarefa de **8 caixas**.
5. Pegar uma caixa no caminhão e levá-la ao setor correto: **Tomate**, **Folhas** ou **Frutas**.
6. Repetir até 8/8, bater a saída e receber **$ 150** uma única vez.
7. Escolher voltar para casa ou ir para a Duck.

O saldo, o progresso do turno, as compras e os convidados ficam em `localStorage` na chave `mbranco.ceasa.save.v1`. Não há dois saldos: o mesmo valor é usado no CEASA e na Duck.

### Roubo de tomates e conversas

- Durante o expediente (após bater o ponto), aproxime-se do monte **ROUBAR TOMATE** no corredor do galpão e pressione **E** sem estar carregando: cada tomate rende **$ 6** e o total roubado aparece no aviso.
- O limite é de **3 tomates**. Se roubar mais uma vez, o Mbranco é pego e Seu Nilton manda **"Voltar para o Taco Bell"**: ele é mandado embora na hora, mas **pode voltar ao CEASA depois** começando um novo turno.
- Cada personagem tem uma conversa própria. No CEASA, Seu Nilton, Lia, Davi e Rita ouvem sempre que o Mbranco odeia trabalhar, adora o Miguel bigode e que, se o Lula ganhar, é bye bye Brasil.
- Na Duck, Bia, João caga grosso, Miguel bigode, o bartender e o DJ ouvem que a casa está cheia de bbs e que o Mbranco quer gin. Com o João, ele afirma que ele mesmo é bigode; com o Miguel, ele exalta o bigode dele.
- Ao tomar qualquer bebida no bar da Duck, o Mbranco fala que está ficando louco, que vai chegar nas bbs e que hoje nem o Brunão escapa.

### Vozes

Os áudios ficam em `public/audio/` e tocam junto com as falas escritas; o botão de som também silencia as vozes.

- **Balada / Ir pra Duck**: toca `eu-vou-pra-duck.mp3`.
- **Chegada na Duck**: toca `oi-levi.mp3`; durante a noite também podem tocar `voce-e-fiot.mp3` e `boi.mp3`.
- **Trabalhando no CEASA**: podem tocar `se-o-lula-ganhar.mp3`, `suave.mp3` e `solta-carta.mp3`.
- **Apertando interagir demais**: o Mbranco fala `para.mp3`.
- **Indo votar**: toca `eu-vou-votar.mp3`; **confirmando o voto**: toca `depois-de-votar.mp3`; **apertando interagir demais na escola**: toca `sequencia-de-baco.mp3`.

### Bar e camarote

- O menu do bar vende gin, caipirinha, cerveja e água usando o saldo virtual.
- O camarote permite convidar Bia, João caga grosso e Miguel bigode; os convidados aparecem no cenário e ficam salvos.
- Compras com saldo insuficiente são recusadas e não deixam o saldo negativo.

### Votação na escola

O ciclo agora inclui a **seção eleitoral**: o botão **Votar** aparece no quarto, junto com Museu e Balada.

1. O Mbranco fala "eu vou votar" e chega ao **corredor da escola** (armários, cabines com cortina e a porta de vidro).
2. Ande até o ginásio e pressione **E**; dentro dele, chegue perto da **URNA ELETRÔNICA** e pressione **E** de novo.
3. Na urna, digite o número e **CONFIRMA** (ou **CORRIGE** para recomeçar). Números que não fecham candidato viram **voto nulo**.
4. Três opções viram candidato na tela: **13 LULA (PT)**, **22 BOLSONARO (PL)** e **00 MBRANCO (PAINEIRAS)** — o próprio personagem.
5. Ao confirmar, a urna mostra **FIM**, o Mbranco comemora, toca `depois-de-votar.mp3` e ele volta para o quarto.

- Cada voto fica salvo em `localStorage` na chave `mbranco.school.save.v1`; é possível votar de novo quando quiser (o histórico guarda os últimos 50).
- Apertar **E** muitas vezes seguidas dentro da escola dispara o easter egg `sequencia-de-baco.mp3`.
- **Esc** volta do ginásio para o corredor ou sai da urna.

### Limitações conhecidas

- Não existe sprite dedicado de Mbranco carregando caixa; a caixa é um overlay que acompanha o corpo usando os frames de idle/walk existentes.
- O ônibus e a porta de embarque usam o cenário ilustrado, com marcadores e transições em Phaser; não há sprite separado do veículo.
- Maçãs e laranjas aparecem nos cenários, mas a tarefa usa tomate, alface e banana. O asset de cenoura existe e fica reservado para uma expansão.

## Ligação do Brunão (história com 3 ramos)

A partir do momento em que o jogo carrega, o celular pode tocar em **qualquer lugar** (5 s a 55 s, nunca depois de 1 minuto). A ligação aparece **uma vez por sessão**: recarregou o jogo, ela pode voltar. O overlay tem 3 opções: **Aceitar**, **Recusar** e **sicnorp**.

- **Aceitar**: ponto de ônibus (dia) → ônibus 101 → casa do Brunão → **conversar com o Brunão (E)** → beber gin (E) → fumar o narguilé (E) → música romântica → porta do quarto → **cerca de 18 s no quarto** → ele sai, comenta que "foi muito bom" → **+$ 500** → volta ao quarto. As interações têm tempos de animação e o jogo avisa quando é cedo demais ("Calma, boi..."). Para o Brunão ligar de novo, saia e entre no jogo novamente.
- **Recusar**: o aluguel chega **sempre maior que o saldo** (saldo + $ 200). Sem dinheiro, o jogo manda para a **praça**; lá o Brunão liga de novo, insistindo (variante intimidadora). Aceitar repete o caminho da casa e, no fim, o **aluguel é pago automaticamente** com o prêmio.
- **sicnorp**: a ligação cai de forma estranha (áudio curto, sem vazar para as próximas cenas), o jogo vai para o **ponto noturno**, **ônibus 666**, **oca**, venda nos olhos e **ritual** no pentagrama. O ritual é mais lento: **E** para fincar cada estaca, com intervalo entre elas, e os áudios são **apenas os gemidos**. No fim o Brunão dá o golpe final e o **00 morre** — o dinheiro é mantido e o jogo reinicia no quarto.

Regras de estado: progresso em `mbranco.story.save.v1` (localStorage) e controle de "ligação da sessão" em `sessionStorage`. Recarregar no meio de um ramo reinicia o ramo (sem duplicar prêmio).

Arquivos: imagens em `assets-source/story/` → `public/assets/story/`; áudios em `assets-source/story/audio/` → `public/audio/story/`. Pipeline: `scripts/process-story-assets.mjs` (incluído em `npm run assets`).

## Tela cheia e responsividade

- **Shell full-viewport**: `.app-shell` e `.game-frame` ocupam 100% da viewport (100dvh, sem padding, borda ou scroll). O canvas Phaser continua em `Scale.FIT + CENTER_BOTH` (1280x720, 16:9) e fica centralizado; as sobras de proporcao mostram um fundo tematico por cena (`.game-frame.is-*`), sem barras pretas.
- **HUD ancorado na tela**: `.hud` usa `inset` com as variaveis `--safe-top/right/bottom/left` (`env(safe-area-inset-*)`); modais/telefone/morte somam as safe areas no padding. Elementos desenhados no canvas (marcadores, prompts, urna) continuam nas coordenadas do mundo.
- **Mobile em retrato**: bloqueio com tela "Gire o celular para jogar" (`App.vue`: `matchMedia('(orientation: portrait) and (pointer: coarse)')`). Enquanto ativa, as cenas ficam pausadas e a interacao bloqueada; ao girar para paisagem o overlay some, as cenas retomam e `game.scale.refresh()` reajusta o canvas (fallback por `orientationchange`/`resize`; nao depende do bloqueio nativo de orientacao).
- **Desktop**: em 16:9 o canvas ocupa 100% da janela; em 16:10/ultrawide fica maximizado e centralizado.
