import Phaser from 'phaser'
import { SCENES } from '../constants.js'
import { EVENTS } from '../events.js'
import { gameBus } from '../bus.js'
import { getSoundManager } from '../systems/SoundManager.js'
import { ensureEffectTextures } from '../effects.js'
import { addSoftShadow } from '../effects.js'
import { preloadStoryAssets, STORY_MUSIC } from '../story/utils.js'
import { setStoryStep } from '../storyState.js'

export default class StoryBusScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENES.STORY_BUS })
    this.leaving = false
  }

  init(data = {}) {
    this.variant = data.variant === 'sicnorp' ? 'sicnorp' : 'house'
    this.leaving = false
  }

  preload() {
    preloadStoryAssets(this)
  }

  create() {
    const isSicnorp = this.variant === 'sicnorp'
    const rideMs = isSicnorp ? 8200 : 5400
    ensureEffectTextures(this)
    this.cameras.main.setBackgroundColor(isSicnorp ? '#0a0406' : '#171b2a')

    const background = this.add
      .image(640, 360, isSicnorp ? 'story-bus666-interior' : 'ceasa-bus-interior')
      .setDisplaySize(1280, 720)
      .setDepth(-10)
    this.add.rectangle(640, 360, 1280, 720, isSicnorp ? 0x2a0207 : 0x101322, isSicnorp ? 0.2 : 0.12).setDepth(-9)

    this.soundManager = getSoundManager()
    this.soundManager.setClubMode(false)
    this.soundManager.stopStory()
    this.soundManager.playMusic(STORY_MUSIC.bus, { loop: true, volume: isSicnorp ? 0.55 : 0.32 })

    this.charShadow = addSoftShadow(this, 270, 704, 130, 24, 0.25, 703)
    this.mbranco = this.add
      .sprite(270, 704, 'char-idle')
      .setOrigin(0.5, 1)
      .setDisplaySize(270, 360)
      .setDepth(704)
    this.tweens.add({
      targets: this.mbranco,
      y: 700,
      angle: isSicnorp ? 3 : 1.2,
      duration: isSicnorp ? 520 : 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    })
    this.tweens.add({
      targets: background,
      scaleX: 1.04,
      scaleY: 1.04,
      duration: isSicnorp ? 1800 : 2800,
      ease: 'Sine.easeInOut'
    })

    this.add.rectangle(640, 148, 1080, 96, 0x08070c, 0.55).setDepth(20)
    this.add
      .text(640, 126, isSicnorp ? 'LINHA 666  •  ???' : 'LINHA 101  •  CASA DO BRUNÃO', {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: isSicnorp ? '#ffb0b0' : '#eaf7ff',
        letterSpacing: 3
      })
      .setOrigin(0.5)
      .setDepth(21)
    this.add
      .text(640, 162, isSicnorp ? 'Algo está errado nesta viagem' : 'A caminho da casa do Brunão', {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '15px',
        color: isSicnorp ? '#c08a8a' : '#a9d4e8'
      })
      .setOrigin(0.5)
      .setDepth(21)

    this.progressBg = this.add.rectangle(640, 660, 620, 8, 0x2d2226, 0.9).setDepth(22)
    this.progress = this.add
      .rectangle(330, 660, 0, 8, isSicnorp ? 0xff3a3a : 0x7ff0ff, 1)
      .setOrigin(0, 0.5)
      .setDepth(23)
    this.tweens.add({
      targets: this.progress,
      width: 620,
      duration: rideMs,
      ease: 'Sine.easeInOut'
    })

    if (isSicnorp) {
      this.add
        .rectangle(640, 360, 1280, 720, 0x1a0000, 0.1)
        .setDepth(30)
        .setBlendMode(Phaser.BlendModes.ADD)
      this.time.addEvent({
        delay: 1800,
        loop: true,
        callback: () => {
          if (!this.sys.isActive() || this.leaving) return
          this.cameras.main.shake(180, 0.006)
        }
      })
      this.time.delayedCall(900, () => {
        gameBus.emit(EVENTS.DIALOGUE, { speaker: 'Mbranco', text: 'Que ônibus é esse, boi... 666?! Meu Deus do céu.', duration: 3800 })
      })
    }

    gameBus.emit(EVENTS.CHARACTER_STATE, 'idle')
    gameBus.emit(EVENTS.LOCATION, { scene: 'story-bus', area: 'story-bus', traveling: true })
    gameBus.emit(EVENTS.READY)
    setStoryStep('bus')

    if (import.meta.env.DEV) {
      window.__mascot = {
        scene: this,
        arrive: () => this.arrive(),
        snapshot: () => ({ scene: 'story-bus', variant: this.variant, leaving: this.leaving })
      }
    }

    this.time.delayedCall(rideMs, () => this.arrive())
    this.events.once('shutdown', this.shutdown, this)
  }

  arrive() {
    if (this.leaving || !this.sys.isActive()) return
    this.leaving = true
    this.soundManager?.stopMusic()
    this.soundManager?.stopVoice()
    this.soundManager?.play('door')
    this.cameras.main.fadeOut(900, 4, 4, 8)
    this.cameras.main.once('camerafadeoutcomplete', () => {
      if (this.variant === 'sicnorp') {
        this.scene.start(SCENES.OCA_EXTERIOR, { from: 'bus' })
      } else {
        this.scene.start(SCENES.HOUSE_EXTERIOR, { from: 'bus' })
      }
    })
  }

  shutdown() {
    this.soundManager?.stopMusic()
    this.mbranco?.destroy()
    this.charShadow?.destroy()
    this.mbranco = null
    this.charShadow = null
    this.soundManager = null
    if (import.meta.env.DEV && window.__mascot?.scene === this) delete window.__mascot
  }
}
