import { useCallback, useEffect, useRef, useState } from 'react'
import type { HandGesture } from '../lib/recognizer'
import {
  candidateFromHands,
  pickTarget,
  readBestStreak,
  writeBestStreak,
  HOLD_MS,
  ROUND_SECONDS,
  type GestureTarget,
} from '../lib/game'

export type GameStatus = 'idle' | 'playing' | 'over'

export function useGestureGame() {
  const [status, setStatus] = useState<GameStatus>('idle')
  const [target, setTarget] = useState<GestureTarget | null>(null)
  const [streak, setStreak] = useState(0)
  // Best streak is read from localStorage once, lazily, on first render.
  const [best, setBest] = useState<number>(() => readBestStreak())
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS)

  // Per-frame/tick mutable state lives in refs so the game loop reads the
  // latest values and doesn't cause a re-render on every frame.
  const handsRef = useRef<HandGesture[]>([])
  const targetRef = useRef<GestureTarget | null>(null)
  const streakRef = useRef(0)
  const bestRef = useRef(best)
  const roundEndRef = useRef(0)
  const armedRef = useRef(false) // has the detected state differed from target yet?
  const holdStartRef = useRef<number | null>(null)

  // Fed the raw per-frame hands from the recognition loop (ref write only).
  const pushHands = useCallback((hands: HandGesture[]) => {
    handsRef.current = hands
  }, [])

  const startRound = useCallback((excludeId?: string) => {
    const next = pickTarget(excludeId)
    targetRef.current = next
    roundEndRef.current = performance.now() + ROUND_SECONDS * 1000
    armedRef.current = false
    holdStartRef.current = null
    setTarget(next)
    setTimeLeft(ROUND_SECONDS)
  }, [])

  const start = useCallback(() => {
    streakRef.current = 0
    setStreak(0)
    setStatus('playing')
    startRound()
  }, [startRound])

  useEffect(() => {
    if (status !== 'playing') return
    let frameId: number

    function tick() {
      frameId = requestAnimationFrame(tick)
      const active = targetRef.current
      if (!active) return
      const now = performance.now()

      const remaining = Math.max(0, (roundEndRef.current - now) / 1000)
      const shown = Math.ceil(remaining * 10) / 10
      // Bail out of the state update when the shown value is unchanged, so the
      // countdown re-renders at ~10Hz rather than every animation frame.
      setTimeLeft((prev) => (prev !== shown ? shown : prev))

      const candidate = candidateFromHands(handsRef.current)

      // Arming: don't allow a hit until the detected state has differed from
      // the target at least once, so a round can't be won by whatever you were
      // already holding when it started (and No Hands can't auto-pass).
      if (!armedRef.current && candidate !== active.id) armedRef.current = true

      if (armedRef.current && candidate === active.id) {
        // Debounce: require the match to hold for HOLD_MS of wall-clock time so
        // a stray frame doesn't score.
        if (holdStartRef.current === null) holdStartRef.current = now
        else if (now - holdStartRef.current >= HOLD_MS) {
          const next = streakRef.current + 1
          streakRef.current = next
          setStreak(next)
          if (next > bestRef.current) {
            bestRef.current = next
            setBest(next)
          }
          startRound(active.id)
          return
        }
      } else {
        holdStartRef.current = null
      }

      if (remaining <= 0) {
        setStatus('over')
        const final = Math.max(bestRef.current, streakRef.current)
        bestRef.current = final
        setBest(final)
        writeBestStreak(final)
      }
    }

    frameId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frameId)
  }, [status, startRound])

  return { status, target, streak, best, timeLeft, start, pushHands }
}
