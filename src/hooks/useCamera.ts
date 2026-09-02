import { useCallback, useEffect, useRef, useState } from 'react'

export type CameraStatus = 'idle' | 'requesting' | 'active' | 'denied' | 'error' | 'off'

/**
 * Owns the webcam stream. Pass `enabled: false` to release the camera — the
 * previous effect's cleanup stops every track, so the hardware indicator light
 * goes out rather than just the picture being hidden.
 */
export function useCamera(enabled = true) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [status, setStatus] = useState<CameraStatus>('idle')
  const [errorMessage, setErrorMessage] = useState('')
  const [retryToken, setRetryToken] = useState(0)

  useEffect(() => {
    const video = videoRef.current
    let cancelled = false
    let localStream: MediaStream | null = null

    // Nothing to set up while off; `status` is reported as 'off' below.
    if (!enabled) return

    async function start() {
      setStatus('requesting')
      setErrorMessage('')
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
          audio: false,
        })
        // The effect may have been cleaned up (unmount, retry) while
        // getUserMedia was still pending.
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop())
          return
        }
        localStream = stream
        streamRef.current = stream
        if (video) {
          video.srcObject = stream
          await video.play()
        }
        setStatus('active')
      } catch (err) {
        if (cancelled) return
        const denied = err instanceof DOMException && err.name === 'NotAllowedError'
        setErrorMessage(err instanceof Error ? err.message : 'Could not access the camera.')
        setStatus(denied ? 'denied' : 'error')
      }
    }

    start()

    return () => {
      cancelled = true
      localStream?.getTracks().forEach((track) => track.stop())
      streamRef.current = null
      if (video) video.srcObject = null
      // So a later restart doesn't briefly report the previous 'active'.
      setStatus('idle')
      setErrorMessage('')
    }
  }, [retryToken, enabled])

  const retry = useCallback(() => setRetryToken((t) => t + 1), [])

  return { videoRef, status: enabled ? status : 'off', errorMessage, retry }
}
