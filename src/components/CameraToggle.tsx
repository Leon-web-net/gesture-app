interface CameraToggleProps {
  enabled: boolean
  onChange: (enabled: boolean) => void
}

// Switch that releases the webcam entirely (tracks stopped, indicator light
// off) rather than just blanking the picture.
export function CameraToggle({ enabled, onChange }: CameraToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      className={`camera-toggle${enabled ? ' on' : ''}`}
      onClick={() => onChange(!enabled)}
    >
      <span className="camera-toggle-track" aria-hidden="true">
        <span className="camera-toggle-thumb" />
      </span>
      Camera {enabled ? 'on' : 'off'}
    </button>
  )
}
