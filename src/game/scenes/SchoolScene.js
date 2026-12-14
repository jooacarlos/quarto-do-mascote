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
import { registerSchoolPress } from '../voice.js'

export default class SchoolScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENES.SCHOOL })
    this.markers = []
    this.moveTarget = null
    this.pendingMarker = null
    this.leaving = false
    this.currentPrompt = ''
  }

  init(data = {}) {
    this.from = data.from ?? 'bedroom'
    this.markers = []
    this.moveTarget = null
    this.pendingMarker = null
    this.leaving = false
    this.currentPrompt = ''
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

    addSchoolCoverImage(this, 'school-corridor', { zoom: 1.03 })
    this.add
      .rectangle(GAME_WIDTH / 2, 600, GAME_WIDTH, 240, 0x04090f, 0.32)
      .setDepth(-9)

    const spawn = this.from === 'gym' ? { x: 1010, y: 660 } : { x: GAME_WIDTH / 2, y: 690 }

    this.player = new WorkPlayer(this, {
      x: spawn.x,
      y: spawn.y,
      height: 350,
      bounds: { left: 130, right: 1150, top: 540, bottom: 684 },
      obstacles: [],
      onInteract: () => {
        registerSchoolPress()
        this.interactNearest()
      }
    })
    this.player.sprite.setDepth(spawn.y + 4)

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
      id: 'gym',
      x: 430,
      y: 612,
      color: 0x9fe8c8,
      label: 'GINÁSIO - URNA',
      action: () => this.enterGym()
    })
    this.createMarker({
      id: 'ballot',
      x: 205,
      y: 625,
      color: 0xffcf8a,
      label: 'CÉDULAS',
      action: () => {
        this.soundManager.play('ui')
        this.dialogue.say('voteBallotBox', { force: true, interrupt: true })
      }
    })
    this.createMarker({
      id: 'exit',
      x: 1075,
      y: 625,
      color: 0x8fd4ff,
      label: 'SAIR',
      action: () => this.exitToBedroom()
    })

    this.handleToggleSound = () => {
      const enabled = this.soundManager.toggle()
      gameBus.emit(EVENTS.SOUND_STATE, enabled)
    }
    this.handleVoteExit = () => {
      if (this.blockIfVoicePlaying()) return
      this.exitToBedroom()
    }

    gameBus.on(EVENTS.TOGGLE_SOUND, this.handleToggleSound)
    gameBus.on(EVENTS.REQUEST_VOTE_EXIT, this.handleVoteExit)
    this.events.once('shutdown', this.shutdown, this)

    this.handleEscapeKey = (event) => {
      if (event.key !== 'Escape') return
      if (this.blockIfVoicePlaying()) return
      this.exitToBedroom()
    }
    window.addEventListener('keydown', this.handleEscapeKey)

    gameBus.emit(EVENTS.CHARACTER_STATE, 'idle')
    gameBus.emit(EVENTS.SOUND_STATE, !this.soundManager.muted)
    gameBus.emit(EVENTS.LOCATION, { scene: 'school', area: 'school', traveling: false })

    if (this.from === 'bedroom') {
      this.time.delayedCall(700, () => this.dialogue.say('voteArrive', { priority: 30 }))
    }

    if (import.meta.env.DEV) {
      window.__mascot = {
        scene: this,
        gym: () => this.enterGym(),
        exit: () => this.exitToBedroom(),
        snapshot: () => ({
          scene: 'school',
          x: this.player?.sprite?.x,
          y: this.player?.sprite?.y,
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
    if (this.leaving) return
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
    if (this.leaving) return
    if (this.blockIfVoicePlaying()) return
    const marker = this.nearestMarker()
    if (!marker) {
      gameBus.emit(EVENTS.TOAST, 'Chegue mais perto de uma porta ou mesa.')
      return
    }
    marker.action()
  }

  enterGym() {
    if (this.leaving) return
    this.leaving = true
    this.player?.setLocked(true)
    this.soundManager.play('door')
    this.cameras.main.fadeOut(340, 4, 10, 8)
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start(SCENES.SCHOOL_VOTE, { from: 'school' })
    })
  }

  exitToBedroom() {
    if (this.leaving) return
    this.leaving = true
    this.player?.setLocked(true)
    gameBus.emit(EVENTS.TRAVEL_STATE, {
      phase: 'leaving',
      from: 'school',
      target: 'bedroom'
    })
    this.cameras.main.fadeOut(320, 8, 6, 10)
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start(SCENES.BEDROOM, { from: 'school' })
    })
  }

  update() {
    if (!this.player || this.leaving) return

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
    } else if (nearest.id === 'gym') {
      this.setPrompt('E - Ir para o ginásio da urna')
    } else if (nearest.id === 'ballot') {
      this.setPrompt('E - Olhar as cédulas')
    } else {
      this.setPrompt('E - Voltar para o quarto')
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
    this.dialogue?.destroy()
    this.dialogue = null
    this.soundManager?.setClubMode(false)
    this.soundManager = null
    if (import.meta.env.DEV && window.__mascot?.scene === this) {
      delete window.__mascot
    }
  }
}
