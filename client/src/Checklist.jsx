import { useCallback, useEffect, useState } from 'react'
import { api } from './api'
import ProgressRing from './ProgressRing'
import NextItem from './NextItem'
import SaveBar from './SaveBar'
import Hint from './Hint'
import TypeIcon from './TypeIcon'
import { typeRank, typeClass } from './types'
import { readSave, writeSave, readStatsPicks, writeStatsPicks } from './savePrefs'


// Spoiler-free play: 'show' = hints visible, 'tap' = tap each one to reveal it, 'off' = no hints
const HINT_KEY = 'zeldaTrackerHints'
const readHintMode = () => { try { return localStorage.getItem(HINT_KEY) || 'show' } catch { return 'show' } }
const writeHintMode = (mode) => { try { localStorage.setItem(HINT_KEY, mode) } catch { /* storage blocked */ } }


function Checklist({ gameId, onBack, onOpenStats, onAuthError }) {
  const [data, setData] = useState(null) // { game, playthrough, locations: [{ locationNo, name, items: [...] }] }
  const [playthroughs, setPlaythroughs] = useState(null) // my saves for this game: [{ id, name, collected }]
  const [playthroughId, setPlaythroughId] = useState(null) // the save being shown
  const [error, setError] = useState(null)
  const [mode, setMode] = useState('list') // 'list' = full checklist, 'next' = one item at a time
  const [typeFilter, setTypeFilter] = useState('All') // show only one item type in the list
  const [hideCollected, setHideCollected] = useState(false)
  const [query, setQuery] = useState('') // search by item name, hint or location
  const [hintMode, setHintMode] = useState(readHintMode)
  const [revealed, setRevealed] = useState(() => new Set()) // itemNos whose hint was tapped open
  const reveal = (itemNo) => setRevealed((prev) => new Set(prev).add(itemNo))
  function changeHintMode(next) {
    setHintMode(next)
    writeHintMode(next)
    setRevealed(new Set()) // switching modes hides any hints you had tapped open
  }

  const handleError = useCallback(
    (err) => (err.status === 401 ? onAuthError() : setError(err.message)),
    [onAuthError]
  )

  // Step 1: load my saves for this game (the server makes "Main" the first time)
  const loadPlaythroughs = useCallback(
    (preferId) =>
      api(`/games/${gameId}/playthroughs`).then((list) => {
        setPlaythroughs(list)
        const wanted = preferId ?? readSave(gameId)
        setPlaythroughId(list.some((p) => p.id === wanted) ? wanted : list[0].id)
      }),
    [gameId]
  )
  useEffect(() => {
    loadPlaythroughs().catch(handleError)
  }, [loadPlaythroughs, handleError])

  // Step 2: load the checklist for the chosen save
  useEffect(() => {
    if (!playthroughId) return
    let current = true // ignore a slow response if the user already switched saves
    writeSave(gameId, playthroughId)
    api(`/games/${gameId}/items?playthrough=${playthroughId}`)
      .then((result) => current && setData(result))
      .catch(handleError)
    return () => { current = false }
  }, [gameId, playthroughId, handleError])

  // Set the collected flag on some items in our local copy, and keep the save's count in step.
  function setManyCollected(itemNos, collected) {
    const set = new Set(itemNos)
    setData((prev) => ({
      ...prev,
      locations: prev.locations.map((loc) => ({
        ...loc,
        items: loc.items.map((item) => (set.has(item.itemNo) ? { ...item, collected } : item)),
      })),
    }))
    setPlaythroughs((prev) =>
      prev.map((p) => (p.id === playthroughId ? { ...p, collected: p.collected + (collected ? 1 : -1) * set.size } : p))
    )
  }
  const setCollected = (itemNo, collected) => setManyCollected([itemNo], collected)

  // "Check all" / "Uncheck all" for one location, with an Undo message afterwards.
  const [toast, setToast] = useState(null) // { text, undo }
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 7000) // the Undo offer lasts 7 seconds
    return () => clearTimeout(timer)
  }, [toast])

  async function saveMany(itemNos, collected) {
    const { changed } = await api(`/playthroughs/${playthroughId}/items`, { method: 'PUT', body: { itemNos, collected } })
    return changed
  }

  async function markLocation(loc, items, collected) {
    const itemNos = items.filter((i) => i.collected !== collected).map((i) => i.itemNo)
    if (itemNos.length === 0) return
    setManyCollected(itemNos, collected) // show it right away
    setError(null)
    try {
      const changed = await saveMany(itemNos, collected)
      const verb = collected ? 'Checked' : 'Unchecked'
      setToast({
        text: `${verb} ${changed.length} ${changed.length === 1 ? 'item' : 'items'} in ${loc.name}`,
        undo: async () => {
          setToast(null)
          setManyCollected(changed, !collected)
          try {
            await saveMany(changed, !collected)
          } catch (err) {
            setManyCollected(changed, collected)
            setError(`Couldn't undo: ${err.message}`)
          }
        },
      })
    } catch (err) {
      setManyCollected(itemNos, !collected) // saving failed → put the checkboxes back
      if (err.status === 401) onAuthError()
      else setError(`Couldn't save ${loc.name}: ${err.message}`)
    }
  }

  async function toggle(item) {
    const next = !item.collected
    setCollected(item.itemNo, next) // update the screen right away ("optimistic update")
    setError(null)
    try {
      await api(`/playthroughs/${playthroughId}/items/${item.itemNo}/collect`, { method: next ? 'POST' : 'DELETE' })
    } catch (err) {
      setCollected(item.itemNo, !next) // saving failed → put the checkbox back
      if (err.status === 401) onAuthError()
      else setError(`Couldn't save "${item.name}": ${err.message}`)
    }
  }

  // Open this game's stats, showing the save that's open here
  function viewStats() {
    writeStatsPicks({ ...readStatsPicks(), [gameId]: playthroughId })
    onOpenStats(gameId)
  }

  // Save management (SaveBar shows any error these throw)
  function switchSave(id) {
    setData(null)
    setPlaythroughId(id)
  }
  async function createSave(name) {
    const created = await api(`/games/${gameId}/playthroughs`, { method: 'POST', body: { name } })
    setPlaythroughs((prev) => [created, ...prev])
    switchSave(created.id)
  }
  async function renameSave(id, name) {
    const renamed = await api(`/playthroughs/${id}`, { method: 'PATCH', body: { name } })
    setPlaythroughs((prev) => prev.map((p) => (p.id === id ? { ...p, name: renamed.name } : p)))
  }
  async function deleteSave(id) {
    await api(`/playthroughs/${id}`, { method: 'DELETE' })
    setData(null)
    await loadPlaythroughs(null) // reload: shows the next most recent save, or a fresh "Main"
  }

  if (!data || !playthroughs) {
    return (
      <section>
        <button className="link back" onClick={onBack}>← All games</button>
        {error ? <p className="error">{error}</p> : <p className="muted">Loading checklist…</p>}
      </section>
    )
  }

  // Counters per item type, e.g. Heart Piece 12 / 36 (calculated, never stored)
  const allItems = data.locations.flatMap((loc) => loc.items)
  const counts = {}
  for (const item of allItems) {
    counts[item.type] ??= { collected: 0, total: 0 }
    counts[item.type].total += 1
    if (item.collected) counts[item.type].collected += 1
  }
  const collectedTotal = allItems.filter((i) => i.collected).length
  const types = Object.keys(counts).sort((a, b) => typeRank(a) - typeRank(b))

  // The list only shows items that pass the filters; locations with nothing left are hidden.
  const q = query.trim().toLowerCase()
  // Hints are only searched when they're shown, so a search can't spoil where something is
  const matches = (item, loc) =>
    !q || [item.name, hintMode === 'show' ? item.hint ?? '' : '', loc.name].some((text) => text.toLowerCase().includes(q))
  const shows = (item, loc) =>
    (typeFilter === 'All' || item.type === typeFilter) && !(hideCollected && item.collected) && matches(item, loc)
  const visibleLocations = data.locations
    .map((loc) => ({ ...loc, shown: loc.items.filter((item) => shows(item, loc)) }))
    .filter((loc) => loc.shown.length > 0)
  const shownCount = visibleLocations.reduce((n, loc) => n + loc.shown.length, 0)
  // Searching opens the matching locations so the results are visible.
  // The Type filter and "Hide collected" leave the dropdowns as they are.
  const filtering = q !== ''

  return (
    <section>
      <div className="checklist-nav">
        <button className="link back" onClick={onBack}>← All games</button>
        <button className="link" onClick={viewStats}>View stats →</button>
      </div>
      <div className="game-header">
        <div>
          <p className="eyebrow">{data.game.console} · {data.game.release_year}</p>
          <h1 className="page-title">{data.game.title}</h1>
        </div>
        <ProgressRing value={collectedTotal} total={allItems.length} size={80} stroke={7} />
      </div>
      <SaveBar
        playthroughs={playthroughs}
        currentId={playthroughId}
        total={allItems.length}
        onSwitch={switchSave}
        onCreate={createSave}
        onRename={renameSave}
        onDelete={(id) => deleteSave(id).catch((err) => { handleError(err); throw err })}
      />
      <div className="view-row">
        <div className="mode-toggle" role="group" aria-label="View">
          <button className={mode === 'list' ? 'active' : ''} aria-pressed={mode === 'list'} onClick={() => setMode('list')}>
            Full list
          </button>
          <button className={mode === 'next' ? 'active' : ''} aria-pressed={mode === 'next'} onClick={() => setMode('next')}>
            Show next item
          </button>
        </div>
        <label className="hint-mode">
          Hints{' '}
          <select value={hintMode} onChange={(e) => changeHintMode(e.target.value)}>
            <option value="show">Show</option>
            <option value="tap">Tap to reveal</option>
            <option value="off">Off (no spoilers)</option>
          </select>
        </label>
      </div>
      {error && <p className="error">{error}</p>}

      <div className="checklist-layout">
        {mode === 'next' ? (
          // key: switching saves starts "Show next item" fresh (clears skips and Undo)
          <NextItem key={playthroughId} locations={data.locations} onToggle={toggle} hintMode={hintMode} />
        ) : (
        <div className="locations">
          <div className="filters">
            <input
              type="search"
              className="search"
              placeholder={hintMode === 'show' ? 'Search items, hints or places' : 'Search items or places'}
              aria-label="Search items"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <label>
              Type{' '}
              <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
                <option value="All">All types</option>
                {types.map((t) => (
                  <option key={t} value={t}>{t} ({counts[t].collected}/{counts[t].total})</option>
                ))}
              </select>
            </label>
            <label className="check">
              <input type="checkbox" checked={hideCollected} onChange={(e) => setHideCollected(e.target.checked)} />
              Hide collected
            </label>
          </div>
          {q && visibleLocations.length > 0 && (
            <p className="muted result-count">{shownCount} {shownCount === 1 ? 'item' : 'items'} match “{query.trim()}”</p>
          )}
          {visibleLocations.length === 0 && (
            <p className="muted">
              {q ? `No items match “${query.trim()}”.` : hideCollected ? 'Everything here is collected!' : 'No items match.'}
            </p>
          )}
          {visibleLocations.map((loc) => {
            // Counts follow the Type filter (but not "Hide collected", so you still see 3 / 5).
            const inType = loc.items.filter((i) => typeFilter === 'All' || i.type === typeFilter)
            const done = inType.filter((i) => i.collected).length
            const complete = done === inType.length
            return (
              // <details> is a built-in collapsible "dropdown" section; open it while searching
              <details key={loc.locationNo} open={filtering || undefined} className={complete ? 'panel location complete' : 'panel location'}>
                <summary>
                  <span className="chevron" aria-hidden="true">›</span>
                  <span className="location-name">{loc.name}</span>
                  <span className="mini-bar" aria-hidden="true">
                    <span style={{ width: `${(done / inType.length) * 100}%` }} />
                  </span>
                  <span className="count">{done} / {inType.length}</span>
                </summary>
                <div className="location-actions">
                  {complete ? (
                    <button className="link" onClick={() => markLocation(loc, inType, false)}>Uncheck all</button>
                  ) : (
                    <button className="link" onClick={() => markLocation(loc, inType, true)}>
                      Check all ({inType.length - done} left)
                    </button>
                  )}
                </div>
                <ul>
                  {loc.shown.map((item) => (
                    <li key={item.itemNo}>
                      <label className={item.collected ? 'item collected' : 'item'}>
                        <input type="checkbox" checked={item.collected} onChange={() => toggle(item)} />
                        <span className="box" aria-hidden="true" />
                        <span className="item-text">
                          <span className="item-name">{item.name}</span>
                          <Hint hint={item.hint} mode={hintMode} revealed={revealed.has(item.itemNo)} onReveal={() => reveal(item.itemNo)} />
                        </span>
                        <span className={`type-tag ${typeClass(item.type)}`}><TypeIcon type={item.type} size={12} /><span className="type-name">{item.type}</span></span>
                      </label>
                    </li>
                  ))}
                </ul>
              </details>
            )
          })}
        </div>
        )}

        <aside className="panel progress">
          <h2>Progress</h2>
          {Object.entries(counts)
            .sort(([a], [b]) => typeRank(a) - typeRank(b))
            .map(([type, c]) => (
              <div key={type} className={`progress-row ${typeClass(type)}`}>
                <div className="progress-label">
                  <span className="progress-name"><TypeIcon type={type} />{type}</span>
                  <span className="num">{c.collected} / {c.total}</span>
                </div>
                <span className="bar"><span style={{ width: `${(c.collected / c.total) * 100}%` }} /></span>
              </div>
            ))}
          <div className="progress-row overall">
            <div className="progress-label">
              <span>Overall</span>
              <span className="num">{collectedTotal} / {allItems.length}</span>
            </div>
            <span className="bar"><span style={{ width: `${(collectedTotal / allItems.length) * 100}%` }} /></span>
          </div>
        </aside>
      </div>

      {toast && (
        <div className="toast" role="status">
          <span>{toast.text}</span>
          <button className="link" onClick={toast.undo}>Undo</button>
          <button className="link toast-close" onClick={() => setToast(null)} aria-label="Dismiss">✕</button>
        </div>
      )}
    </section>
  )
}

export default Checklist
