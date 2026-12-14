import Phaser from 'phaser'
import { GAME_HEIGHT, SCENES } from '../constants.js'
import { EVENTS } from '../events.js'
import { gameBus } from '../bus.js'
import { getSoundManager } from '../systems/SoundManager.js'
import WorkPlayer from '../systems/WorkPlayer.js'
import DialogueSystem from '../systems/DialogueSystem.js'
import { createCharacterAnimations } from '../animations.js'
import { ensureEffectTextures } from '../effects.js'
import {
  addStoryCoverImage,
  addStoryCutout,
  preloadStoryAssets,
  STORY_MUSIC
} from '../story/utils.js'
import { completeHouseVisit, getStory, setStoryStep } from '../storyState.js'
import { addMoney, gameState } from '../state.js'
import { registerInteractionPress, speak } from '../voice.js'

const GIN = { x: 470, y: 646 }
const HOOKAH = { x: 1040, y: 656 }
const BRUNAO = { x: 930, y: 664 }
const DOOR = { x: 770, y: 610 }
const ROOM_DURATION = 18000

export default class HouseInteriorScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENES.HOUSE_INTERIOR })
    this.resetState()
  }

  resetState() {
    this.ginDone = false
    this.hookahDone = false
    this.talked = false
    this.busy = false
    this.step = 'free'
    this.leaving = false
    this.romanceStarted = false
    this.currentPrompt = ''
    this.moveTarget = null
    this.doorPanel = null
    this.roomFade = null
  }

  init() {
    this.resetState()
  }

  preload() {
    preloadStoryAssets(this)
  }

  create() {
    this.cameras.main.setBackgroundColor('#120d0a')
    ensureEffectTextures(this)
    createCharacterAnimations(this)

    this.soundManager = getSoundManager()
    this.soundManager.setClubMode(false)
    this.soundManager.stopStory()
    this.soundManager.stopVoice()

    addStoryCoverImage(this, 'story-house-livingroom')
    this.add.rectangle(640, 650, 1280, 140, 0x050302, 0.25).setDepth(-9)

    this.dialogue = new DialogueSystem(this)

    this.brunao = addStoryCutout(this, 'story-brunao', {
      x: BRUNAO.x,
      y: 690,
      height: 540,
      depth: 660
    })
    this.tweens.add({
      targets: this.brunao,
      y: 686,
      duration: 1700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    })

    this.player = new WorkPlayer(this, {
      x: 350,
      y: 672,
      height: 340,
      bounds: { left: 140, right: 1050, top: 560, bottom: 684 },
      obstacles: [],
      onInteract: () => this.interactNearest()
    })
    this.player.sprite.setDepth(668)

    this.promptBackground = this.add
      .rectangle(640, 514, 460, 38, 0x120c08, 0.85)
      .setStrokeStyle(1, 0xffd99f, 0.4)
      .setDepth(1500)
      .setVisible(false)
    this.promptText = this.add
      .text(640, 514, '', {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#fff3df',
        letterSpacing: 1
      })
      .setOrigin(0.5)
      .setDepth(1501)
      .setVisible(false)

    this.markers = []
    this.createMarker('gin', GIN, 0xffcf8a, 'GIN', () => this.drinkGin())
    this.createMarker('hookah', HOOKAH, 0xe0b0ff, 'NAGUILÉ', () => this.smokeHookah())
    this.createMarker('brunao', BRUNAO, 0xffe9b8, 'BRUNÃO', () => this.talkToBrunao())

    this.doorGlow = this.add
      .ellipse(DOOR.x, DOOR.y + 24, 190, 54, 0xff9d9d, 0.08)
      .setStrokeStyle(2, 0xff9d9d, 0.2)
      .setDepth(DOOR.y - 3)
      .setVisible(false)
    this.doorLabel = this.add
      .text(DOOR.x, DOOR.y - 176, 'QUARTO', {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#ffd9d9',
        stroke: '#200808',
        strokeThickness: 4,
        letterSpacing: 2
      })
      .setOrigin(0.5)
      .setDepth(1400)
      .setVisible(false)

    this.floorZone = this.add
      .zone(640, 578, 1280, 162)
      .setOrigin(0.5, 0)
      .setDepth(-1)
      .setInteractive()
    this.floorZone.on('pointerdown', (pointer) => {
      if (this.step !== 'free' && this.step !== 'romance') return
      this.walkTo(pointer.worldX, pointer.worldY)
    })

    this.handleToggleSound = () => {
      const enabled = this.soundManager.toggle()
      gameBus.emit(EVENTS.SOUND_STATE, enabled)
    }
    gameBus.on(EVENTS.TOGGLE_SOUND, this.handleToggleSound)
    this.events.once('shutdown', this.shutdown, this)

    gameBus.emit(EVENTS.CHARACTER_STATE, 'idle')
    gameBus.emit(EVENTS.SOUND_STATE, !this.soundManager.muted)
    gameBus.emit(EVENTS.LOCATION, { scene: 'house-inside', area: 'house-inside', traveling: false })
    this.cameras.main.fadeIn(600, 10, 7, 4)
    this.time.delayedCall(700, () => {
      this.dialogue.say('brunaoIntro', { force: true, interrupt: true, priority: 30 })
    })

    if (import.meta.env.DEV) {
      window.__mascot = {
        scene: this,
        talk: () => this.talkToBrunao(),
        gin: () => this.drinkGin(),
        hookah: () => this.smokeHookah(),
        room: () => this.enterRoom(),
        snapshot: () => ({
          scene: 'house-inside',
          step: this.step,
          talked: this.talked,
          ginDone: this.ginDone,
          hookahDone: this.hookahDone,
          busy: this.busy,
          x: this.player?.sprite?.x,
          y: this.player?.sprite?.y
        })
      }
    }
  }

  createMarker(id, point, color, label, action) {
    const glow = this.add
      .ellipse(point.x, point.y, 170, 48, color, 0.12)
      .setStrokeStyle(2, color, 0.6)
      .setDepth(point.y - 3)
    this.tweens.add({
      targets: glow,
      alpha: { from: 0.3, to: 0.8 },
      duration: 1400,
      yoyo: true,
      repeat: -1
    })
    const text = this.add
      .text(point.x, point.y - 42, label, {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fff5e6',
        stroke: '#241408',
        strokeThickness: 4,
        letterSpacing: 1
      })
      .setOrigin(0.5, 1)
      .setDepth(point.y + 12)
    const zone = this.add
      .zone(point.x, point.y, 220, 130)
      .setOrigin(0.5)
      .setDepth(point.y + 20)
      .setInteractive({ useHandCursor: true })
    zone.on('pointerdown', () => {
      if (this.step !== 'free' || this.leaving) return
      if (!this.isNear(point)) {
        this.walkTo(point.x, Math.min(point.y + 24, 676))
        return
      }
      action()
    })
    this.markers.push({ id, point, action, glow, text })
  }

  walkTo(x, y) {
    if ((this.step !== 'free' && this.step !== 'romance') || this.leaving) return
    this.moveTarget = {
      x: Phaser.Math.Clamp(x, 150, 1040),
      y: Phaser.Math.Clamp(y, 566, 678)
    }
  }

  isNear(point, radius = 170) {
    return this.player?.distanceTo(point.x, point.y) <= radius
  }

  nearestMarker() {
    if (this.step !== 'free') return null
    let nearest = null
    let best = Infinity
    for (const marker of this.markers ?? []) {
      const distance = this.player?.distanceTo(marker.point.x, marker.point.y) ?? Infinity
      if (distance <= 170 && distance < best) {
        best = distance
        nearest = marker
      }
    }
    return nearest
  }

  interactNearest() {
    if (this.leaving) return
    if (this.busy) {
      gameBus.emit(EVENTS.TOAST, 'Calma, boi... deixa terminar primeiro.')
      return
    }
    if (this.step === 'romance' && this.isNear(DOOR, 170)) return this.enterRoom()
    if (this.step !== 'free') return
    registerInteractionPress()
    const marker = this.nearestMarker()
    if (!marker) {
      gameBus.emit(EVENTS.TOAST, 'Chegue mais perto do gin, do narguilé ou do Brunão.')
      return
    }
    marker.action()
  }

  talkToBrunao() {
    if (this.step !== 'free' || this.busy) return
    if (this.talked) {
      this.dialogue?.say('houseTalk', { force: true, interrupt: true, priority: 20 })
      speak('duckBoi', { volume: 0.8, maxDuration: 2.4 })
      return
    }
    this.busy = true
    this.talked = true
    this.player?.sprite.anims.play('mb-talk', true)
    speak('duckBoi', { volume: 0.85, maxDuration: 3 })
    this.dialogue?.say('brunaoIntro', { force: true, interrupt: true, priority: 30 })
    this.time.delayedCall(2200, () => {
      this.player?.sprite.anims.stop()
      this.dialogue?.say('houseTalk', { force: true, interrupt: true, priority: 20 })
    })
    this.time.delayedCall(2500, () => {
      this.busy = false
    })
  }

  drinkGin() {
    if (this.step !== 'free' || this.busy || this.ginDone) return
    this.busy = true
    this.ginDone = true
    this.soundManager.play('clink')
    this.player?.sprite.anims.play('mb-drink', true)
    speak('workSuave', { volume: 0.85, maxDuration: 3 })
    this.dialogue?.say('houseGin', { force: true, interrupt: true })
    this.time.delayedCall(3000, () => {
      this.player?.sprite.anims.stop()
      this.busy = false
      this.checkRomance()
    })
  }

  smokeHookah() {
    if (this.step !== 'free' || this.busy || this.hookahDone) return
    this.busy = true
    this.hookahDone = true
    this.soundManager.play('sip')
    for (let index = 0; index < 14; index += 1) {
      const smoke = this.add
        .image(HOOKAH.x + Phaser.Math.Between(-18, 18), HOOKAH.y - 120, 'sparkle')
        .setScale(Phaser.Math.FloatBetween(0.2, 0.5))
        .setTint(0xcfd8e6)
        .setAlpha(0.5)
        .setDepth(1200)
      this.tweens.add({
        targets: smoke,
        y: smoke.y - Phaser.Math.Between(90, 220),
        x: smoke.x + Phaser.Math.Between(-50, 50),
        alpha: 0,
        scale: smoke.scale * 2.6,
        duration: Phaser.Math.Between(1600, 2800),
        delay: index * 120,
        onComplete: () => smoke.destroy()
      })
    }
    speak('workCarta', { volume: 0.85, maxDuration: 3.4 })
    this.dialogue?.say('houseHookah', { force: true, interrupt: true })
    this.time.delayedCall(3600, () => {
      this.busy = false
      this.checkRomance()
    })
  }

  checkRomance() {
    if (this.step !== 'free' || this.romanceStarted) return
    if (!this.talked || !this.ginDone || !this.hookahDone || this.busy) return
    this.romanceStarted = true
    this.time.delayedCall(1200, () => this.startRomance())
  }

  startRomance() {
    if (this.step !== 'free') return
    this.step = 'romance'
    this.soundManager.playMusic(STORY_MUSIC.romantic, {
      loop: true,
      volume: 0.42,
      onError: () => gameBus.emit(EVENTS.TOAST, 'Música romântica começa a tocar na sala...')
    })
    speak('duckFiot', { volume: 0.8, maxDuration: 2.6 })
    this.doorGlow.setVisible(true)
    this.doorLabel.setVisible(true)
    this.tweens.add({
      targets: this.doorGlow,
      alpha: { from: 0.3, to: 0.9 },
      duration: 1400,
      yoyo: true,
      repeat: -1
    })
    this.time.delayedCall(700, () => {
      this.dialogue?.say('houseRomance', { force: true, interrupt: true, priority: 30 })
    })
  }

  enterRoom() {
    if (this.step !== 'romance' || this.leaving) return
    this.step = 'room'
    this.leaving = true
    this.moveTarget = null
    this.setPrompt('')
    this.doorGlow.setVisible(false)
    this.doorLabel.setVisible(false)
    for (const marker of this.markers ?? []) {
      marker.glow?.setVisible(false)
      marker.text?.setVisible(false)
    }
    this.player?.setLocked(true)
    this.soundManager.stopMusic()
    this.soundManager.play('door')
    setStoryStep('house-room')

    this.doorPanel = this.add
      .rectangle(DOOR.x, 470, 150, 300, 0x150c07, 1)
      .setOrigin(0.5, 1)
      .setDepth(700)
      .setScale(1, 0)
    this.tweens.add({
      targets: this.doorPanel,
      scaleY: 1,
      duration: 1400,
      ease: 'Sine.easeInOut'
    })

    this.roomFade = this.add
      .rectangle(640, GAME_HEIGHT / 2, 1280, 720, 0x050206, 1)
      .setDepth(2000)
      .setAlpha(0)
    this.tweens.add({ targets: this.roomFade, alpha: 0.66, duration: 2600, delay: 900 })

    this.time.delayedCall(1600, () => {
      this.dialogue?.say('houseRoom', { force: true, interrupt: true, priority: 30 })
      this.soundManager.playMusic(STORY_MUSIC.room, { loop: true, volume: 0.55 })
    })

    this.time.delayedCall(ROOM_DURATION, () => this.exitRoom())
  }

  exitRoom() {
    if (this.step !== 'room') return
    this.step = 'after'
    this.setPrompt('')
    this.soundManager.stopMusic()
    this.soundManager.play('door')

    this.tweens.add({
      targets: this.doorPanel,
      scaleY: 0,
      duration: 1300,
      ease: 'Sine.easeInOut'
    })
    this.tweens.add({ targets: this.roomFade, alpha: 0, duration: 1800 })

    this.time.delayedCall(900, () => {
      this.player?.setLocked(false)
      this.player?.sprite?.setPosition(DOOR.x, 668)
      this.player?.sprite?.setAlpha(0)
      this.tweens.add({ targets: this.player?.sprite, alpha: 1, duration: 1200 })
      speak('workSuave', { volume: 0.85, maxDuration: 3 })
      this.dialogue?.say('houseAfter', { force: true, interrupt: true, priority: 40 })
    })

    this.time.delayedCall(3600, () => {
      speak('duckBoi', { volume: 0.8, maxDuration: 2.4 })
      this.dialogue?.say('brunaoBye', { force: true, interrupt: true, priority: 20 })
    })

    this.time.delayedCall(5600, () => this.finish())
  }

  finish() {
    if (this.step === 'done') return
    this.step = 'done'
    this.soundManager.stopMusic()
    const story = getStory()
    const summary = completeHouseVisit(gameState.balance)
    addMoney(summary.reward - (summary.rentPaid ? summary.rent : 0))
    setStoryStep('reward')
    gameBus.emit(EVENTS.STORY_REWARD, {
      ...summary,
      balance: gameState.balance,
      branch: story.branch
    })
    gameBus.emit(EVENTS.TOAST, `+ $ ${summary.reward} do Brunão`)
    this.time.delayedCall(1400, () => {
      this.cameras.main.fadeOut(800, 6, 5, 8)
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start(SCENES.BEDROOM, { from: 'story' })
      })
    })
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
    this.promptBackground.setDisplaySize(Math.max(340, this.promptText.width + 48), 38).setVisible(true)
    this.promptText.setVisible(true)
  }

  update(time, delta) {
    if (!this.player) return
    if (this.step === 'room' || this.step === 'done' || this.leaving) {
      this.player.setTouchVector({ x: 0, y: 0 })
      return
    }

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

    if (this.step === 'romance') {
      this.setPrompt(this.isNear(DOOR, 170) ? 'E — Entrar no quarto com o Brunão' : 'Vá até a porta do quarto')
      return
    }

    if (this.step !== 'free') {
      this.setPrompt('')
      return
    }

    const nearest = this.nearestMarker()
    if (!nearest) {
      if (this.talked && this.ginDone && this.hookahDone) {
        this.setPrompt('A música romântica começou...')
      } else if (!this.talked) {
        this.setPrompt('E — Conversar com o Brunão')
      } else {
        this.setPrompt('')
      }
    } else if (nearest.id === 'gin') {
      this.setPrompt(this.ginDone ? 'Gin já tomado' : 'E — Beber um gole de gin')
    } else if (nearest.id === 'hookah') {
      this.setPrompt(this.hookahDone ? 'Narguilé já fumado' : 'E — Fumar o narguilé')
    } else if (nearest.id === 'brunao') {
      this.setPrompt(this.talked ? 'E — Puxar assunto com o Brunão' : 'E — Conversar com o Brunão')
    }
  }

  shutdown() {
    gameBus.off(EVENTS.TOGGLE_SOUND, this.handleToggleSound)
    this.soundManager?.stopMusic()
    this.player?.destroy()
    this.dialogue?.destroy()
    this.brunao?.destroy()
    this.markers = []
    this.player = null
    this.dialogue = null
    this.brunao = null
    this.soundManager = null
    if (import.meta.env.DEV && window.__mascot?.scene === this) delete window.__mascot
  }
}
