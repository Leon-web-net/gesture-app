import {
  FilesetResolver,
  GestureRecognizer,
  type GestureRecognizerResult,
} from '@mediapipe/tasks-vision'

// Pinned to the installed @mediapipe/tasks-vision version (see package.json) so
// the WASM runtime fetched from jsdelivr always matches the JS API we built against.
const TASKS_VISION_VERSION = '0.10.35'
const WASM_BASE_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${TASKS_VISION_VERSION}/wasm`

// Self-hosted from public/models so the app works offline and isn't tied to
// Google's model URL staying put. Vite serves public/ verbatim from the root.
const MODEL_ASSET_PATH = '/models/gesture_recognizer.task'

let filesetPromise: ReturnType<typeof FilesetResolver.forVisionTasks> | null = null

function getVisionFileset() {
  if (!filesetPromise) {
    filesetPromise = FilesetResolver.forVisionTasks(WASM_BASE_URL)
  }
  return filesetPromise
}

export async function createGestureRecognizer(
  runningMode: 'IMAGE' | 'VIDEO',
): Promise<GestureRecognizer> {
  const vision = await getVisionFileset()
  return GestureRecognizer.createFromOptions(vision, {
    baseOptions: { modelAssetPath: MODEL_ASSET_PATH },
    runningMode,
    numHands: 2,
  })
}

export interface GestureLabel {
  label: string
  score: number
}

export interface HandGesture {
  handedness: string // "Left" / "Right" (from the model's view of the raw frame)
  label: string // this hand's top gesture (may be "None")
  score: number
}

// Reduce the raw result to one summary per detected hand — the piece of the
// model output we actually surface to React.
export function readHands(result: GestureRecognizerResult | null): HandGesture[] {
  const gestures = result?.gestures ?? []
  const handedness = result?.handedness ?? []
  const hands: HandGesture[] = []
  for (let i = 0; i < gestures.length; i++) {
    const top = gestures[i]?.[0]
    if (!top) continue
    hands.push({
      handedness: handedness[i]?.[0]?.categoryName ?? 'Hand',
      label: top.categoryName,
      score: top.score,
    })
  }
  return hands
}

// Across all detected hands, pick the highest-confidence gesture that isn't
// "None". If nothing beats "None" (no hand, or hands present but unclassified),
// report "None".
export function topGesture(hands: HandGesture[]): GestureLabel {
  let best: GestureLabel | null = null
  for (const hand of hands) {
    if (hand.label === 'None') continue
    if (!best || hand.score > best.score) {
      best = { label: hand.label, score: hand.score }
    }
  }
  return best ?? { label: 'None', score: 0 }
}

export type { GestureRecognizerResult }
