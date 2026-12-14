import { ASSET_BASE, GAME_HEIGHT, GAME_WIDTH } from '../constants.js'
import { ASSETS } from '../assets.js'

export const SCHOOL_ASSETS = [
  { key: 'school-corridor', file: 'school/school-corridor.webp' },
  { key: 'school-gym', file: 'school/school-gym.webp' },
  { key: 'candidate-lula', file: 'school/candidate-lula.webp' },
  { key: 'candidate-bolsonaro', file: 'school/candidate-bolsonaro.webp' },
  { key: 'candidate-mbranco', file: 'school/candidate-mbranco.webp' },
  { key: 'candidate-cao-orelha', file: 'school/candidate-cao-orelha.webp' }
]

const SCHOOL_CHARACTER_KEYS = new Set([
  'char-idle',
  'char-blink',
  'char-wave',
  'mb-walk-0',
  'mb-walk-1',
  'mb-walk-2',
  'mb-walk-3',
  'mb-happy-0',
  'mb-happy-1',
  'mb-happy-2',
  'mb-happy-3'
])

export function preloadSchoolAssets(scene) {
  scene.load.setPath(ASSET_BASE)
  for (const asset of SCHOOL_ASSETS) {
    if (!scene.textures.exists(asset.key)) {
      scene.load.image(asset.key, asset.file)
    }
  }
  for (const asset of ASSETS) {
    if (SCHOOL_CHARACTER_KEYS.has(asset.key) && !scene.textures.exists(asset.key)) {
      scene.load.image(asset.key, asset.file)
    }
  }
}

export function addSchoolCoverImage(scene, key, options = {}) {
  const source = scene.textures.get(key).getSourceImage()
  const scale = Math.max(GAME_WIDTH / source.width, GAME_HEIGHT / source.height)
  return scene.add
    .image(options.x ?? GAME_WIDTH / 2, options.y ?? GAME_HEIGHT / 2, key)
    .setScale(scale * (options.zoom ?? 1))
    .setDepth(options.depth ?? -10)
}
