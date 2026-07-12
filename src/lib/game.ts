import { topGesture, type HandGesture } from './recognizer'

export interface GestureTarget {
  id: string // matches the MediaPipe categoryName, or the special 'NoHands'
  label: string // human-readable prompt
  image: string | null // public path to the sign SVG (null = No Hands)
}

// One entry per prompt the game can ask for — the seven canned gestures we have
// an SVG for, plus "No Hands" (which replaces the model's "None": the player
// must clear the frame).
export const TARGETS: GestureTarget[] = [
  { id: 'Closed_Fist', label: 'Closed Fist', image: '/hand_gestures/closed_fist.svg' },
  { id: 'Open_Palm', label: 'Open Palm', image: '/hand_gestures/open_palm.svg' },
  { id: 'Pointing_Up', label: 'Pointing Up', image: '/hand_gestures/pointing_up.svg' },
  { id: 'Thumb_Down', label: 'Thumb Down', image: '/hand_gestures/thumbs_down.svg' },
  { id: 'Thumb_Up', label: 'Thumb Up', image: '/hand_gestures/thumbs_up.svg' },
  { id: 'Victory', label: 'Victory', image: '/hand_gestures/victory.svg' },
  { id: 'ILoveYou', label: 'I Love You', image: '/hand_gestures/ILoveYou.svg' },
  { id: 'NoHands', label: 'No Hands', image: null },
]

export const ROUND_SECONDS = 5
export const HOLD_MS = 300 
export const MATCH_CONFIDENCE = 0.55 

export function candidateFromHands(hands: HandGesture[]): string {
  if (hands.length === 0) return 'NoHands'
  const top = topGesture(hands)
  if (top.label !== 'None' && top.score >= MATCH_CONFIDENCE) return top.label
  return 'Uncertain'
}

export function pickTarget(excludeId?: string): GestureTarget {
  const pool = excludeId ? TARGETS.filter((t) => t.id !== excludeId) : TARGETS
  return pool[Math.floor(Math.random() * pool.length)]
}

const BEST_KEY = 'gesture-game-best-streak'

export function readBestStreak(): number {
  try {
    const raw = localStorage.getItem(BEST_KEY)
    const n = raw ? parseInt(raw, 10) : 0
    return Number.isFinite(n) && n > 0 ? n : 0
  } catch {
    return 0
  }
}

export function writeBestStreak(value: number): void {
  try {
    localStorage.setItem(BEST_KEY, String(value))
  } catch {
    // localStorage unavailable (e.g. private mode) — best streak won't persist.
  }
}
