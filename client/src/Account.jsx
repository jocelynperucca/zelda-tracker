import { useState } from 'react'
import { api, setToken } from './api'
import PasswordInput from './PasswordInput'

// Account page: shows who you're logged in as and lets you change your password.
function Account({ user, onBack, onAuthError }) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState(null)
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)
  const [signOutMsg, setSignOutMsg] = useState(null) // { ok, text }

  // Every other device is signed out; this one gets a fresh token so it stays logged in
  async function signOutOthers() {
    setSignOutMsg(null)
    try {
      const data = await api('/auth/sign-out-others', { method: 'POST' })
      setToken(data.token)
      setSignOutMsg({ ok: true, text: 'Signed out of all your other devices. This one stays logged in.' })
    } catch (err) {
      if (err.status === 401) onAuthError()
      else setSignOutMsg({ ok: false, text: err.message })
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    setDone(false)
    if (next !== confirm) return setError("The new passwords don't match")
    setBusy(true)
    try {
      const data = await api('/auth/change-password', { method: 'POST', body: { currentPassword: current, newPassword: next } })
      setToken(data.token) // other devices are now signed out; keep this one logged in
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
          {done && (
            <p className="success" role="status">
              Password changed. Your other devices were signed out; log in there with the new password.
            </p>
          )}

          <button type="submit" className="primary" disabled={busy}>
            {busy ? 'Saving…' : 'Change password'}
          </button>
        </form>
      </div>

      <div className="panel account-card">
        <h2>Other devices</h2>
        <p className="muted">
          Logged in on a phone you lost or a shared computer? Sign them all out. You'll stay logged in here.
        </p>
        <button type="button" className="secondary" onClick={signOutOthers}>Sign out other devices</button>
        {signOutMsg && (
          <p className={signOutMsg.ok ? 'success' : 'error'} role="status">{signOutMsg.text}</p>
        )}
      </div>
    </section>
  )
}

export default Account
