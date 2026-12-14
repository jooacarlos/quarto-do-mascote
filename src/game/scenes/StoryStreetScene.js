import Phaser from 'phaser'
import { SCENES } from '../constants.js'
import { EVENTS } from '../events.js'
import { gameBus } from '../bus.js'
import { getSoundManager } from '../systems/SoundManager.js'
import WorkPlayer from '../systems/WorkPlayer.js'
import DialogueSystem from '../systems/DialogueSystem.js'
import { createCharacterAnimations } from '../animations.js'
import { ensureEffectTextures } from '../effects.js'
import { addZoneMarker, addWorkBackground, prepareWorkScene } from '../work/workUtils.js'
import { addStoryCoverImage, preloadStoryAssets } from '../story/utils.js'
import { setStoryStep } from '../storyState.js'
import { registerInteractionPress } from '../voice.js'

const BUS_STOP = { x: 1045, y: 646 }
const BUS_DOOR = { x: 650, y: 652 }

export default class StoryStreetScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENES.STORY_STREET })
    this.waiting = false
    this.boardEnabled = false
    this.busy = false
    this.moveTarget = null
    this.pending = null
  }

  init(data = {}) {
    this.variant = data.variant === 'night' ? 'night' : 'day'
    this.waiting = false
    this.boardEnabled = false
    this.busy = false
    this.moveTarget = null
    this.pending = null
    this.prompt = ''
  }

  preload() {
    preloadStoryAssets(this)
  }

  create() {
    prepareWorkScene(this)
    const isNight = this.variant === 'night'
    if (isNight) {
      addStoryCoverImage(this, 'story-street-night', { zoom: 1.02 })
    } else {
      addWorkBackground(this, 'ceasa-street')
    }
    this.add.rectangle(640, 360, 1280, 720, isNight ? 0x05070a : 0x1a1310, isNight ? 0.28 : 0.1).setDepth(-9)

    this.soundManager = getSoundManager()
    this.soundManager.setClubMode(false)
    this.soundManager.stopStory()

    this.player = new WorkPlayer(this, {
      x: 265,
      y: 666,
      height: 360,
      bounds: { left: 120, right: 1170, top: 565, bottom: 684 },
      obstacles: [],
      onInteract: () => this.interactNearest()
    })
    this.player.sprite.setDepth(666)
    this.dialogue = new DialogueSystem(this)

    const color = isNight ? 0xb25cff : 0xffd27a
    addZoneMarker(this, BUS_STOP.x, BUS_STOP.y, 150, 46, color, isNight ? 'PONTO 666' : 'PONTO 101')
    this.busDoorMarker = addZoneMarker(this, BUS_DOOR.x, BUS_DOOR.y, 150, 46, 0x8fffe0, 'EMBARQUE')
    this.busDoorMarker.glow.setVisible(false)
    this.busDoorMarker.text.setVisible(false)

    this.busStopZone = this.add
      .zone(BUS_STOP.x, BUS_STOP.y, 220, 110)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
    this.busStopZone.on('pointerdown', () => {
      if (!this.isNear(BUS_STOP)) {
        this.walkTo(BUS_STOP.x, Math.min(BUS_STOP.y + 24, 676), 'stop')
        return
      }
      this.reachBusStop()
    })
    this.busDoorZone = this.add
      .zone(BUS_DOOR.x, BUS_DOOR.y, 190, 120)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
    this.busDoorZone.on('pointerdown', () => {
      if (!this.boardEnabled) return
      if (!this.isNear(BUS_DOOR)) {
        this.walkTo(BUS_DOOR.x, Math.min(BUS_DOOR.y + 24, 676), 'board')
        return
      }
      this.boardBus()
    })

    this.floorZone = this.add
      .zone(640, 578, 1280, 162)
      .setOrigin(0.5, 0)
      .setDepth(-1)
      .setInteractive()
    this.floorZone.on('pointerdown', (pointer) => {
      this.walkTo(pointer.worldX, pointer.worldY)
    })

    if (isNight) {
      const fearGlow = this.add
        .rectangle(640, 360, 1280, 720, 0x1a0000, 0.12)
        .setDepth(1200)
        .setBlendMode(Phaser.BlendModes.ADD)
      this.tweens.add({
        targets: fearGlow,
        alpha: { from: 0.05, to: 0.2 },
        duration: 2200,
        yoyo: true,
        repeat: -1
      })
    }

    this.handleWorkInteract = () => this.interactNearest()
    this.handleMove = (vector) => this.player?.setTouchVector(vector)
    this.handleToggleSound = () => {
      const enabled = this.soundManager.toggle()
      gameBus.emit(EVENTS.SOUND_STATE, enabled)
    }
    gameBus.on(EVENTS.REQUEST_WORK_INTERACT, this.handleWorkInteract)
    gameBus.on(EVENTS.WORK_MOVE, this.handleMove)
    gameBus.on(EVENTS.TOGGLE_SOUND, this.handleToggleSound)
    this.events.once('shutdown', this.shutdown, this)

    gameBus.emit(EVENTS.CHARACTER_STATE, 'idle')
    gameBus.emit(EVENTS.SOUND_STATE, !this.soundManager.muted)
    gameBus.emit(EVENTS.LOCATION, { scene: 'story-street', area: 'story-street', traveling: false })
    this.cameras.main.fadeIn(420, 6, 8, 12)
    this.time.delayedCall(700, () => {
      this.dialogue.say(isNight ? 'busRideSicnorp' : 'busRide', { priority: 22, interrupt: true })
    })

    if (import.meta.env.DEV) {
      window.__mascot = {
        scene: this,
        reach: () => this.reachBusStop(),
        board: () => this.boardBus(),
        snapshot: () => ({
          scene: 'story-street',
          variant: this.variant,
          waiting: this.waiting,
          boardEnabled: this.boardEnabled
        })
      }
    }
  }

  walkTo(x, y, pending = null) {
    if (this.busy) return
    this.moveTarget = {
      x: Phaser.Math.Clamp(x, 140, 1160),
      y: Phaser.Math.Clamp(y, 552, 678)
    }
    this.pending = pending
  }

  isNear(point, radius = 125) {
    return this.player?.distanceTo(point.x, point.y) <= radius
  }

  tooFar() {
    this.soundManager.play('error')
    gameBus.emit(EVENTS.TOAST, 'Chegue mais perto para interagir.')
  }

  reachBusStop() {
    if (this.waiting || this.busy) return
    this.waiting = true
    this.player.setLocked(true)
    this.soundManager.play('door')
    gameBus.emit(EVENTS.TOAST, this.variant === 'night' ? 'Um ônibus 666 se aproxima...' : 'Ônibus 101 chegando...')
    this.time.delayedCall(3400, () => {
      if (!this.sys.isActive()) return
      this.waiting = false
      this.boardEnabled = true
      this.player.setLocked(false)
      this.busDoorMarker.glow.setVisible(true)
      this.busDoorMarker.text.setVisible(true)
      gameBus.emit(EVENTS.TOAST, 'Portas abertas. Embarque.')
      this.soundManager.play('ui')
    })
  }

  boardBus() {
    if (this.busy || !this.boardEnabled) return
    this.busy = true
    this.player.setLocked(true)
    this.soundManager.play('door')
    this.soundManager.stopVoice()
    setStoryStep('bus')
    gameBus.emit(EVENTS.TRAVEL_STATE, { phase: 'traveling', from: 'story-street', target: 'story-bus' })
    this.time.delayedCall(700, () => {
      this.cameras.main.fadeOut(700, 6, 6, 10)
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start(SCENES.STORY_BUS, {
          variant: this.variant === 'night' ? 'sicnorp' : 'house'
        })
      })
    })
  }

  interactNearest() {
    if (this.busy) return
    registerInteractionPress()
    if (this.boardEnabled && this.isNear(BUS_DOOR)) return this.boardBus()
    if (!this.waiting && this.isNear(BUS_STOP)) return this.reachBusStop()
    this.tooFar()
  }

  update(time, delta) {
    if (!this.player) return

    if (!this.busy && !this.waiting) {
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
        this.pending = null
      }
      if (this.moveTarget) {
        const dx = this.moveTarget.x - this.player.sprite.x
        const dy = this.moveTarget.y - this.player.sprite.y
        const distance = Math.hypot(dx, dy)
        if (distance < 8) {
          this.player.setTouchVector({ x: 0, y: 0 })
          this.moveTarget = null
          const pending = this.pending
          this.pending = null
          if (pending === 'stop' && this.isNear(BUS_STOP)) this.reachBusStop()
          else if (pending === 'board' && this.isNear(BUS_DOOR)) this.boardBus()
        } else {
          this.player.setTouchVector({ x: dx / distance, y: dy / distance })
        }
      } else {
        this.player.setTouchVector({ x: 0, y: 0 })
      }
    }
    this.player.update(delta)

    const next = this.boardEnabled
      ? this.isNear(BUS_DOOR)
        ? 'E — Embarcar no ônibus'
        : 'Caminhe até a porta do ônibus'
      : !this.waiting && this.isNear(BUS_STOP)
        ? 'E — Esperar o ônibus'
        : ''
    if (next !== this.prompt) {
      this.prompt = next
      gameBus.emit(EVENTS.WORK_PROMPT, { text: next })
    }
  }

  shutdown() {
    gameBus.off(EVENTS.REQUEST_WORK_INTERACT, this.handleWorkInteract)
    gameBus.off(EVENTS.WORK_MOVE, this.handleMove)
    gameBus.off(EVENTS.TOGGLE_SOUND, this.handleToggleSound)
    this.player?.destroy()
    this.dialogue?.destroy()
    this.player = null
    this.dialogue = null
    this.soundManager = null
    if (import.meta.env.DEV && window.__mascot?.scene === this) delete window.__mascot
  }
}
