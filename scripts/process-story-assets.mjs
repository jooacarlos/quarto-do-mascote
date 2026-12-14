import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const SOURCE = path.resolve('assets-source/story')
const ASSET_OUT = path.resolve('public/assets/story')
const AUDIO_OUT = path.resolve('public/audio/story')

const BACKGROUNDS = [
  ['house-exterior.jpg', 'house-exterior.webp'],
  ['house-livingroom.jpg', 'house-livingroom.webp'],
  ['square-night.jpg', 'square-night.webp'],
  ['street-night.jpg', 'street-night.webp'],
  ['bus666-interior.jpg', 'bus666-interior.webp'],
  ['oca-exterior.jpg', 'oca-exterior.webp'],
  ['oca-interior.jpg', 'oca-interior.webp'],
  ['brunao-final.jpg', 'brunao-final.webp'],
  ['bus-fog.jpg', 'bus-fog.webp']
]

const WHITE_KEY_CUTOUTS = [
  ['tribe-1.jpg', 'tribe-1.webp', 1000],
  ['tribe-2.jpg', 'tribe-2.webp', 1000],
  ['stake.jpg', 'stake.webp', 512],
  ['blood.jpg', 'blood.webp', 380],
  ['phone.jpg', 'phone.webp', 620]
]

async function background(file, output) {
  await sharp(path.join(SOURCE, file))
    .resize(1600, 900, { fit: 'cover' })
    .webp({ quality: 84 })
    .toFile(path.join(ASSET_OUT, output))
  console.log(output)
}

async function pentagram(file, output) {
  const { data, info } = await sharp(path.join(SOURCE, file))
    .ensureAlpha()
    .trim({ threshold: 24 })
    .raw()
    .toBuffer({ resolveWithObject: true })
  for (let i = 0; i < data.length; i += 4) {
    const luma = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]
    data[i + 3] = Math.min(255, Math.round(luma * 2.6))
  }
  await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .resize({ width: 900, withoutEnlargement: true })
    .webp({ quality: 90 })
    .toFile(path.join(ASSET_OUT, output))
  console.log(output)
}

async function host(file, output) {
  await sharp(path.join(SOURCE, file))
    .ensureAlpha()
    .trim({ threshold: 6 })
    .resize({ height: 1100, withoutEnlargement: true })
    .webp({ quality: 88 })
    .toFile(path.join(ASSET_OUT, output))
  console.log(output)
}

async function whiteKeyCutout(file, output, maxHeight) {
  const { data, info } = await sharp(path.join(SOURCE, file))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const threshold = 232
  const feather = 28
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    const min = Math.min(r, g, b)
    const max = Math.max(r, g, b)
    if (min > threshold - feather && max - min < 70) {
      const whiteness = Math.min(1, (min - (threshold - feather)) / feather)
      const alpha = Math.round(255 * (1 - whiteness))
      if (alpha < data[i + 3]) data[i + 3] = alpha
    }
  }
  await sharp(data, {
    raw: { width: info.width, height: info.height, channels: 4 }
  })
    .trim({ threshold: 8 })
    .resize({ height: maxHeight, withoutEnlargement: true })
    .webp({ quality: 88 })
    .toFile(path.join(ASSET_OUT, output))
  console.log(output)
}

async function copyAudio() {
  let entries = []
  try {
    entries = await fs.readdir(path.join(SOURCE, 'audio'))
  } catch {
    return
  }
  for (const file of entries) {
    if (!/\.(mp3|ogg|wav)$/i.test(file)) continue
    await fs.copyFile(path.join(SOURCE, 'audio', file), path.join(AUDIO_OUT, file))
    console.log(file)
  }
}

await fs.mkdir(ASSET_OUT, { recursive: true })
await fs.mkdir(AUDIO_OUT, { recursive: true })

for (const [file, output] of BACKGROUNDS) {
  await background(file, output)
}
await pentagram('pentagram.jpg', 'pentagram.webp')
await host('brunao-host.png', 'brunao-host.webp')
for (const [file, output, height] of WHITE_KEY_CUTOUTS) {
  await whiteKeyCutout(file, output, height)
}
await copyAudio()
