import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from './api'
import { typeRank, typeClass } from './types'
import TypeIcon from './TypeIcon'
import { writeSave, readStatsPicks, writeStatsPicks } from './savePrefs'

const pct = (n, total) => (total ? Math.round((n / total) * 100) : 0)
const timeZone = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone } catch { return 'UTC' } })()

// "2026-12-06" -> "Dec 6"   (the date is already the user's local day)
const shortDate = (day) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' })

// "3 hours ago", "yesterday"...
const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' })
function timeAgo(iso) {
  const seconds = (new Date(iso) - Date.now()) / 1000
  const steps = [['day', 86400], ['hour', 3600], ['minute', 60]]
  for (const [unit, size] of steps) if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit)
  return 'just now'
}

function Stats({ initialGame = null, onOpenGame, onAuthError }) {
  const [picks, setPicks] = useState(readStatsPicks)
  const [game, setGame] = useState(initialGame) // null = all games, or one game id
  const [gameList, setGameList] = useState([]) // every game, for the tabs
  const [stats, setStats] = useState(null)
  const [error, setError] = useState(null)

  const load = useCallback(() => {
    const ids = Object.values(picks).join(',')
    const gameQuery = game ? `&game=${game}` : ''
    api(`/stats?playthroughs=${ids}${gameQuery}&tz=${encodeURIComponent(timeZone)}`)
      .then(setStats)
      .catch((err) => (err.status === 401 ? onAuthError() : setError(err.message)))
  }, [picks, game, onAuthError])
  useEffect(load, [load])

  // On wide screens the right column (Almost done + Recently collected) ends where the
  // By type panel ends; Recently collected takes the leftover space and scrolls if needed.
  const typeCard = useRef(null)
  const [typeHeight, setTypeHeight] = useState(null)
  const [wide, setWide] = useState(() => window.matchMedia('(min-width: 761px)').matches)
  useEffect(() => {
    const query = window.matchMedia('(min-width: 761px)')
    const onChange = () => setWide(query.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])
  useEffect(() => {
    const el = typeCard.current
    if (!el) return
    const observer = new ResizeObserver(() => setTypeHeight(el.offsetHeight))
    observer.observe(el)
    return () => observer.disconnect()
  }, [stats])

  // Every game for the tabs, even when the page opens on a single game
  useEffect(() => {
    api('/games').then(setGameList).catch(() => {})
  }, [])

  function pickSave(gameId, playthroughId) {
    const next = { ...picks, [gameId]: playthroughId }
    setPicks(next)
    writeStatsPicks(next)
  }

  // Jump to a game's checklist, showing the same save the stats are using
  function open(gameId, playthroughId) {
    if (playthroughId) writeSave(gameId, playthroughId)
    onOpenGame(gameId)
  }

  if (error) return <p className="error">{error}</p>
  if (!stats) return <p className="muted">Loading stats…</p>

  const { overview, games, byType, almostDone, activity, recent } = stats
  const started = games.some((g) => g.collected > 0)
  const one = stats.game !== null // showing a single game
  const tabs = gameList.length ? gameList : games

  return (
    <section className="stats">
      <p className="eyebrow">Your adventures</p>
      <h1 className="page-title">Stats</h1>

      {/* ---- All games, or just one ---- */}
      <div className="mode-toggle stats-tabs" role="group" aria-label="Show stats for">
        <button className={!game ? 'active' : ''} aria-pressed={!game} onClick={() => setGame(null)}>
          <span className="tab-long">All games</span>
          <span className="tab-short" aria-hidden="true">All</span>
        </button>
        {tabs.map((g) => (
          <button key={g.id} className={game === g.id ? 'active' : ''} aria-pressed={game === g.id} onClick={() => setGame(g.id)}>
            <span className="tab-long">{g.title}</span>
            <span className="tab-short" aria-hidden="true">{g.short_name}</span>
          </button>
        ))}
      </div>

      {/* ---- Overview ---- */}
      <div className="stat-tiles">
        <div className="panel stat-tile">
          <span className="stat-label">Items collected</span>
          <span className="stat-value">{overview.collected}</span>
          <span className="stat-sub">of {overview.total} · {pct(overview.collected, overview.total)}%</span>
        </div>
        {one ? (
          <div className="panel stat-tile">
            <span className="stat-label">Locations done</span>
            <span className="stat-value">{overview.locationsComplete}</span>
            <span className="stat-sub">of {overview.locationsTotal}</span>
          </div>
        ) : (
          <div className="panel stat-tile">
            <span className="stat-label">Games at 100%</span>
            <span className="stat-value">{overview.gamesComplete}</span>
            <span className="stat-sub">of {games.length}</span>
          </div>
        )}
        <div className="panel stat-tile">
          <span className="stat-label">This week</span>
          <span className="stat-value">{overview.thisWeek}</span>
          <span className="stat-sub">items checked</span>
        </div>
        <div className="panel stat-tile">
          <span className="stat-label">Streak</span>
          <span className="stat-value">{activity.streak}</span>
          <span className="stat-sub">{activity.streak === 1 ? 'day' : 'days'} in a row</span>
        </div>
      </div>

      {/* ---- Per game, with a save picker ---- */}
      <h2 className="stats-heading">{one ? 'Progress' : 'Games'}</h2>
      <div className={one ? 'stats-games one' : 'stats-games'}>
        {games.map((g) => (
          <div key={g.id} className="panel stats-game">
            <div className="stats-game-top">
              <button className="link stats-game-title" onClick={() => open(g.id, g.playthrough_id)}>{g.title}</button>
              <span className="num">{g.collected} / {g.total} · {pct(g.collected, g.total)}%</span>
            </div>
            <span className="bar" aria-hidden="true"><span style={{ width: `${pct(g.collected, g.total)}%` }} /></span>
            {g.saves.length === 0 ? (
              <span className="muted small">Not started yet</span>
            ) : g.saves.length === 1 ? (
              <span className="muted small">Save: {g.saves[0].name}</span>
            ) : (
              <label className="muted small stats-save-pick">
                Save{' '}
                <select value={g.playthrough_id ?? ''} onChange={(e) => pickSave(g.id, Number(e.target.value))}>
                  {g.saves.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} ({p.collected}/{g.total})</option>
                  ))}
                </select>
              </label>
            )}
          </div>
        ))}
      </div>

      <div className="stats-columns">
        {/* ---- By type, across all games ---- */}
        <div className="panel stats-card" ref={typeCard}>
          <h2>{one ? 'By type' : 'By type, all games'}</h2>
          {[...byType]
            .sort((a, b) => typeRank(a.type) - typeRank(b.type))
            .map((t) => (
              <div key={t.type} className={`progress-row ${typeClass(t.type)}`}>
                <div className="progress-label">
                  <span className="progress-name"><TypeIcon type={t.type} />{t.type}</span>
                  <span className="num">{t.collected} / {t.total}</span>
                </div>
                <span className="bar" aria-hidden="true"><span style={{ width: `${pct(t.collected, t.total)}%` }} /></span>
              </div>
            ))}
        </div>

        <div className="stats-stack" style={wide && typeHeight ? { height: typeHeight } : undefined}>
          {/* ---- Almost done ---- */}
          <div className="panel stats-card">
            <h2>Almost done</h2>
            {almostDone.length === 0 ? (
              <p className="muted small">
                {started ? 'No location is down to its last one or two items yet.' : 'Check off some items and the places you’re close to finishing show up here.'}
              </p>
            ) : (
              <ul className="almost-list">
                {almostDone.map((a) => (
                  <li key={`${a.game_id}-${a.location}`}>
                    <button className="link almost-place" onClick={() => open(a.game_id, a.playthrough_id)}>
                      {a.location} {!one && <span className="muted small">· {a.short_name}</span>}
                    </button>
                    <span className="almost-left">{a.remaining} left</span>
                    <span className="muted small almost-missing">{a.missing.join(', ')}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* ---- Recently collected ---- */}
          <div className="panel stats-card recent-card">
            <h2>Recently collected</h2>
            {recent.length === 0 ? (
              <p className="muted small">Nothing yet.</p>
            ) : (
              <ul className="recent-list" tabIndex={0} aria-label="Recently collected items">
                {recent.map((r, i) => (
                  <li key={i}>
                    <span className={`recent-icon ${typeClass(r.type)}`}><TypeIcon type={r.type} /></span>
                    <span className="recent-name">{r.name}</span>
                    <span className="muted small">{one ? '' : `${r.short_name} · `}{r.save} · {timeAgo(r.collected_at)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* ---- Activity: items checked per day ---- */}
      <ActivityChart days={activity.days} />
    </section>
  )
}

// A 30-day bar chart (one series, so no legend: the heading names it).
// Hover or focus a bar for its exact count; a table version is underneath.
function ActivityChart({ days }) {
  const [active, setActive] = useState(null)
  const max = Math.max(...days.map((d) => d.count), 1)
  const total = days.reduce((n, d) => n + d.count, 0)
  const shown = active // index of the hovered/tapped bar, or null

  return (
    <div className="panel stats-card activity">
      <div className="activity-head">
        <h2>Items checked per day</h2>
        <span className="muted small">Last 30 days · {total} total</span>
      </div>
      <div className="activity-tooltip" aria-live="polite">
        {shown !== null ? (
          <><strong>{days[shown].count}</strong> {days[shown].count === 1 ? 'item' : 'items'} on {shortDate(days[shown].day)}</>
        ) : (
          <span className="muted">Hover or tap a bar</span>
        )}
      </div>
      <div className="activity-chart" role="img" aria-label={`Items checked per day for the last 30 days, ${total} in total, most in one day ${max}`}>
        <span className="activity-max muted small" aria-hidden="true">{max}</span>
        {days.map((d, i) => (
          <span
            key={d.day}
            className={`activity-col${shown === i ? ' active' : ''}`}
            onMouseEnter={() => setActive(i)}
            onMouseLeave={() => setActive(null)}
            onClick={() => setActive(i)}
          >
            {d.count > 0 && <span className="activity-bar" style={{ height: `${(d.count / max) * 100}%` }} />}
          </span>
        ))}
      </div>
      <div className="activity-axis muted small" aria-hidden="true">
        <span>{shortDate(days[0].day)}</span>
        <span>{shortDate(days[15].day)}</span>
        <span>Today</span>
      </div>
      <details className="activity-table">
        <summary>Show as a table</summary>
        <table>
          <thead><tr><th scope="col">Day</th><th scope="col">Items checked</th></tr></thead>
          <tbody>
            {days.filter((d) => d.count > 0).map((d) => (
              <tr key={d.day}><td>{shortDate(d.day)}</td><td>{d.count}</td></tr>
            ))}
            {total === 0 && <tr><td colSpan={2}>No items checked in the last 30 days.</td></tr>}
          </tbody>
        </table>
      </details>
    </div>
  )
}

export default Stats
