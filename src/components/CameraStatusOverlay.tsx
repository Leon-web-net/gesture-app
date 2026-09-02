import type { CameraStatus } from '../hooks/useCamera'

interface CameraStatusOverlayProps {
  status: CameraStatus
  errorMessage: string
  retry: () => void
  modelReady: boolean
  modelError: string
  /** When provided, the "camera off" state offers a button to switch it back on. */
  onEnable?: () => void
}

// The dark overlay shown over the viewport while the camera or model isn't
// ready yet, or when access failed. Shared by the live view and the game.
export function CameraStatusOverlay({
  status,
  errorMessage,
  retry,
  modelReady,
  modelError,
  onEnable,
}: CameraStatusOverlayProps) {
  const show = status !== 'active' || !modelReady || !!modelError
  if (!show) return null

  if (status === 'off') {
    return (
      <div className="viewport-overlay">
        <p>Camera is off. No video is captured or processed.</p>
        {onEnable && (
          <button type="button" onClick={onEnable}>
            Turn camera on
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="viewport-overlay">
      {status === 'requesting' && <p>Requesting camera access…</p>}
      {status === 'idle' && <p>Starting camera…</p>}
      {status === 'active' && !modelReady && !modelError && <p>Loading gesture model…</p>}
      {modelError && <p>{modelError}</p>}
      {(status === 'denied' || status === 'error') && (
        <>
          <p>{errorMessage || 'Camera unavailable.'}</p>
          <button type="button" onClick={retry}>
            Try again
          </button>
        </>
      )}
    </div>
  )
}
