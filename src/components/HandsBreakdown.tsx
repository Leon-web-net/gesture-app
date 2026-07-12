import type { HandGesture } from '../lib/recognizer'

interface HandsBreakdownProps {
  hands: HandGesture[]
}

export function HandsBreakdown({ hands }: HandsBreakdownProps) {
  if (hands.length === 0) return null

  // Stable row order (Left before Right) so rows don't swap as MediaPipe's
  // internal tracking order changes frame to frame.
  const sorted = [...hands].sort((a, b) => a.handedness.localeCompare(b.handedness))

  return (
    <div className="panel-section">
      <div className="section-title">Detected hands · {hands.length}</div>
      <ul className="hands-list">
        {sorted.map((hand, i) => (
          <li key={`${hand.handedness}-${i}`}>
            <span className="hand-side">{hand.handedness}</span>
            <span className={`hand-gesture${hand.label === 'None' ? ' muted' : ''}`}>{hand.label}</span>
            <span className="hand-score">{Math.round(hand.score * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
