import { useEffect, useRef, useState, type RefObject } from 'react'
import type { GestureRecognizer } from '@mediapipe/tasks-vision'
import { createGestureRecognizer, readHands, type HandGesture } from '../lib/recognizer'
import { drawGestureResult } from '../lib/drawing'

interface UseGestureLoopOptions {
  videoRef: RefObject<HTMLVideoElement | null>
  canvasRef: RefObject<HTMLCanvasElement | null>
  active: boolean
  targetFps: number
  /** Fired once per inference frame with the raw per-hand result. */
  onFrame: (hands: HandGesture[]) => void
  /** Optional smoothed measured FPS. */
  onFps?: (fps: number) => void
}

// Owns the GestureRecognizer plus the throttled requestAnimationFrame loop that
// draws landmarks and reports each frame. Shared by the live view and the game
// so the ML/render plumbing lives in exactly one place.
export function useGestureLoop({
  videoRef,
  canvasRef,
  active,
  targetFps,
  onFrame,
  onFps,
}: UseGestureLoopOptions) {
  const recognizerRef = useRef<GestureRecognizer | null>(null)
  const [modelReady, setModelReady] = useState(false)
  const [modelError, setModelError] = useState('')

  // Callbacks/target held in refs so the loop reads the latest values without
  // tearing down and restarting when they change.
  const targetFpsRef = useRef(targetFps)
  useEffect(() => {
    targetFpsRef.current = targetFps
  }, [targetFps])
  const onFrameRef = useRef(onFrame)
  useEffect(() => {
    onFrameRef.current = onFrame
  }, [onFrame])
  const onFpsRef = useRef(onFps)
  useEffect(() => {
    onFpsRef.current = onFps
  }, [onFps])

  useEffect(() => {
    let cancelled = false
    createGestureRecognizer('VIDEO')
      .then((recognizer) => {
        if (cancelled) {
          recognizer.close()
          return
        }
        recognizerRef.current = recognizer
        setModelReady(true)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setModelError(err instanceof Error ? err.message : 'Failed to load the gesture model.')
      })
    return () => {
      cancelled = true
      recognizerRef.current?.close()
      recognizerRef.current = null
    }
  }, [])

  useEffect(() => {
    const maybeCanvas = canvasRef.current
    const maybeCtx = maybeCanvas?.getContext('2d')
    if (!active || !modelReady || !maybeCanvas || !maybeCtx) return
    const canvas: HTMLCanvasElement = maybeCanvas
    const ctx: CanvasRenderingContext2D = maybeCtx

    let frameId: number
    let lastInferenceTs = 0
    let emaFps = 0
    let lastReportTs = 0

    function loop() {
      frameId = requestAnimationFrame(loop)
      const video = videoRef.current
      const recognizer = recognizerRef.current
      if (!video || !recognizer || video.readyState < 2) return

      const now = performance.now()
      const delta = now - lastInferenceTs
      // Throttle: skip this rAF tick unless enough time has elapsed for the
      // target rate. rAF keeps firing every frame; most ticks do nothing.
      if (delta < 1000 / targetFpsRef.current) return

      const result = recognizer.recognizeForVideo(video, now)
      drawGestureResult(ctx, canvas, result)
      onFrameRef.current(readHands(result))

      if (onFpsRef.current && lastInferenceTs !== 0) {
        const instantaneous = 1000 / delta
        emaFps = emaFps === 0 ? instantaneous : emaFps * 0.85 + instantaneous * 0.15
        if (now - lastReportTs >= 400) {
          onFpsRef.current(Math.round(emaFps))
          lastReportTs = now
        }
      }
      lastInferenceTs = now
    }

    frameId = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(frameId)
      onFrameRef.current([])
      onFpsRef.current?.(0)
    }
  }, [active, modelReady, videoRef, canvasRef])

  return { modelReady, modelError }
}
