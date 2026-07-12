import { useCallback, useEffect, useRef, useState } from 'react'

export type CameraStatus = 'idle' | 'requesting' | 'active' | 'denied' | 'error'

export function useCamera() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [status, setStatus] = useState<CameraStatus>('idle')
  const [errorMessage, setErrorMessage] = useState('')
  const [retryToken, setRetryToken] = useState(0)

  useEffect(() => {
    const video = videoRef.current
    let cancelled = false
    let localStream: MediaStream | null = null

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
    }
  }, [retryToken])

  const retry = useCallback(() => setRetryToken((t) => t + 1), [])

  return { videoRef, status, errorMessage, retry }
}
