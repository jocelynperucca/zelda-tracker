// Which save was last open for each game, remembered per device in localStorage.
// (If storage is blocked, the checklist just falls back to the most recent save.)
const saveKey = (gameId) => `zeldaTrackerSave:${gameId}`

export const readSave = (gameId) => {
  try { return Number(localStorage.getItem(saveKey(gameId))) || null } catch { return null }
}
export const writeSave = (gameId, id) => {
  try { localStorage.setItem(saveKey(gameId), String(id)) } catch { /* storage blocked */ }
}
