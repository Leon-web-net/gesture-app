import { useRef, useState } from 'react'
import { useCamera } from '../hooks/useCamera'
import { useGestureLoop } from '../hooks/useGestureLoop'
import { useGestureGame } from '../hooks/useGestureGame'
import { syncCanvasToSource } from '../lib/drawing'
import { ROUND_SECONDS } from '../lib/game'
import { CameraStatusOverlay } from './CameraStatusOverlay'
import { FpsControl } from './FpsControl'

interface GameModeProps {
  cameraEnabled: boolean
  onCameraEnabledChange: (enabled: boolean) => void
}

export function GameMode({ cameraEnabled, onCameraEnabledChange }: GameModeProps) {
  const { videoRef, status, errorMessage, retry } = useCamera(cameraEnabled)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [targetFps, setTargetFps] = useState(20)
  const [measuredFps, setMeasuredFps] = useState(0)
  const { status: gameStatus, target, streak, best, timeLeft, start, pushHands } = useGestureGame()

  const { modelReady, modelError } = useGestureLoop({
    videoRef,
    canvasRef,
    active: status === 'active',
    targetFps,
    onFrame: pushHands,
    onFps: setMeasuredFps,
  })

  function handleLoadedMetadata(e: React.SyntheticEvent<HTMLVideoElement>) {
    const canvas = canvasRef.current
    if (!canvas) return
    syncCanvasToSource(canvas, e.currentTarget.videoWidth, e.currentTarget.videoHeight)
  }

  const ready = status === 'active' && modelReady
  const timeFraction = Math.max(0, Math.min(1, timeLeft / ROUND_SECONDS))

  return (
    <>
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

      <aside className="panel game-panel">
        {gameStatus === 'idle' && (
          <div className="game-hud">
            <h2>Gesture Match</h2>
            <p className="game-copy">
              Match each gesture shown before the timer runs out.
            </p>
            <p className="game-best">Best streak · {best}</p>
            <button type="button" className="game-btn" onClick={start} disabled={!ready}>
              {ready ? 'Start game' : cameraEnabled ? 'Preparing camera…' : 'Camera is off'}
            </button>
          </div>
        )}

        {gameStatus === 'playing' && target && (
          <div className="game-hud">
            <div className="game-stats">
              <div>
                <span className="stat-label">Streak</span>
                <span className="stat-value">{streak}</span>
              </div>
              <div>
                <span className="stat-label">Best</span>
                <span className="stat-value">{best}</span>
              </div>
            </div>

            <div className="game-prompt" key={target.id}>
              {target.image ? (
                <img src={target.image} alt="" className="prompt-img" />
              ) : (
                <div className="prompt-nohands" aria-hidden="true">
                  🚫
                </div>
              )}
              <div className="prompt-label">{target.label}</div>
              <div className="prompt-hint">
                {target.id === 'NoHands' ? 'Clear both hands from the frame' : 'Hold the gesture to score'}
              </div>
            </div>

            <div className={`game-timer${timeLeft <= 1.5 ? ' low' : ''}`}>
              <div className="game-timer-fill" style={{ width: `${timeFraction * 100}%` }} />
            </div>
          </div>
        )}

        {gameStatus === 'over' && (
          <div className="game-hud">
            <h2>Game over</h2>
            <p className="game-final">
              You matched <strong>{streak}</strong> in a row.
            </p>
            <p className="game-best">Best streak · {best}</p>
            <button type="button" className="game-btn" onClick={start} disabled={!ready}>
              Play again
            </button>
          </div>
        )}

        <div className="panel-section">
          <FpsControl targetFps={targetFps} onChange={setTargetFps} measuredFps={measuredFps} />
        </div>
      </aside>
    </>
  )
}
