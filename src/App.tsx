import { useCallback, useState } from 'react'
import { ModeToggle, type Mode } from './components/ModeToggle'
import { CameraView } from './components/CameraView'
import { CameraToggle } from './components/CameraToggle'
import { UploadView } from './components/UploadView'
import { GameMode } from './components/GameMode'
import { GestureLegend } from './components/GestureLegend'
import { GestureResult } from './components/GestureResult'
import { HandsBreakdown } from './components/HandsBreakdown'
import { FpsControl } from './components/FpsControl'
import { topGesture, type HandGesture } from './lib/recognizer'
import './App.css'

// TODO: replace with the real personal-site URL once it exists.
const PERSONAL_SITE_URL = '#'

function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 30 30" role="img" aria-label="Gesture Recognition logo">
      <rect className="mark-bg" width="30" height="30" rx="8" />
      <path className="mark-line" d="M10 11 L20 9 M10 11 L13 21 M20 9 L21 20 M13 21 L21 20" />
      <g className="mark-dot">
        <circle cx="10" cy="11" r="2.2" />
        <circle cx="20" cy="9" r="2.2" />
        <circle cx="13" cy="21" r="2.2" />
        <circle cx="21" cy="20" r="2.2" />
      </g>
    </svg>
  )
}

function App() {
  const [mode, setMode] = useState<Mode>('webcam')
  const [hands, setHands] = useState<HandGesture[]>([])
  const [targetFps, setTargetFps] = useState(15)
  const [measuredFps, setMeasuredFps] = useState(0)
  const [cameraEnabled, setCameraEnabled] = useState(true)

  const handleCameraEnabledChange = useCallback((next: boolean) => {
    if (!next) {
      setHands([])
      setMeasuredFps(0)
    }
    setCameraEnabled(next)
  }, [])

  const handleModeChange = useCallback((next: Mode) => {
    setHands([])
    setMeasuredFps(0)
    setMode(next)
  }, [])

  const top = topGesture(hands)

  return (
    <div className="page">
      <header className="site-header">
        <div className="brand">
          <BrandMark />
          <div>
            <h1>Gesture Recognition</h1>
            <p className="tagline">Real-time hand gesture detection</p>
          </div>
        </div>
        <nav className="site-nav">
          <a className="nav-link" href={PERSONAL_SITE_URL} target="_blank" rel="noreferrer">
            Personal site&nbsp;↗
          </a>
        </nav>
      </header>

      <div className="toolbar">
        <ModeToggle mode={mode} onChange={handleModeChange} />
        {mode !== 'upload' && (
          <CameraToggle enabled={cameraEnabled} onChange={handleCameraEnabledChange} />
        )}
      </div>

     

      <main className="stage">
        {mode === 'game' ? (
          <GameMode cameraEnabled={cameraEnabled} onCameraEnabledChange={handleCameraEnabledChange} />
        ) : (
          <>
            {mode === 'webcam' ? (
              <CameraView
                onHands={setHands}
                targetFps={targetFps}
                onFps={setMeasuredFps}
                cameraEnabled={cameraEnabled}
                onCameraEnabledChange={handleCameraEnabledChange}
              />
            ) : (
              <UploadView onHands={setHands} />
            )}

            <aside className="panel">
              <GestureResult label={top.label} score={top.score} />
              <HandsBreakdown hands={hands} />
              {mode === 'webcam' && (
                <div className="panel-section">
                  <FpsControl targetFps={targetFps} onChange={setTargetFps} measuredFps={measuredFps} />
                </div>
              )}
            </aside>
          </>
        )}
      </main>

       <GestureLegend />

      <footer className="site-footer">
        <span>Built with MediaPipe Tasks · inference runs on device</span>
        {/* <a href={PERSONAL_SITE_URL} target="_blank" rel="noreferrer">
          Personal site&nbsp;↗
        </a> */}
      </footer>
    </div>
  )
}

export default App
