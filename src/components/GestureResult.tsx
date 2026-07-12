interface GestureResultProps {
  label: string | null
  score: number | null
}

export function GestureResult({ label, score }: GestureResultProps) {
  const isGesture = label !== null && label !== 'None'
  const pct = isGesture && score !== null ? Math.round(score * 100) : 0

  let hint: string
  if (label === null) hint = 'Waiting for input…'
  else if (label === 'None') hint = 'No matching gesture'
  else hint = `${pct}% confidence`

  return (
    <div className="gesture-result">
      <span className="label">Gesture</span>
      <span className={`value${isGesture ? '' : ' muted'}`}>{label ?? '—'}</span>
      <div className="confidence-bar">
        <div className="confidence-fill" style={{ width: `${pct}%` }} />
      </div>
      <span className="hint">{hint}</span>
    </div>
  )
}
