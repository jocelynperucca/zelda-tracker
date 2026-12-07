import { useState } from 'react'
import { api } from './api'
import PasswordInput from './PasswordInput'

// Account page: shows who you're logged in as and lets you change your password.
function Account({ user, onBack, onAuthError }) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState(null)
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    setDone(false)
    if (next !== confirm) return setError("The new passwords don't match")
    setBusy(true)
    try {
      await api('/auth/change-password', { method: 'POST', body: { currentPassword: current, newPassword: next } })
      setDone(true)
      setCurrent('')
      setNext('')
      setConfirm('')
    } catch (err) {
      if (err.status === 401) onAuthError() // the login itself expired
      else setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="account">
      <button className="link back" onClick={onBack}>← All games</button>
      <p className="eyebrow">Account</p>
      <h1 className="page-title">{user.username}</h1>

      <div className="panel account-card">
        <h2>Change password</h2>
        <form onSubmit={handleSubmit}>
          <label>
            Current password
            <PasswordInput value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" required />
          </label>
          <label>
            New password
            <PasswordInput value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" minLength={8} required />
          </label>
          <label>
            Confirm new password
            <PasswordInput value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" minLength={8} required />
          </label>
          <p className="muted small">At least 8 characters.</p>

          {error && <p className="error">{error}</p>}
          {done && <p className="success" role="status">Password changed. Use the new one next time you log in.</p>}

          <button type="submit" className="primary" disabled={busy}>
            {busy ? 'Saving…' : 'Change password'}
          </button>
        </form>
      </div>
    </section>
  )
}

export default Account
