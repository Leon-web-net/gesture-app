import type { CameraStatus } from '../hooks/useCamera'

interface CameraStatusOverlayProps {
  status: CameraStatus
  errorMessage: string
  retry: () => void
  modelReady: boolean
  modelError: string
}

// The dark overlay shown over the viewport while the camera or model isn't
// ready yet, or when access failed. Shared by the live view and the game.
export function CameraStatusOverlay({
  status,
  errorMessage,
  retry,
  modelReady,
  modelError,
}: CameraStatusOverlayProps) {
  const show = status !== 'active' || !modelReady || !!modelError
  if (!show) return null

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
