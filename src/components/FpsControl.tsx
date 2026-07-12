interface FpsControlProps {
  targetFps: number
  onChange: (fps: number) => void
  measuredFps: number
}

export function FpsControl({ targetFps, onChange, measuredFps }: FpsControlProps) {
  return (
    <div className="fps-control">
      <div className="fps-row">
        <label htmlFor="fps-slider">Target FPS</label>
        <span className="fps-value">{targetFps}</span>
      </div>
      <input
        id="fps-slider"
        type="range"
        min={1}
        max={60}
        step={1}
        value={targetFps}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <div className="fps-row">
        <span className="fps-measured-label">Measured</span>
        <span className="fps-value">{measuredFps} fps</span>
      </div>
    </div>
  )
}
