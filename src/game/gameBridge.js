let game = null

export function setGameInstance(instance) {
  game = instance
}

export function getGameInstance() {
  return game
}

function liveScenes() {
  if (!game) return []
  try {
    return game.scene
      .getScenes(false)
      .filter(
        (scene) => scene.scene.isActive(scene.scene.key) || scene.scene.isPaused(scene.scene.key)
      )
  } catch {
    return []
  }
}

export function startStoryScene(key, data = {}) {
  if (!game) return
  for (const scene of liveScenes()) {
    try {
      game.scene.stop(scene.scene.key)
    } catch {
      // cena ja encerrada
    }
  }
  game.scene.start(key, data)
}

export function pauseActiveScenes() {
  for (const scene of liveScenes()) {
    try {
      if (scene.scene.isActive(scene.scene.key)) game.scene.pause(scene.scene.key)
    } catch {
      // cena indisponivel
    }
  }
}

export function resumeActiveScenes() {
  for (const scene of liveScenes()) {
    try {
      if (scene.scene.isPaused(scene.scene.key)) game.scene.resume(scene.scene.key)
    } catch {
      // cena indisponivel
    }
  }
}

export function currentSceneKey() {
  const scenes = liveScenes()
  const running = scenes.find((scene) => scene.scene.isActive(scene.scene.key))
  return (running ?? scenes[0])?.scene?.key ?? null
}
