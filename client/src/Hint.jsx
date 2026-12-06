// One item's hint, following the hint mode:
//   'show' = visible, 'tap' = a "Show hint" button until tapped, 'off' = nothing (no spoilers)
function Hint({ hint, mode, revealed, onReveal, className = 'hint' }) {
  if (!hint || mode === 'off') return null
  if (mode === 'tap' && !revealed) {
    return (
      <button
        type="button"
        className="link reveal-hint"
        // The hint sits inside the checkbox's <label>: stop the tap from also checking the item
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); onReveal() }}
      >
        Show hint
      </button>
    )
  }
  return <span className={className}>{hint}</span>
}

export default Hint
