import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const SOURCE = path.resolve('assets-source/escola')
const ASSET_OUT = path.resolve('public/assets/school')
const AUDIO_OUT = path.resolve('public/audio')

async function background(file, output) {
  await sharp(path.join(SOURCE, file))
    .resize(1600, 900, { fit: 'cover' })
    .webp({ quality: 84 })
    .toFile(path.join(ASSET_OUT, output))
  console.log(output)
}

async function candidateBust(file, output) {
  // Recorte de busto (cabeca + torso) para a foto de urna do Mbranco.
  const input = path.join(SOURCE, 'candidatos', file)
  const meta = await sharp(input).metadata()
  const side = Math.round(meta.width * 0.62)
  const left = Math.max(0, Math.round((meta.width - side) / 2))
  const top = Math.round(meta.height * 0.02)
  await sharp(input)
    .extract({ left, top, width: side, height: side })
    .resize(320, 320, { fit: 'cover' })
    .webp({ quality: 88 })
    .toFile(path.join(ASSET_OUT, output))
  console.log(output)
}

async function candidateTrimmed(file, output) {
  // Remove as bordas brancas e enquadra no centro.
  const input = path.join(SOURCE, 'candidatos', file)
  const trimmed = await sharp(input).trim({ threshold: 12 }).toBuffer()
  await sharp(trimmed)
    .resize(320, 320, { fit: 'cover', position: 'centre' })
    .webp({ quality: 88 })
    .toFile(path.join(ASSET_OUT, output))
  console.log(output)
}

async function candidate(file, output) {
  await sharp(path.join(SOURCE, 'candidatos', file))
    .resize(320, 320, { fit: 'cover', position: 'centre' })
    .webp({ quality: 88 })
    .toFile(path.join(ASSET_OUT, output))
  console.log(output)
}

async function copyAudio(file, output) {
  await fs.copyFile(path.join(SOURCE, 'audio', file), path.join(AUDIO_OUT, output))
  console.log(output)
}

await fs.mkdir(ASSET_OUT, { recursive: true })

await Promise.all([
  background('escola-voto.jpg', 'school-corridor.webp'),
  background('escola.jpg', 'school-gym.webp'),
  candidateTrimmed('lula.png', 'candidate-lula.webp'),
  candidate('bolsonaro.jpg', 'candidate-bolsonaro.webp'),
  candidateBust('mbranco.png', 'candidate-mbranco.webp'),
  candidate('cao-orelha.jpg', 'candidate-cao-orelha.webp'),
  copyAudio('eu-vou-votar.mp3', 'eu-vou-votar.mp3'),
  copyAudio('sequencia-de-baco.mp3', 'sequencia-de-baco.mp3'),
  copyAudio('depois-de-votar.mp3', 'depois-de-votar.mp3')
])
