export const SCHOOL_SAVE_KEY = 'mbranco.school.save.v1'

export const VOTE_OPTIONS = {
  '13': { number: '13', name: 'LULA', party: 'PT', photo: 'candidate-lula' },
  '22': { number: '22', name: 'BOLSONARO', party: 'PL', photo: 'candidate-bolsonaro' },
  '67': { number: '67', name: 'CÃO ORELHA', party: 'AUAU', photo: 'candidate-cao-orelha' },
  '00': { number: '00', name: 'MBRANCO', party: 'PAINEIRAS', photo: 'candidate-mbranco' }
}

function freshState() {
  return {
    version: 1,
    votes: []
  }
}

function loadSchoolState() {
  const base = freshState()
  try {
    const raw = localStorage.getItem(SCHOOL_SAVE_KEY)
    if (!raw) return base
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return base
    const votes = Array.isArray(parsed.votes)
      ? parsed.votes
          .filter((vote) => vote && typeof vote === 'object' && VOTE_OPTIONS[vote.number])
          .slice(-50)
          .map((vote) => ({
            number: String(vote.number),
            name: VOTE_OPTIONS[vote.number].name,
            at: Number(vote.at) || Date.now()
          }))
      : []
    return { version: 1, votes }
  } catch {
    return base
  }
}

function persist(state) {
  try {
    localStorage.setItem(SCHOOL_SAVE_KEY, JSON.stringify(state))
  } catch {
    // Sem localStorage o voto vale so na memoria da secao.
  }
}

export function getSchoolState() {
  return loadSchoolState()
}

export function getVoteCount() {
  return loadSchoolState().votes.length
}

export function getLastVote() {
  const votes = loadSchoolState().votes
  return votes.length ? votes[votes.length - 1] : null
}

export function recordVote(number) {
  const option = VOTE_OPTIONS[number]
  if (!option) return null
  const state = loadSchoolState()
  const vote = { number: option.number, name: option.name, at: Date.now() }
  state.votes.push(vote)
  persist(state)
  return vote
}
