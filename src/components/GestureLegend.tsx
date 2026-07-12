import { TARGETS } from '../lib/game'

// A small reference strip of every recognized hand sign (the ones with an SVG),
// so it's clear which gestures the app can detect.
export function GestureLegend() {
  const signs = TARGETS.filter((target) => target.image)

  return (
    <div className="gesture-legend" aria-label="Recognized hand signs">
      {signs.map((sign) => (
        <div className="legend-item" key={sign.id}>
          <img src={sign.image ?? ''} alt="" className="legend-img" />
          <span className="legend-name">{sign.label}</span>
        </div>
      ))}
    </div>
  )
}
