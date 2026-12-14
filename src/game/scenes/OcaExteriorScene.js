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
import { registerInteractionPress } from '../voice.js'

const ENTRANCE = { x: 640, y: 640 }

export default class OcaExteriorScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENES.OCA_EXTERIOR })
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
    this.cameras.main.setBackgroundColor('#050708')
    ensureEffectTextures(this)
    createCharacterAnimations(this)

    this.soundManager = getSoundManager()
    this.soundManager.setClubMode(false)
    this.soundManager.stopStory()
    this.soundManager.stopMusic()
    this.soundManager.stopVoice()

    addStoryCoverImage(this, 'story-oca-exterior')
    this.add.rectangle(640, 640, 1280, 160, 0x020304, 0.4).setDepth(-9)

    this.player = new WorkPlayer(this, {
      x: 640,
      y: 690,
      height: 340,
      bounds: { left: 220, right: 1080, top: 585, bottom: 690 },
      obstacles: [],
      onInteract: () => this.interactNearest()
    })
    this.player.sprite.setDepth(690)
    this.dialogue = new DialogueSystem(this)

    const glow = this.add
      .ellipse(ENTRANCE.x, ENTRANCE.y + 20, 250, 66, 0xff7a55, 0.1)
      .setStrokeStyle(2, 0xff7a55, 0.45)
      .setDepth(ENTRANCE.y - 3)
    this.tweens.add({
      targets: glow,
      alpha: { from: 0.3, to: 0.85 },
      duration: 1400,
      yoyo: true,
      repeat: -1
    })

    this.entranceZone = this.add
      .zone(ENTRANCE.x, ENTRANCE.y, 280, 170)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
    this.entranceZone.on('pointerdown', () => {
      if (!this.isNearEntrance()) {
        this.pendingEnter = true
        this.walkTo(ENTRANCE.x, 682)
        return
      }
      this.enterOca()
    })
    this.floorZone = this.add
      .zone(640, 600, 1280, 130)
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
    gameBus.emit(EVENTS.LOCATION, { scene: 'oca-exterior', area: 'oca-exterior', traveling: false })
    setStoryStep('oca-exterior')
    this.cameras.main.fadeIn(600, 2, 2, 3)
    this.time.delayedCall(800, () => {
      this.dialogue.say('ocaArrive', { force: true, interrupt: true, priority: 30 })
    })

    if (import.meta.env.DEV) {
      window.__mascot = {
        scene: this,
        enter: () => this.enterOca(),
        snapshot: () => ({ scene: 'oca-exterior', leaving: this.leaving })
      }
    }
  }

  walkTo(x, y) {
    if (this.leaving) return
    this.moveTarget = {
      x: Phaser.Math.Clamp(x, 230, 1070),
      y: Phaser.Math.Clamp(y, 592, 686)
    }
  }

  isNearEntrance() {
    return this.player?.distanceTo(ENTRANCE.x, ENTRANCE.y) <= 150
  }

  interactNearest() {
    if (this.leaving) return
    registerInteractionPress()
    if (this.isNearEntrance()) return this.enterOca()
    gameBus.emit(EVENTS.TOAST, 'Caminhe até a entrada da oca.')
  }

  enterOca() {
    if (this.leaving) return
    this.leaving = true
    this.player?.setLocked(true)
    this.soundManager.play('door')
    this.cameras.main.fadeOut(700, 0, 0, 0)
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start(SCENES.OCA_RITUAL, { from: 'oca-exterior' })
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
    if (this.pendingEnter && this.isNearEntrance()) {
      this.pendingEnter = false
      this.enterOca()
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
