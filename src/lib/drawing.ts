import { DrawingUtils, GestureRecognizer, type GestureRecognizerResult } from '@mediapipe/tasks-vision'

const CONNECTION_STYLE = { color: '#818cf8', lineWidth: 3 }
const LANDMARK_STYLE = { color: '#ffffff', lineWidth: 1, radius: 3 }

// DrawingUtils is bound to a single 2D context, so cache one instance per ctx
// instead of allocating a new one on every animation frame (GC pressure in the
// live loop). WeakMap lets it be collected if the canvas ever goes away.
const drawerCache = new WeakMap<CanvasRenderingContext2D, DrawingUtils>()

function getDrawer(ctx: CanvasRenderingContext2D): DrawingUtils {
  let drawer = drawerCache.get(ctx)
  if (!drawer) {
    drawer = new DrawingUtils(ctx)
    drawerCache.set(ctx, drawer)
  }
  return drawer
}

export function syncCanvasToSource(canvas: HTMLCanvasElement, width: number, height: number) {
  if (width === 0 || height === 0) return
  if (canvas.width !== width) canvas.width = width
  if (canvas.height !== height) canvas.height = height
}

export function drawGestureResult(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  result: GestureRecognizerResult,
) {
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  const drawer = getDrawer(ctx)
  for (const landmarks of result.landmarks) {
    drawer.drawConnectors(landmarks, GestureRecognizer.HAND_CONNECTIONS, CONNECTION_STYLE)
    drawer.drawLandmarks(landmarks, LANDMARK_STYLE)
  }
}
