import Phaser from 'phaser'
import { GAME_HEIGHT, GAME_WIDTH, SCENES } from '../constants.js'
import { EVENTS } from '../events.js'
import { gameBus } from '../bus.js'
import { getSoundManager } from '../systems/SoundManager.js'
import DialogueSystem from '../systems/DialogueSystem.js'
import { createCharacterAnimations } from '../animations.js'
import { addSoftShadow, ensureEffectTextures } from '../effects.js'
import {
  addStoryCoverImage,
  addStoryCutout,
  preloadStoryAssets,
  STORY_MUSIC
} from '../story/utils.js'
import { setStoryStep } from '../storyState.js'
import { registerInteractionPress } from '../voice.js'

const PLAYER = { x: 640, y: 716 }
const STAKE_TARGET = { x: 640, y: 470 }
const TOTAL_STAKES = 5
const STAKE_COOLDOWN = 1600

export default class OcaRitualScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENES.OCA_RITUAL })
    this.phase = 'blindfold'
    this.stakes = 0
    this.finishing = false
    this.stakeBusy = false
  }

  init() {
    this.phase = 'blindfold'
    this.stakes = 0
    this.finishing = false
    this.stakeBusy = false
    this.currentPrompt = ''
  }

  preload() {
    preloadStoryAssets(this)
  }

  create() {
    this.cameras.main.setBackgroundColor('#030203')
    ensureEffectTextures(this)
    createCharacterAnimations(this)

    this.soundManager = getSoundManager()
    this.soundManager.setClubMode(false)
    this.soundManager.stopStory()
    this.soundManager.stopVoice()
    this.soundManager.stopMusic()

    addStoryCoverImage(this, 'story-oca-interior')
    this.add.rectangle(640, 360, 1280, 720, 0x120203, 0.32).setDepth(-9)

    addSoftShadow(this, PLAYER.x, PLAYER.y + 2, 150, 26, 0.35, 700)

    this.player = this.add
      .sprite(PLAYER.x, PLAYER.y, 'char-idle')
      .setOrigin(0.5, 1)
      .setDisplaySize(300, 400)
      .setDepth(705)
    this.player.setTint(0xcfc7c7)

    this.brunaoFinal = this.add
      .image(640, 360, 'story-brunao-final')
      .setDisplaySize(GAME_WIDTH, GAME_HEIGHT)
      .setDepth(1900)
      .setAlpha(0)

    this.tribeLeft = addStoryCutout(this, 'story-tribe-1', {
      x: 130,
      y: 700,
      height: 470,
      depth: 640
    }).setAlpha(0)
    this.tribeRight = addStoryCutout(this, 'story-tribe-2', {
      x: 1120,
      y: 700,
      height: 470,
      depth: 640
    }).setAlpha(0)

    this.pentagram = this.add
      .image(640, 560, 'story-pentagram')
      .setDisplaySize(660, 660)
      .setDepth(710)
      .setAlpha(0)
    this.tweens.add({
      targets: this.pentagram,
      angle: { from: -1.5, to: 1.5 },
      duration: 4200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    })

    this.fearGlow = this.add
      .rectangle(640, 360, GAME_WIDTH, GAME_HEIGHT, 0x7a0010, 0.1)
      .setDepth(800)
      .setBlendMode(Phaser.BlendModes.ADD)

    this.blackout = this.add
      .rectangle(640, 360, GAME_WIDTH, GAME_HEIGHT, 0x000000, 1)
      .setDepth(2100)

    this.promptBackground = this.add
      .rectangle(640, 470, 460, 40, 0x120405, 0.88)
      .setStrokeStyle(1, 0xff8a8a, 0.5)
      .setDepth(1500)
      .setVisible(false)
    this.promptText = this.add
      .text(640, 470, '', {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#ffdede',
        letterSpacing: 1
      })
      .setOrigin(0.5)
      .setDepth(1501)
      .setVisible(false)
    this.counterText = this.add
      .text(1252, 700, '', {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#ffb0b0',
        stroke: '#1a0000',
        strokeThickness: 5,
        letterSpacing: 1
      })
      .setOrigin(1, 1)
      .setDepth(1502)
      .setVisible(false)

    this.dialogue = new DialogueSystem(this)

    this.handleStakeInput = () => this.plungeStake()
    this.input.keyboard.on('keydown-E', this.handleStakeInput)
    this.input.on('pointerdown', this.handleStakeInput)

    this.handleToggleSound = () => {
      const enabled = this.soundManager.toggle()
      gameBus.emit(EVENTS.SOUND_STATE, enabled)
    }
    gameBus.on(EVENTS.TOGGLE_SOUND, this.handleToggleSound)
    this.events.once('shutdown', this.shutdown, this)

    gameBus.emit(EVENTS.CHARACTER_STATE, 'idle')
    gameBus.emit(EVENTS.SOUND_STATE, !this.soundManager.muted)
    gameBus.emit(EVENTS.LOCATION, { scene: 'oca-ritual', area: 'oca-ritual', traveling: false })
    setStoryStep('ritual')
    this.cameras.main.fadeIn(900, 0, 0, 0)

    this.tweens.add({ targets: this.blackout, alpha: 0, duration: 1500, delay: 700 })
    this.time.delayedCall(1200, () => {
      this.dialogue.say('blindfold', { force: true, interrupt: true, priority: 50 })
    })
    this.time.delayedCall(4600, () => this.revealRitual())

    if (import.meta.env.DEV) {
      window.__mascot = {
        scene: this,
        stake: () => this.plungeStake(),
        finish: () => this.finalSequence(),
        snapshot: () => ({ scene: 'oca-ritual', phase: this.phase, stakes: this.stakes })
      }
    }
  }

  revealRitual() {
    if (this.finishing) return
    this.phase = 'revealing'
    this.tweens.add({ targets: this.tribeLeft, alpha: 1, duration: 2200 })
    this.tweens.add({ targets: this.tribeRight, alpha: 1, duration: 2200 })
    this.tweens.add({ targets: this.pentagram, alpha: 0.95, duration: 2600 })
    this.tweens.add({
      targets: this.fearGlow,
      alpha: { from: 0.05, to: 0.22 },
      duration: 1600,
      yoyo: true,
      repeat: -1
    })
    this.soundManager.playMusic(STORY_MUSIC.ritual, { loop: true, volume: 0.38 })
    this.dialogue.say('ritual', { force: true, interrupt: true, priority: 50 })
    this.cameras.main.shake(900, 0.004)
    this.counterText.setVisible(true)
    this.updateCounter()
    this.time.delayedCall(3200, () => {
      if (this.phase !== 'revealing') return
      this.phase = 'stakes'
      this.setPrompt('E — Suportar a estaca')
    })
  }

  updateCounter() {
    this.counterText.setText(`ESTACAS ${this.stakes}/${TOTAL_STAKES}`)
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
    this.promptBackground.setDisplaySize(Math.max(360, this.promptText.width + 48), 40).setVisible(true)
    this.promptText.setVisible(true)
  }

  plungeStake() {
    if (this.phase !== 'stakes' || this.finishing || this.stakeBusy) return
    this.stakeBusy = true
    this.stakes += 1
    registerInteractionPress()
    this.updateCounter()

    const stake = this.add
      .image(1080, 520, 'story-stake')
      .setDisplaySize(230, 230)
      .setAngle(-35)
      .setDepth(1300)
    this.tweens.add({
      targets: stake,
      x: STAKE_TARGET.x + Phaser.Math.Between(-14, 14),
      y: STAKE_TARGET.y + Phaser.Math.Between(-10, 10),
      angle: 12,
      displayWidth: 130,
      displayHeight: 130,
      duration: 420,
      ease: 'Quad.easeIn',
      onComplete: () => {
        const blood = this.add
          .image(STAKE_TARGET.x, STAKE_TARGET.y, 'story-blood')
          .setDisplaySize(300, 300)
          .setAlpha(0.95)
          .setDepth(1310)
        this.tweens.add({
          targets: blood,
          alpha: 0.78,
          scaleX: 1.08,
          scaleY: 1.08,
          duration: 700
        })
        this.tweens.add({ targets: stake, alpha: 0.6, duration: 600 })
      }
    })

    const flash = this.add
      .rectangle(640, 360, GAME_WIDTH, GAME_HEIGHT, 0x9a0010, 0.3)
      .setDepth(1600)
    this.tweens.add({ targets: flash, alpha: 0, duration: 620, onComplete: () => flash.destroy() })

    this.cameras.main.shake(340, 0.014)
    this.player.setTint(0xff9d9d)
    this.time.delayedCall(420, () => this.player?.clearTint())
    this.soundManager.playVoice('moans', {
      restart: true,
      startAt: Phaser.Math.Between(0, 20),
      maxDuration: 3,
      volume: 0.95
    })
    this.dialogue.say('stakeHit', { force: true, interrupt: true, priority: 55 })

    this.time.delayedCall(STAKE_COOLDOWN, () => {
      this.stakeBusy = false
    })

    if (this.stakes >= TOTAL_STAKES) {
      this.phase = 'final'
      this.setPrompt('')
      this.counterText.setVisible(false)
      this.time.delayedCall(1800, () => this.finalSequence())
    }
  }

  finalSequence() {
    if (this.finishing) return
    this.finishing = true
    this.phase = 'final'
    this.soundManager.stopVoice()
    this.setPrompt('')
    this.counterText.setVisible(false)

    this.tweens.add({ targets: this.blackout, alpha: 0.35, duration: 900 })
    this.tweens.add({ targets: this.brunaoFinal, alpha: 1, duration: 1400 })
    this.cameras.main.shake(1100, 0.016)
    this.soundManager.playVoice('finalBlow', { maxDuration: 6, volume: 1 })
    this.dialogue.say('finalBlow', { force: true, interrupt: true, priority: 60 })

    this.time.delayedCall(3800, () => {
      this.soundManager.stopMusic()
      this.tweens.add({ targets: this.blackout, alpha: 1, duration: 2200 })
    })
    this.time.delayedCall(6400, () => {
      this.dialogue.say('deathLine', { force: true, interrupt: true, priority: 60 })
      gameBus.emit(EVENTS.STORY_DEATH, { branch: 'sicnorp' })
    })
  }

  update() {
    // cena cinematografica: sem movimento livre
  }

  shutdown() {
    gameBus.off(EVENTS.TOGGLE_SOUND, this.handleToggleSound)
    this.input.keyboard?.off('keydown-E', this.handleStakeInput)
    this.input.off('pointerdown', this.handleStakeInput)
    this.soundManager?.stopMusic()
    this.player?.destroy()
    this.dialogue?.destroy()
    this.player = null
    this.dialogue = null
    this.soundManager = null
    if (import.meta.env.DEV && window.__mascot?.scene === this) delete window.__mascot
  }
}
