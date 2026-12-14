import { ASSET_BASE, GAME_HEIGHT, GAME_WIDTH } from '../constants.js'
import { ASSETS } from '../assets.js'

export const STORY_ASSETS = [
  { key: 'story-house-exterior', file: 'story/house-exterior.webp' },
  { key: 'story-house-livingroom', file: 'story/house-livingroom.webp' },
  { key: 'story-square-night', file: 'story/square-night.webp' },
  { key: 'story-street-night', file: 'story/street-night.webp' },
  { key: 'story-bus666-interior', file: 'story/bus666-interior.webp' },
  { key: 'story-oca-exterior', file: 'story/oca-exterior.webp' },
  { key: 'story-oca-interior', file: 'story/oca-interior.webp' },
  { key: 'story-bus-fog', file: 'story/bus-fog.webp' },
  { key: 'story-brunao', file: 'story/brunao-host.webp' },
  { key: 'story-brunao-final', file: 'story/brunao-final.webp' },
  { key: 'story-tribe-1', file: 'story/tribe-1.webp' },
  { key: 'story-tribe-2', file: 'story/tribe-2.webp' },
  { key: 'story-stake', file: 'story/stake.webp' },
  { key: 'story-blood', file: 'story/blood.webp' },
  { key: 'story-phone', file: 'story/phone.webp' },
  { key: 'story-pentagram', file: 'story/pentagram.webp' }
]

const STORY_CHARACTER_KEYS = new Set([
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
  'mb-happy-3',
  'mb-talk-0',
  'mb-talk-1',
  'mb-talk-2',
  'mb-talk-3',
  'mb-drink-0',
  'mb-drink-1',
  'mb-drink-2',
  'mb-drink-3',
  'mb-drink-4',
  'mb-drink-5',
  'mb-drink-6'
])

export const STORY_MUSIC = {
  romantic: 'story/romantic-music.mp3',
  ritual: 'story/ritual-music.ogg',
  bus: 'story/bus-ambience.ogg',
  room: 'story/room-sounds.ogg'
}

export const BUS_STREET_DAY = 'ceasa-street'

export function preloadStoryAssets(scene) {
  scene.load.setPath(ASSET_BASE)
  for (const asset of STORY_ASSETS) {
    if (!scene.textures.exists(asset.key)) {
      scene.load.image(asset.key, asset.file)
    }
  }
  if (!scene.textures.exists(BUS_STREET_DAY)) {
    scene.load.image(BUS_STREET_DAY, `${BUS_STREET_DAY}.webp`)
  }
  if (!scene.textures.exists('ceasa-bus-interior')) {
    scene.load.image('ceasa-bus-interior', 'ceasa-bus-interior.webp')
  }
  for (const asset of ASSETS) {
    if (STORY_CHARACTER_KEYS.has(asset.key) && !scene.textures.exists(asset.key)) {
      scene.load.image(asset.key, asset.file)
    }
  }
}

export function addStoryCoverImage(scene, key, options = {}) {
  const source = scene.textures.get(key).getSourceImage()
  const scale = Math.max(GAME_WIDTH / source.width, GAME_HEIGHT / source.height)
  return scene.add
    .image(options.x ?? GAME_WIDTH / 2, options.y ?? GAME_HEIGHT / 2, key)
    .setScale(scale * (options.zoom ?? 1))
    .setDepth(options.depth ?? -10)
}

export function addStoryCutout(scene, key, options = {}) {
  const image = scene.add
    .image(options.x ?? GAME_WIDTH / 2, options.y ?? 660, key)
    .setOrigin(0.5, options.originY ?? 1)
    .setDepth(options.depth ?? 600)
  if (options.height) {
    image.setDisplaySize((image.width / image.height) * options.height, options.height)
  }
  return image
}
