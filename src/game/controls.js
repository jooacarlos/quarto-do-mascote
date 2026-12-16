// Vetor de movimento global do D-pad/controles de toque (App.vue).
// O WorkPlayer da cena ativa le este vetor; assim o mesmo D-pad funciona em
// todas as cenas caminhaveis (CEASA, escola, historia, museu).
const moveVector = { x: 0, y: 0 }

function clampAxis(value) {
  const n = Number(value) || 0
  return Math.max(-1, Math.min(1, n))
}

export function setGlobalMove(x, y) {
  moveVector.x = clampAxis(x)
  moveVector.y = clampAxis(y)
}

export function clearGlobalMove() {
  moveVector.x = 0
  moveVector.y = 0
}

export function getGlobalMove() {
  return moveVector
}

export function hasGlobalMove() {
  return Math.hypot(moveVector.x, moveVector.y) > 0.12
}
