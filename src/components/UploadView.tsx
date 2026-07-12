import { useCallback, useEffect, useRef, useState } from 'react'
import type { GestureRecognizer } from '@mediapipe/tasks-vision'
import { createGestureRecognizer, readHands, type HandGesture } from '../lib/recognizer'
import { drawGestureResult, syncCanvasToSource } from '../lib/drawing'

interface UploadViewProps {
  onHands: (hands: HandGesture[]) => void
}

export function UploadView({ onHands }: UploadViewProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [modelReady, setModelReady] = useState(false)
  const [modelError, setModelError] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imgRef = useRef<HTMLImageElement>(null)
  const recognizerRef = useRef<GestureRecognizer | null>(null)

  useEffect(() => {
    let cancelled = false
    createGestureRecognizer('IMAGE')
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
    return () => {
      if (imageUrl) URL.revokeObjectURL(imageUrl)
    }
  }, [imageUrl])

  const runDetection = useCallback(
    (img: HTMLImageElement) => {
      const canvas = canvasRef.current
      const recognizer = recognizerRef.current
      const ctx = canvas?.getContext('2d')
      if (!canvas || !recognizer || !ctx) return
      syncCanvasToSource(canvas, img.naturalWidth, img.naturalHeight)
      const result = recognizer.recognize(img)
      drawGestureResult(ctx, canvas, result)
      onHands(readHands(result))
    },
    [onHands],
  )

  // Covers both orderings: the model finishing after the image has already
  // loaded, and the image loading before the model is ready.
  useEffect(() => {
    if (!modelReady || !imageUrl) return
    const img = imgRef.current
    if (img?.complete && img.naturalWidth > 0) {
      runDetection(img)
    }
  }, [modelReady, imageUrl, runDetection])

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    onHands([])
    setImageUrl(URL.createObjectURL(file))
  }

  function handleImageLoad(e: React.SyntheticEvent<HTMLImageElement>) {
    runDetection(e.currentTarget)
  }

  function handleClear() {
    onHands([])
    setImageUrl(null)
  }

  return (
    <div className="viewport">
      {imageUrl ? (
        <img ref={imgRef} src={imageUrl} alt="Uploaded frame" className="feed" onLoad={handleImageLoad} />
      ) : (
        <label className="upload-drop">
          <input type="file" accept="image/*" onChange={handleFileChange} hidden />
          <span>Choose an image</span>
        </label>
      )}
      <canvas ref={canvasRef} className="overlay" />
      {imageUrl && !modelReady && !modelError && (
        <div className="viewport-overlay">
          <p>Loading gesture model…</p>
        </div>
      )}
      {modelError && (
        <div className="viewport-overlay">
          <p>{modelError}</p>
        </div>
      )}
      {imageUrl && (
        <button type="button" className="clear-image" onClick={handleClear}>
          Clear image
        </button>
      )}
    </div>
  )
}
