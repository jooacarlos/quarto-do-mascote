export const STORY_SAVE_KEY = 'mbranco.story.save.v1'
export const STORY_SESSION_KEY = 'mbranco.story.session.v1'
export const RENT_EXTRA = 200
export const HOUSE_REWARD = 500

function freshState() {
  return {
    version: 1,
    branch: null,
    step: 'idle',
    rentDue: 0,
    completions: 0,
    lastEnding: null
  }
}

function normalize(raw) {
  const base = freshState()
  if (!raw || typeof raw !== 'object') return base
  const branch = ['accept', 'rent', 'sicnorp'].includes(raw.branch) ? raw.branch : null
  return {
    ...base,
    branch,
    step: typeof raw.step === 'string' ? raw.step : 'idle',
    rentDue: Math.max(0, Math.round(Number(raw.rentDue) || 0)),
    completions: Math.max(0, Math.round(Number(raw.completions) || 0)),
    lastEnding: typeof raw.lastEnding === 'string' ? raw.lastEnding : null
  }
}

function loadStoryState() {
  try {
    const raw = localStorage.getItem(STORY_SAVE_KEY)
    if (!raw) return freshState()
    return normalize(JSON.parse(raw))
  } catch {
    return freshState()
  }
}

function persist(state) {
  try {
    localStorage.setItem(STORY_SAVE_KEY, JSON.stringify(state))
  } catch {
    // Sem localStorage a história vale so na memoria da sessao.
  }
}

export function getStory() {
  return loadStoryState()
}

export function setStoryStep(step) {
  const state = loadStoryState()
  state.step = step
  persist(state)
  return state
}

export function setBranch(branch) {
  const state = loadStoryState()
  state.branch = branch
  state.step = 'call'
  persist(state)
  return state
}

export function resetBranch() {
  const state = loadStoryState()
  state.branch = null
  state.step = 'idle'
  persist(state)
  return state
}

export function beginRent(balance) {
  const state = loadStoryState()
  state.branch = 'rent'
  state.step = 'rent-due'
  state.rentDue = Math.round(Math.max(0, Number(balance) || 0)) + RENT_EXTRA
  persist(state)
  return state.rentDue
}

export function completeHouseVisit(balance) {
  const state = loadStoryState()
  const rent = state.rentDue
  const rentPaid = rent > 0
  const total = balance + HOUSE_REWARD
  const remaining = rentPaid ? Math.max(0, total - rent) : total
  state.branch = null
  state.step = 'idle'
  state.rentDue = 0
  state.completions += 1
  state.lastEnding = rentPaid ? 'rent-paid' : 'reward'
  persist(state)
  return { reward: HOUSE_REWARD, rent, rentPaid, total, remaining }
}

export function registerDeath() {
  const state = loadStoryState()
  state.branch = null
  state.step = 'idle'
  state.lastEnding = 'sicnorp-death'
  persist(state)
  return state
}

export function isCallShownThisSession() {
  try {
    return sessionStorage.getItem(STORY_SESSION_KEY) === '1'
  } catch {
    return false
  }
}

export function markCallShownThisSession() {
  try {
    sessionStorage.setItem(STORY_SESSION_KEY, '1')
  } catch {
    // sessao sem sessionStorage: a ligacao pode repetir.
  }
}

export function clearCallSession() {
  try {
    sessionStorage.removeItem(STORY_SESSION_KEY)
  } catch {
    // nada a fazer
  }
}

export function isBranchActive() {
  return Boolean(getStory().branch)
}
