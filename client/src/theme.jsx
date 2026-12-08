import { useEffect, useState } from 'react'

// Light or dark mode. index.html sets data-theme on <html> before the page
// draws (so there's no flash of the wrong colors); this keeps it in sync.
// Until you pick one, the app follows your device's setting.
const KEY = 'theme'
const systemTheme = () => (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark')

function savedTheme() {
  try {
    const t = localStorage.getItem(KEY)
    return t === 'light' || t === 'dark' ? t : null
  } catch {
    return null // storage blocked (e.g. private mode): just follow the device
  }
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme
  // The browser's own UI color (address bar on phones) matches the page.
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#f3eddd' : '#0e1a16')
}

export function useTheme() {
  const [theme, setThemeState] = useState(() => savedTheme() ?? systemTheme())

  useEffect(() => { applyTheme(theme) }, [theme])

  // While you haven't chosen, follow the device if it switches (e.g. at sunset).
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: light)')
    const onChange = () => { if (!savedTheme()) setThemeState(systemTheme()) }
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  function toggleTheme() {
    const next = theme === 'light' ? 'dark' : 'light'
    try { localStorage.setItem(KEY, next) } catch { /* not saved, still switches */ }
    setThemeState(next)
  }

  return [theme, toggleTheme]
}

// A sun (switch to light) or moon (switch to dark) button.
export function ThemeToggle({ theme, onToggle }) {
  const next = theme === 'light' ? 'dark' : 'light'
  return (
    <button className="theme-toggle" onClick={onToggle} aria-label={`Switch to ${next} mode`} title={`Switch to ${next} mode`}>
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
        {next === 'light' ? (
          <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <circle cx="8" cy="8" r="3" fill="currentColor" />
            <path d="M8 1v1.5M8 13.5V15M1 8h1.5M13.5 8H15M3 3l1.1 1.1M11.9 11.9L13 13M3 13l1.1-1.1M11.9 4.1L13 3" />
          </g>
        ) : (
          <path d="M13.5 10.2A6 6 0 0 1 5.8 2.5a6 6 0 1 0 7.7 7.7z" fill="currentColor" />
        )}
      </svg>
    </button>
  )
}
