import { getSoundManager } from './systems/SoundManager.js'

const lastPlayed = new Map()
let lastGroupAt = 0
let lastBacoAt = 0
let lastSpamAt = 0
let nextSpamLine = 'stop'
let pressTimes = []
let lastStopAt = 0

export function speak(key, options = {}) {
  return getSoundManager().playVoice(key, options)
}

export function stopVoice() {
  getSoundManager().stopVoice()
}

export function isVoicePlaying() {
  return getSoundManager().isVoicePlaying()
}

export function maybeSpeak(keys, options = {}) {
  if (!Array.isArray(keys) || keys.length === 0) return false
  const chance = options.chance ?? 0.55
  const cooldown = options.cooldown ?? 8000
  const groupCooldown = options.groupCooldown ?? 6000
  const now = Date.now()
  if (now - lastGroupAt < groupCooldown) return false
  if (now - lastSpamAt < 1500) return false
  if (Math.random() > chance) return false
  const key = keys[Math.floor(Math.random() * keys.length)]
  if (now - (lastPlayed.get(key) ?? 0) < cooldown) return false
  lastPlayed.set(key, now)
  lastGroupAt = now
  return speak(key, options)
}

export function registerInteractionPress() {
  const now = Date.now()
  pressTimes = pressTimes.filter((time) => now - time < 3200)
  pressTimes.push(now)
  if (pressTimes.length < 6) return false
  pressTimes = []

  const stopReady = now - lastStopAt > 6000
  const bacoReady = now - lastBacoAt > 12000

  let key = null
  if (nextSpamLine === 'voteBaco' && bacoReady) key = 'voteBaco'
  else if (stopReady) key = 'stop'
  else if (bacoReady) key = 'voteBaco'
  if (!key) return false

  nextSpamLine = key === 'stop' ? 'voteBaco' : 'stop'
  lastSpamAt = now
  if (key === 'stop') lastStopAt = now
  else lastBacoAt = now
  speak(key)
  return true
}

export function registerSchoolPress() {
  return registerInteractionPress()
}
