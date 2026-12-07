import { useState } from 'react'

// A password box with a Show / Hide button, so you can check what you typed.
// Any extra props (value, onChange, autoComplete, minLength, required…) go to the <input>.
function PasswordInput(props) {
  const [visible, setVisible] = useState(false)
  return (
    <span className="password-field">
      <input {...props} type={visible ? 'text' : 'password'} />
      <button
        type="button" // not "submit": clicking it must not send the form
        className="show-password"
        onClick={() => setVisible((v) => !v)}
        aria-pressed={visible}
        aria-label={visible ? 'Hide password' : 'Show password'}
      >
        {visible ? 'Hide' : 'Show'}
      </button>
    </span>
  )
}

export default PasswordInput
