// Which save was last open for each game, remembered per device in localStorage.
// (If storage is blocked, the checklist just falls back to the most recent save.)
const saveKey = (gameId) => `zeldaTrackerSave:${gameId}`

export const readSave = (gameId) => {
  try { return Number(localStorage.getItem(saveKey(gameId))) || null } catch { return null }
}
export const writeSave = (gameId, id) => {
  try { localStorage.setItem(saveKey(gameId), String(id)) } catch { /* storage blocked */ }
}

// Which save the Stats page uses for each game: { [gameId]: playthroughId }
const PICKS_KEY = 'zeldaTrackerStatsSaves'
export const readStatsPicks = () => {
  try { return JSON.parse(localStorage.getItem(PICKS_KEY)) || {} } catch { return {} }
}
export const writeStatsPicks = (picks) => {
  try { localStorage.setItem(PICKS_KEY, JSON.stringify(picks)) } catch { /* storage blocked */ }
}
