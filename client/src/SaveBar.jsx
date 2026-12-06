import { useState } from 'react'

// Pick which save ("playthrough") the checklist shows, and create, rename
// or delete saves. Each save has its own checklist.
function SaveBar({ playthroughs, currentId, total, onSwitch, onCreate, onRename, onDelete }) {
  const [mode, setMode] = useState(null) // null | 'new' | 'rename'
  const [name, setName] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const current = playthroughs.find((p) => p.id === currentId)

  function open(nextMode) {
    setMode(nextMode)
    setName(nextMode === 'rename' ? current.name : '')
    setError(null)
  }

  async function submit(e) {
    e.preventDefault()
    if (!name.trim()) return setError('Give the save a name')
    setBusy(true)
    setError(null)
    try {
      if (mode === 'new') await onCreate(name.trim())
      else await onRename(currentId, name.trim())
      setMode(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    const others = playthroughs.length > 1 ? '' : ' A new empty "Main" save will be made.'
    if (!window.confirm(`Delete the save "${current.name}" and its ${current.collected} checked items?${others}`)) return
    try {
      await onDelete(currentId)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="save-bar">
      <label className="save-pick">
        <span className="eyebrow">Save</span>
        <select value={currentId ?? ''} onChange={(e) => onSwitch(Number(e.target.value))} disabled={mode !== null}>
          {playthroughs.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.collected}/{total})
            </option>
          ))}
        </select>
      </label>

      {mode === null ? (
        <div className="save-actions">
          <button className="link" onClick={() => open('new')}>+ New save</button>
          <button className="link" onClick={() => open('rename')}>Rename</button>
          <button className="link danger" onClick={remove}>Delete</button>
        </div>
      ) : (
        <form className="save-form" onSubmit={submit}>
          <input
            autoFocus
            maxLength={40}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={mode === 'new' ? 'e.g. Randomizer, 100% run' : 'New name'}
            aria-label={mode === 'new' ? 'Name for the new save' : 'New name for this save'}
          />
          <button className="primary small-btn" disabled={busy}>{mode === 'new' ? 'Create' : 'Save'}</button>
          <button type="button" className="link" onClick={() => setMode(null)}>Cancel</button>
        </form>
      )}
      {error && <p className="error small">{error}</p>}
    </div>
  )
}

export default SaveBar
