import Phaser from 'phaser'
import { SCENES } from '../constants.js'
import { EVENTS } from '../events.js'
import { gameBus } from '../bus.js'
import { getSoundManager } from '../systems/SoundManager.js'
import WorkPlayer from '../systems/WorkPlayer.js'
import DialogueSystem from '../systems/DialogueSystem.js'
import { createCharacterAnimations } from '../animations.js'
import { ensureEffectTextures } from '../effects.js'
import { addStoryCoverImage, preloadStoryAssets } from '../story/utils.js'
import { getStory, setStoryStep } from '../storyState.js'
import { gameState } from '../state.js'
import { registerInteractionPress } from '../voice.js'

export default class SquareScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENES.SQUARE })
    this.ringTimer = null
  }

  init() {
    this.ringTimer = null
  }

  preload() {
    preloadStoryAssets(this)
  }

  create() {
    this.cameras.main.setBackgroundColor('#070a12')
    ensureEffectTextures(this)
    createCharacterAnimations(this)

    this.soundManager = getSoundManager()
    this.soundManager.setClubMode(false)
    this.soundManager.stopStory()

    addStoryCoverImage(this, 'story-square-night')
    this.add.rectangle(640, 650, 1280, 140, 0x04060a, 0.25).setDepth(-9)

    this.player = new WorkPlayer(this, {
      x: 420,
      y: 668,
      height: 350,
      bounds: { left: 140, right: 1140, top: 555, bottom: 684 },
      obstacles: [],
      onInteract: () => this.interactNearest()
    })
    this.player.sprite.setDepth(668)
    this.dialogue = new DialogueSystem(this)

    this.floorZone = this.add
      .zone(640, 578, 1280, 162)
      .setOrigin(0.5, 0)
      .setDepth(-1)
      .setInteractive()
    this.floorZone.on('pointerdown', (pointer) => this.walkTo(pointer.worldX, pointer.worldY))

    this.handleToggleSound = () => {
      const enabled = this.soundManager.toggle()
      gameBus.emit(EVENTS.SOUND_STATE, enabled)
    }
    gameBus.on(EVENTS.TOGGLE_SOUND, this.handleToggleSound)
    this.events.once('shutdown', this.shutdown, this)

    gameBus.emit(EVENTS.CHARACTER_STATE, 'idle')
    gameBus.emit(EVENTS.SOUND_STATE, !this.soundManager.muted)
    gameBus.emit(EVENTS.LOCATION, { scene: 'square', area: 'square', traveling: false })
    setStoryStep('square')
    this.cameras.main.fadeIn(500, 4, 6, 12)

    const story = getStory()
    this.time.delayedCall(900, () => {
      this.dialogue.say('rentDue', { force: true, interrupt: true, priority: 40 })
      gameBus.emit(
        EVENTS.TOAST,
        `Aluguel: $ ${story.rentDue}. Você tem $ ${gameState.balance}. Sem dinheiro pro aluguel!`
      )
    })

    this.time.delayedCall(4200, () => {
      gameBus.emit(EVENTS.PHONE_RING, { variant: 'intimidation' })
    })
    this.ringTimer = this.time.addEvent({
      delay: 8000,
      loop: true,
      callback: () => {
        if (!this.sys.isActive()) return
        if (getStory().branch !== 'rent') return
        gameBus.emit(EVENTS.PHONE_RING, { variant: 'intimidation' })
      }
    })

    if (import.meta.env.DEV) {
      window.__mascot = {
        scene: this,
        ring: () => gameBus.emit(EVENTS.PHONE_RING, { variant: 'intimidation' }),
        snapshot: () => ({ scene: 'square', branch: getStory().branch, rentDue: getStory().rentDue })
      }
    }
  }

  walkTo(x, y) {
    this.moveTarget = {
      x: Phaser.Math.Clamp(x, 150, 1140),
      y: Phaser.Math.Clamp(y, 562, 678)
    }
  }

  interactNearest() {
    registerInteractionPress()
    gameBus.emit(EVENTS.TOAST, 'Fique na praça... o Brunão vai ligar. É a única saída.')
  }

  update(time, delta) {
    if (!this.player) return
    const keyboardMoving =
      this.player.cursors.left.isDown ||
      this.player.cursors.right.isDown ||
      this.player.cursors.up.isDown ||
      this.player.cursors.down.isDown ||
      this.player.keys.left.isDown ||
      this.player.keys.right.isDown ||
      this.player.keys.up.isDown ||
      this.player.keys.down.isDown
    if (keyboardMoving) this.moveTarget = null
    if (this.moveTarget) {
      const dx = this.moveTarget.x - this.player.sprite.x
      const dy = this.moveTarget.y - this.player.sprite.y
      const distance = Math.hypot(dx, dy)
      if (distance < 7) {
        this.player.setTouchVector({ x: 0, y: 0 })
        this.moveTarget = null
      } else {
        this.player.setTouchVector({ x: dx / distance, y: dy / distance })
      }
    } else {
      this.player.setTouchVector({ x: 0, y: 0 })
    }
    this.player.update(delta)
  }

  shutdown() {
    gameBus.off(EVENTS.TOGGLE_SOUND, this.handleToggleSound)
    this.ringTimer?.remove()
    this.ringTimer = null
    this.player?.destroy()
    this.dialogue?.destroy()
    this.player = null
    this.dialogue = null
    this.soundManager = null
    if (import.meta.env.DEV && window.__mascot?.scene === this) delete window.__mascot
  }
}
