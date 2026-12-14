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
import { setStoryStep } from '../storyState.js'
import { registerInteractionPress, speak } from '../voice.js'

const DOOR = { x: 640, y: 612 }

export default class HouseExteriorScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENES.HOUSE_EXTERIOR })
    this.leaving = false
    this.pendingEnter = false
    this.moveTarget = null
  }

  init() {
    this.leaving = false
    this.pendingEnter = false
    this.moveTarget = null
  }

  preload() {
    preloadStoryAssets(this)
  }

  create() {
    this.cameras.main.setBackgroundColor('#0b0c14')
    ensureEffectTextures(this)
    createCharacterAnimations(this)

    this.soundManager = getSoundManager()
    this.soundManager.setClubMode(false)
    this.soundManager.stopStory()

    addStoryCoverImage(this, 'story-house-exterior')
    this.add.rectangle(640, 640, 1280, 160, 0x04060a, 0.35).setDepth(-9)

    this.player = new WorkPlayer(this, {
      x: 300,
      y: 668,
      height: 350,
      bounds: { left: 140, right: 1160, top: 545, bottom: 684 },
      obstacles: [],
      onInteract: () => this.interactNearest()
    })
    this.player.sprite.setDepth(668)
    this.dialogue = new DialogueSystem(this)

    this.doorGlow = this.add
      .ellipse(DOOR.x, DOOR.y - 22, 220, 62, 0xffc98a, 0.16)
      .setStrokeStyle(2, 0xffc98a, 0.55)
      .setDepth(DOOR.y - 3)
    this.tweens.add({
      targets: this.doorGlow,
      alpha: { from: 0.35, to: 0.85 },
      scaleX: { from: 0.96, to: 1.05 },
      duration: 1300,
      yoyo: true,
      repeat: -1
    })
    this.add
      .text(DOOR.x, 520, 'ENTRAR', {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#fff3df',
        stroke: '#241408',
        strokeThickness: 4,
        letterSpacing: 2
      })
      .setOrigin(0.5)
      .setDepth(1400)

    this.doorZone = this.add
      .zone(DOOR.x, DOOR.y, 240, 170)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
    this.doorZone.on('pointerdown', () => {
      if (!this.isNearDoor()) {
        this.pendingEnter = true
        this.walkTo(DOOR.x, Math.min(DOOR.y + 40, 676))
        return
      }
      this.enterHouse()
    })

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
    gameBus.emit(EVENTS.LOCATION, { scene: 'house-exterior', area: 'house-exterior', traveling: false })
    setStoryStep('house-exterior')
    this.cameras.main.fadeIn(460, 8, 8, 12)

    speak('arriveHouse', { volume: 0.9 })
    this.time.delayedCall(600, () => this.dialogue.say('arriveHouse', { force: true, interrupt: true, priority: 30 }))

    if (import.meta.env.DEV) {
      window.__mascot = {
        scene: this,
        enter: () => this.enterHouse(),
        snapshot: () => ({ scene: 'house-exterior', leaving: this.leaving })
      }
    }
  }

  walkTo(x, y) {
    if (this.leaving) return
    this.moveTarget = {
      x: Phaser.Math.Clamp(x, 150, 1150),
      y: Phaser.Math.Clamp(y, 552, 678)
    }
  }

  isNearDoor() {
    return this.player?.distanceTo(DOOR.x, DOOR.y + 40) <= 160
  }

  interactNearest() {
    if (this.leaving) return
    registerInteractionPress()
    if (this.isNearDoor()) return this.enterHouse()
    gameBus.emit(EVENTS.TOAST, 'Caminhe até a porta da casa do Brunão.')
  }

  enterHouse() {
    if (this.leaving) return
    this.leaving = true
    this.player?.setLocked(true)
    this.soundManager.play('door')
    this.cameras.main.fadeOut(380, 8, 6, 10)
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start(SCENES.HOUSE_INTERIOR, { from: 'exterior' })
    })
  }

  update(time, delta) {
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
      this.pendingEnter = false
    }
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
    if (this.pendingEnter && this.isNearDoor()) {
      this.pendingEnter = false
      this.enterHouse()
    }
  }

  shutdown() {
    gameBus.off(EVENTS.TOGGLE_SOUND, this.handleToggleSound)
    this.player?.destroy()
    this.dialogue?.destroy()
    this.player = null
    this.dialogue = null
    this.soundManager = null
    if (import.meta.env.DEV && window.__mascot?.scene === this) delete window.__mascot
  }
}
