import { useCallback, useRef } from 'react'
import type { HandGesture } from '../lib/recognizer'
import { syncCanvasToSource } from '../lib/drawing'
import { useCamera } from '../hooks/useCamera'
import { useGestureLoop } from '../hooks/useGestureLoop'
import { CameraStatusOverlay } from './CameraStatusOverlay'

interface CameraViewProps {
  onHands: (hands: HandGesture[]) => void
  targetFps: number
  onFps: (fps: number) => void
  cameraEnabled: boolean
  onCameraEnabledChange: (enabled: boolean) => void
}

export function CameraView({
  onHands,
  targetFps,
  onFps,
  cameraEnabled,
  onCameraEnabledChange,
}: CameraViewProps) {
  const { videoRef, status, errorMessage, retry } = useCamera(cameraEnabled)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const lastSigRef = useRef('')

  // Dedupe per-frame output so the app only re-renders when the readout would
  // actually change (label/handedness, or score by ~2%), not every frame.
  const handleFrame = useCallback(
    (hands: HandGesture[]) => {
      const sig = hands.map((h) => `${h.handedness}:${h.label}:${Math.round(h.score * 50)}`).join('|')
      if (sig !== lastSigRef.current) {
        lastSigRef.current = sig
        onHands(hands)
      }
    },
    [onHands],
  )

  const { modelReady, modelError } = useGestureLoop({
    videoRef,
    canvasRef,
    active: status === 'active',
    targetFps,
    onFrame: handleFrame,
    onFps,
  })

  function handleLoadedMetadata(e: React.SyntheticEvent<HTMLVideoElement>) {
    const canvas = canvasRef.current
    if (!canvas) return
    syncCanvasToSource(canvas, e.currentTarget.videoWidth, e.currentTarget.videoHeight)
  }

  return (
    <div className="viewport mirrored">
      <video ref={videoRef} className="feed" onLoadedMetadata={handleLoadedMetadata} playsInline muted />
      <canvas ref={canvasRef} className="overlay" />
      <CameraStatusOverlay
        status={status}
        errorMessage={errorMessage}
        retry={retry}
        modelReady={modelReady}
        modelError={modelError}
        onEnable={() => onCameraEnabledChange(true)}
      />
    </div>
  )
}
