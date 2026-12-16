import Phaser from 'phaser'
import { GAME_HEIGHT, GAME_WIDTH, SCENES } from '../constants.js'
import { EVENTS } from '../events.js'
import { gameBus } from '../bus.js'
import { getSoundManager } from '../systems/SoundManager.js'
import WorkPlayer from '../systems/WorkPlayer.js'
import DialogueSystem from '../systems/DialogueSystem.js'
import { createCharacterAnimations } from '../animations.js'
import { ensureEffectTextures } from '../effects.js'
import { addSchoolCoverImage, preloadSchoolAssets } from '../school/utils.js'
import { registerSchoolPress, speak } from '../voice.js'
import { VOTE_OPTIONS, recordVote } from '../schoolState.js'

const URNA_DEPTH = 2000

export default class SchoolVoteScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENES.SCHOOL_VOTE })
    this.markers = []
    this.moveTarget = null
    this.pendingMarker = null
    this.leaving = false
    this.currentPrompt = ''
    this.urnaOpen = false
    this.finishing = false
    this.typed = []
  }

  init(data = {}) {
    this.from = data.from ?? 'school'
    this.markers = []
    this.moveTarget = null
    this.pendingMarker = null
    this.leaving = false
    this.currentPrompt = ''
    this.urnaOpen = false
    this.finishing = false
    this.typed = []
  }

  preload() {
    preloadSchoolAssets(this)
  }

  create() {
    this.cameras.main.setBackgroundColor('#0a1016')
    this.cameras.main.fadeIn(420, 2, 8, 12)

    ensureEffectTextures(this)
    createCharacterAnimations(this)

    this.soundManager = getSoundManager()
    this.soundManager.setClubMode(false)
    this.soundManager.stopStory()

    this.dialogue = new DialogueSystem(this)

    addSchoolCoverImage(this, 'school-gym', { zoom: 1.03 })
    this.add
      .rectangle(GAME_WIDTH / 2, 600, GAME_WIDTH, 240, 0x04090f, 0.3)
      .setDepth(-9)

    this.player = new WorkPlayer(this, {
      x: GAME_WIDTH / 2,
      y: 690,
      height: 350,
      bounds: { left: 130, right: 1150, top: 540, bottom: 684 },
      obstacles: [],
      onInteract: () => {
        registerSchoolPress()
        this.interactNearest()
      }
    })
    this.player.sprite.setDepth(694)

    this.promptBackground = this.add
      .rectangle(GAME_WIDTH / 2, 514, 420, 36, 0x04121a, 0.82)
      .setStrokeStyle(1, 0x9fe8c8, 0.4)
      .setDepth(1500)
      .setVisible(false)
    this.promptText = this.add
      .text(GAME_WIDTH / 2, 514, '', {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#eafff3',
        letterSpacing: 1
      })
      .setOrigin(0.5)
      .setDepth(1501)
      .setVisible(false)

    this.add
      .text(GAME_WIDTH - 24, GAME_HEIGHT - 16, 'WASD / SETAS  •  TOQUE NO CHÃO  •  E PARA INTERAGIR', {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#dffbe9',
        letterSpacing: 1
      })
      .setOrigin(1, 1)
      .setAlpha(0.55)
      .setDepth(1400)

    this.floorZone = this.add
      .zone(GAME_WIDTH / 2, 578, GAME_WIDTH, 162)
      .setOrigin(0.5, 0)
      .setDepth(-1)
      .setInteractive()
    this.floorZone.on('pointerdown', (pointer) => {
      this.walkTo(pointer.worldX, pointer.worldY)
    })

    this.createMarker({
      id: 'urna',
      x: 545,
      y: 605,
      color: 0x9fe8c8,
      label: 'URNA ELETRÔNICA',
      action: () => this.openUrna()
    })
    this.createMarker({
      id: 'exit',
      x: 175,
      y: 630,
      color: 0x8fd4ff,
      label: 'SAÍDA',
      action: () => this.backToCorridor()
    })

    this.handleToggleSound = () => {
      const enabled = this.soundManager.toggle()
      gameBus.emit(EVENTS.SOUND_STATE, enabled)
    }
    this.handleVoteExit = () => {
      if (this.blockIfVoicePlaying()) return
      this.backToCorridor()
    }

    gameBus.on(EVENTS.TOGGLE_SOUND, this.handleToggleSound)
    gameBus.on(EVENTS.REQUEST_VOTE_EXIT, this.handleVoteExit)
    this.events.once('shutdown', this.shutdown, this)

    this.handleEscapeKey = (event) => {
      if (event.key !== 'Escape') return
      if (this.urnaOpen) {
        if (!this.finishing) this.closeUrna()
        return
      }
      if (this.blockIfVoicePlaying()) return
      if (!this.finishing) this.backToCorridor()
    }
    window.addEventListener('keydown', this.handleEscapeKey)

    gameBus.emit(EVENTS.CHARACTER_STATE, 'idle')
    gameBus.emit(EVENTS.SOUND_STATE, !this.soundManager.muted)
    gameBus.emit(EVENTS.LOCATION, { scene: 'school', area: 'school-gym', traveling: false })

    if (import.meta.env.DEV) {
      window.__mascot = {
        scene: this,
        urna: () => this.openUrna(),
        back: () => this.backToCorridor(),
        vote: (number) => {
          if (!this.urnaOpen) this.openUrna()
          const normalized = String(number).padStart(2, '0')
          this.typed = [...normalized]
          this.refreshUrnaScreen()
          this.submitVoteNumber(normalized)
        },
        snapshot: () => ({
          scene: 'school-gym',
          urnaOpen: this.urnaOpen,
          typed: this.typed.join(''),
          prompt: this.currentPrompt
        })
      }
    }
  }

  createMarker({ id, x, y, color, label, action }) {
    const marker = { id, x, y, label, action }

    marker.glow = this.add
      .ellipse(x, y, 190, 54, color, 0.12)
      .setStrokeStyle(2, color, 0.68)
      .setDepth(y - 3)
    this.tweens.add({
      targets: marker.glow,
      alpha: { from: 0.35, to: 0.88 },
      scaleX: { from: 0.95, to: 1.05 },
      scaleY: { from: 0.95, to: 1.05 },
      duration: 1250,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    })

    marker.label = this.add
      .text(x, y - 44, label, {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#fff5e6',
        stroke: '#0a1512',
        strokeThickness: 4,
        letterSpacing: 1
      })
      .setOrigin(0.5, 1)
      .setDepth(y + 12)
      .setAlpha(0.95)

    marker.zone = this.add
      .zone(x, y, 230, 130)
      .setOrigin(0.5)
      .setDepth(y + 20)
      .setInteractive({ useHandCursor: true })
    marker.zone.on('pointerdown', () => {
      if (this.isNearMarker(marker)) {
        if (!this.blockIfVoicePlaying()) marker.action()
      } else {
        this.walkTo(x, Math.min(y + 20, 676), marker)
      }
    })

    this.markers.push(marker)
    return marker
  }

  walkTo(x, y, marker = null) {
    if (this.leaving || this.urnaOpen) return
    this.moveTarget = {
      x: Phaser.Math.Clamp(x, 140, 1140),
      y: Phaser.Math.Clamp(y, 548, 678)
    }
    this.pendingMarker = marker
  }

  isNearMarker(marker, radius = 150) {
    if (!this.player) return false
    return this.player.distanceTo(marker.x, marker.y) <= radius
  }

  nearestMarker() {
    let nearest = null
    let best = Infinity
    for (const marker of this.markers) {
      const distance = this.player?.distanceTo(marker.x, marker.y) ?? Infinity
      if (distance < best && distance <= 150) {
        best = distance
        nearest = marker
      }
    }
    return nearest
  }

  setPrompt(text) {
    if (text === this.currentPrompt) return
    this.currentPrompt = text
    if (!text) {
      this.promptBackground.setVisible(false)
      this.promptText.setVisible(false)
      return
    }
    this.promptText.setText(text)
    this.promptBackground
      .setDisplaySize(Math.max(320, this.promptText.width + 44), 36)
      .setVisible(true)
    this.promptText.setVisible(true)
  }

  audioBusy() {
    return Boolean(this.soundManager?.isVoicePlaying?.())
  }

  blockIfVoicePlaying() {
    if (!this.audioBusy()) return false
    gameBus.emit(EVENTS.TOAST, 'Espera o Mbranco terminar de falar, boi.')
    return true
  }

  interactNearest() {
    if (this.leaving || this.urnaOpen) return
    if (this.blockIfVoicePlaying()) return
    const marker = this.nearestMarker()
    if (!marker) {
      gameBus.emit(EVENTS.TOAST, 'Chegue mais perto da urna ou da saída.')
      return
    }
    marker.action()
  }

  openUrna() {
    if (this.urnaOpen || this.leaving) return
    this.urnaOpen = true
    this.finishing = false
    this.typed = []
    this.player?.setLocked(true)
    this.setPrompt('')
    this.soundManager.play('ui')
    gameBus.emit(EVENTS.MOVE_LOCK, true)
    this.applyUrnaZoom(true)
    this.buildUrnaPanel()
  }

  applyUrnaZoom(enabled) {
    const smallScreen = (this.scale?.displaySize?.width ?? 1280) < 820
    if (smallScreen) {
      this.cameras.main.centerOn(640, 372)
      this.cameras.main.zoomTo(enabled ? 1.25 : 1, enabled ? 280 : 220, 'Sine.easeInOut')
    } else {
      this.cameras.main.centerOn(640, 360)
      this.cameras.main.zoomTo(1, 220, 'Sine.easeInOut')
    }
  }

  buildUrnaPanel() {
    this.urnaContainer = this.add.container(0, 0).setDepth(URNA_DEPTH)

    const backdrop = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x03070c, 0.62)
      .setDepth(0)
      .setInteractive()
    this.urnaContainer.add(backdrop)

    const panel = this.add
      .rectangle(640, 360, 760, 580, 0xd9dee5, 0.98)
      .setStrokeStyle(3, 0x2a3138, 1)
      .setDepth(1)
    this.urnaContainer.add(panel)
    this.urnaPanel = panel

    const header = this.add
      .rectangle(640, 104, 760, 56, 0x1f6e43, 1)
      .setDepth(2)
    const headerText = this.add
      .text(640, 104, 'JUSTIÇA ELEITORAL  •  SEÇÃO 0001  •  MBRANCO CITY', {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '17px',
        fontStyle: 'bold',
        color: '#ffffff',
        letterSpacing: 2
      })
      .setOrigin(0.5)
      .setDepth(3)
    this.urnaContainer.add(header)
    this.urnaContainer.add(headerText)

    const screen = this.add
      .rectangle(440, 380, 340, 360, 0x0a1018, 1)
      .setStrokeStyle(2, 0x9fe8c8, 0.55)
      .setDepth(2)
    this.urnaContainer.add(screen)

    const role = this.add
      .text(440, 240, 'PRESIDENTE  •  VOTO', {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#9fe8c8',
        letterSpacing: 2
      })
      .setOrigin(0.5)
      .setDepth(3)
    this.urnaContainer.add(role)

    this.digitBoxes = []
    for (let index = 0; index < 2; index += 1) {
      const x = 402 + index * 76
      const box = this.add
        .rectangle(x, 300, 58, 72, 0x101b26, 1)
        .setStrokeStyle(2, 0xdfe8ef, 0.8)
        .setDepth(3)
      const digit = this.add
        .text(x, 300, '', {
          fontFamily: 'Consolas, monospace',
          fontSize: '48px',
          fontStyle: 'bold',
          color: '#ffffff'
        })
        .setOrigin(0.5)
        .setDepth(4)
      this.urnaContainer.add(box)
      this.urnaContainer.add(digit)
      this.digitBoxes.push(digit)
    }

    this.candidateName = this.add
      .text(440, 360, '', {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#ffffff'
      })
      .setOrigin(0.5)
      .setDepth(4)
    this.candidateParty = this.add
      .text(440, 390, '', {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#9fe8c8',
        letterSpacing: 1
      })
      .setOrigin(0.5)
      .setDepth(4)
    this.candidateFrame = this.add
      .rectangle(440, 450, 112, 112, 0x101b26, 1)
      .setStrokeStyle(2, 0x9fe8c8, 0.5)
      .setDepth(3)
      .setVisible(false)
    this.candidatePhoto = this.add
      .image(440, 450, 'candidate-mbranco')
      .setDisplaySize(104, 104)
      .setDepth(4)
      .setVisible(false)
    this.urnaHint = this.add
      .text(440, 524, 'DIGITE O NÚMERO DO CANDIDATO', {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#ffd9a8',
        letterSpacing: 1
      })
      .setOrigin(0.5)
      .setDepth(4)
    this.urnaContainer.add(this.candidateName)
    this.urnaContainer.add(this.candidateParty)
    this.urnaContainer.add(this.candidateFrame)
    this.urnaContainer.add(this.candidatePhoto)
    this.urnaContainer.add(this.urnaHint)

    const keyLabels = ['1', '2', '3', '4', '5', '6', '7', '8', '9']
    keyLabels.forEach((label, index) => {
      const column = index % 3
      const row = Math.floor(index / 3)
      this.makeUrnaKey(780 + column * 86, 230 + row * 70, label)
    })
    this.makeUrnaKey(866, 440, '0')

    this.makeUrnaAction(908, 500, 160, 58, 'CONFIRMA', 0x2e9e5b, 0x49c47d, () => this.confirmVote())
    this.makeUrnaAction(762, 500, 120, 58, 'CORRIGE', 0xd9822b, 0xf0a24e, () => this.correctVote())
  }

  makeUrnaKey(x, y, label) {
    const background = this.add
      .rectangle(x, y, 74, 58, 0x1c242e, 1)
      .setStrokeStyle(1, 0x8fa4b5, 0.7)
      .setDepth(2)
      .setInteractive({ useHandCursor: true })
    const text = this.add
      .text(x, y, label, {
        fontFamily: 'Consolas, monospace',
        fontSize: '28px',
        fontStyle: 'bold',
        color: '#ffffff'
      })
      .setOrigin(0.5)
      .setDepth(3)

    background.on('pointerover', () => background.setFillStyle(0x2c3a48))
    background.on('pointerout', () => background.setFillStyle(0x1c242e))
    background.on('pointerdown', () => this.pressDigit(label))

    this.urnaContainer.add(background)
    this.urnaContainer.add(text)
  }

  makeUrnaAction(x, y, width, height, label, baseColor, hoverColor, onClick) {
    const background = this.add
      .rectangle(x, y, width, height, baseColor, 1)
      .setStrokeStyle(2, 0xffffff, 0.25)
      .setDepth(2)
      .setInteractive({ useHandCursor: true })
    const text = this.add
      .text(x, y, label, {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#ffffff',
        letterSpacing: 1
      })
      .setOrigin(0.5)
      .setDepth(3)

    background.on('pointerover', () => background.setFillStyle(hoverColor))
    background.on('pointerout', () => background.setFillStyle(baseColor))
    background.on('pointerdown', () => {
      if (!this.finishing) onClick()
    })

    this.urnaContainer.add(background)
    this.urnaContainer.add(text)
  }

  pressDigit(digit) {
    if (!this.urnaOpen || this.finishing) return
    registerSchoolPress()
    if (this.typed.length >= 2) return
    this.typed.push(digit)
    this.soundManager.play('ui')
    this.refreshUrnaScreen()
  }

  refreshUrnaScreen() {
    for (let index = 0; index < 2; index += 1) {
      this.digitBoxes[index].setText(this.typed[index] ?? '')
    }
    if (this.typed.length < 2) {
      this.candidateName.setText('')
      this.candidateParty.setText('')
      this.hideCandidatePhoto()
      this.urnaHint.setText('DIGITE O NÚMERO DO CANDIDATO').setColor('#ffd9a8')
      return
    }
    const option = VOTE_OPTIONS[this.typed.join('')]
    if (option) {
      this.candidateName.setText(option.name)
      this.candidateParty.setText(`PARTIDO ${option.party}  •  NÚMERO ${option.number}`)
      this.showCandidatePhoto(option.photo)
      this.urnaHint.setText('APERTE CONFIRMA PARA VOTAR').setColor('#9fe8c8')
    } else {
      this.candidateName.setText('')
      this.candidateParty.setText('')
      this.hideCandidatePhoto()
      this.urnaHint.setText('VOTO NULO  •  APERTE CORRIGE').setColor('#ff9d9d')
    }
  }

  showCandidatePhoto(key) {
    if (!this.candidatePhoto || !key) {
      this.hideCandidatePhoto()
      return
    }
    this.candidatePhoto.setTexture(key).setDisplaySize(104, 104).setVisible(true)
    this.candidateFrame?.setVisible(true)
  }

  hideCandidatePhoto() {
    this.candidatePhoto?.setVisible(false)
    this.candidateFrame?.setVisible(false)
  }

  correctVote() {
    if (!this.urnaOpen || this.finishing) return
    registerSchoolPress()
    this.typed = []
    this.soundManager.play('ui')
    this.refreshUrnaScreen()
  }

  confirmVote() {
    if (!this.urnaOpen || this.finishing) return
    if (this.typed.length < 2) {
      gameBus.emit(EVENTS.TOAST, 'Digite os dois números, boi.')
      return
    }
    this.submitVoteNumber(this.typed.join(''))
  }

  submitVoteNumber(number) {
    if (!this.urnaOpen || this.finishing) return
    const option = VOTE_OPTIONS[number]
    if (!option) {
      this.rejectVote('VOTO NULO  •  APERTE CORRIGE')
      this.dialogue.say('voteNull', { force: true, interrupt: true })
      return
    }
    if (option.number === '13') {
      this.rejectVote('VOTO NEGADO, BOI!')
      speak('workLula', { volume: 0.9 })
      this.dialogue.say('voteLulaNo', { force: true, interrupt: true })
      return
    }
    this.castVote(option)
  }

  rejectVote(hintText, hintColor = '#ff9d9d') {
    this.soundManager.play('error')
    this.typed = []
    this.refreshUrnaScreen()
    this.urnaHint?.setText(hintText).setColor(hintColor)
    this.tweens.add({
      targets: this.urnaPanel,
      x: { from: 634, to: 646 },
      duration: 55,
      yoyo: true,
      repeat: 3,
      onComplete: () => this.urnaPanel?.setX(640)
    })
  }

  castVote(option) {
    if (!option || this.finishing) return
    this.finishing = true
    recordVote(option.number)

    this.digitBoxes.forEach((box) => box.setText(''))
    this.candidateName.setText('')
    this.candidateParty.setText('')
    this.hideCandidatePhoto()
    this.urnaHint.setText('VOTO REGISTRADO').setColor('#9fe8c8')

    const fim = this.add
      .text(440, 380, 'FIM', {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '80px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#1f6e43',
        strokeThickness: 8
      })
      .setOrigin(0.5)
      .setDepth(URNA_DEPTH + 10)
      .setAlpha(0)
    this.tweens.add({ targets: fim, alpha: 1, scale: 1.08, duration: 320 })

    for (let index = 0; index < 14; index += 1) {
      const sparkle = this.add
        .image(
          440 + Phaser.Math.Between(-150, 150),
          380 + Phaser.Math.Between(-120, 120),
          'sparkle'
        )
        .setScale(Phaser.Math.FloatBetween(0.1, 0.24))
        .setTint(0xbef5cf)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(URNA_DEPTH + 9)
      this.tweens.add({
        targets: sparkle,
        alpha: 0,
        y: sparkle.y - Phaser.Math.Between(24, 60),
        duration: Phaser.Math.Between(700, 1400),
        delay: index * 45,
        onComplete: () => sparkle.destroy()
      })
    }

    this.soundManager.play('cheer')
    speak('voteDone', { volume: 0.9 })
    this.speakVoteDone(option)
    this.player?.sprite.anims.play('mb-happy', true)
    this.time.delayedCall(2800, () => this.finishAndLeave())
  }

  speakVoteDone(option) {
    const id =
      option.number === '22' ? 'voteBolsonaro' : option.number === '67' ? 'voteDog' : 'voteSelf'
    this.dialogue.say(id, { force: true, interrupt: true })
  }

  closeUrna() {
    if (!this.urnaOpen || this.finishing) return
    this.urnaOpen = false
    this.typed = []
    this.soundManager.play('ui')
    this.urnaContainer?.destroy()
    this.urnaContainer = null
    this.player?.setLocked(false)
    gameBus.emit(EVENTS.MOVE_LOCK, false)
    this.applyUrnaZoom(false)
  }

  finishAndLeave() {
    this.urnaContainer?.destroy()
    this.urnaContainer = null
    this.urnaOpen = false
    gameBus.emit(EVENTS.MOVE_LOCK, false)
    this.applyUrnaZoom(false)
    this.leaveToBedroom()
  }

  leaveToBedroom() {
    if (this.leaving) return
    this.leaving = true
    this.dialogue.say('voteAfter', { force: true, interrupt: true, priority: 40 })
    gameBus.emit(EVENTS.TRAVEL_STATE, {
      phase: 'leaving',
      from: 'school',
      target: 'bedroom'
    })
    this.cameras.main.fadeOut(420, 8, 6, 10)
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start(SCENES.BEDROOM, { from: 'school' })
    })
  }

  backToCorridor() {
    if (this.leaving) return
    this.leaving = true
    this.player?.setLocked(true)
    this.soundManager.play('door')
    this.cameras.main.fadeOut(320, 4, 10, 8)
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start(SCENES.SCHOOL, { from: 'gym' })
    })
  }

  update() {
    if (!this.player || this.leaving || this.urnaOpen) return

    const keyboardMoving =
      this.player.cursors.left.isDown ||
      this.player.cursors.right.isDown ||
      this.player.cursors.up.isDown ||
      this.player.cursors.down.isDown ||
      this.player.keys.left.isDown ||
      this.player.keys.right.isDown ||
      this.player.keys.up.isDown ||
      this.player.keys.down.isDown

    if (keyboardMoving) {
      this.moveTarget = null
      this.pendingMarker = null
    }

    if (this.moveTarget) {
      const dx = this.moveTarget.x - this.player.sprite.x
      const dy = this.moveTarget.y - this.player.sprite.y
      const distance = Math.hypot(dx, dy)
      if (distance < 7) {
        this.player.setTouchVector({ x: 0, y: 0 })
        this.moveTarget = null
        const marker = this.pendingMarker
        this.pendingMarker = null
        if (marker && this.isNearMarker(marker) && !this.blockIfVoicePlaying()) marker.action()
      } else {
        this.player.setTouchVector({
          x: dx / distance,
          y: dy / distance
        })
      }
    } else {
      this.player.setTouchVector({ x: 0, y: 0 })
    }

    this.player.update(this.game.loop.delta)

    const nearest = this.nearestMarker()
    if (!nearest) {
      this.setPrompt('')
    } else if (nearest.id === 'urna') {
      this.setPrompt('E - Usar a urna eletrônica')
    } else {
      this.setPrompt('E - Voltar para o corredor')
    }
  }

  shutdown() {
    gameBus.off(EVENTS.TOGGLE_SOUND, this.handleToggleSound)
    gameBus.off(EVENTS.REQUEST_VOTE_EXIT, this.handleVoteExit)
    window.removeEventListener('keydown', this.handleEscapeKey)
    this.handleEscapeKey = null
    this.player?.destroy()
    this.player = null
    this.markers = []
    this.urnaContainer?.destroy()
    this.urnaContainer = null
    this.dialogue?.destroy()
    this.dialogue = null
    this.soundManager?.setClubMode(false)
    this.soundManager = null
    if (import.meta.env.DEV && window.__mascot?.scene === this) {
      delete window.__mascot
    }
  }
}
