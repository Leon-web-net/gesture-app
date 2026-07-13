# Gesture App — Real-Time Hand Gesture Recognition in the Browser

Browser-based hand gesture recognition built with **React + TypeScript + Vite** and **MediaPipe Tasks Vision**. All inference runs client-side via WebAssembly — no backend, no video leaves the device.

> 🚧 **Status: in active development.** Live demo link coming soon.

## What it does

- **Live camera mode** — detects up to two hands in real time from the webcam, classifies gestures per hand, and overlays the 21-point hand landmark skeleton on the video feed
- **Image upload mode** — run recognition on a still image instead of the camera
- **Game mode** — a reaction game: the app prompts a target gesture (e.g. Victory ✌️, Closed Fist ✊, or "clear the frame") and you have 5 seconds to match it, with a hold requirement and confidence threshold to prevent flickery false positives
- **FPS control** — throttle the inference loop to trade smoothness against CPU usage

Currently recognises MediaPipe's 7 built-in gestures: 👍 👎 ✌️ ☝️ ✊ 🖐️ 🤟

## How it works

```
Webcam frame
   → MediaPipe GestureRecognizer (WASM, runs in-browser)
       → palm detection → 21 hand landmarks → gesture classification
   → React state → canvas overlay + UI
```

Design decisions worth noting:

- **Model is self-hosted** (`public/models/`) rather than loaded from Google's CDN, so the app works offline and isn't tied to an external URL staying alive
- **WASM runtime version is pinned** to the installed `@mediapipe/tasks-vision` package version, so the fetched runtime always matches the JS API the app was built against
- **Recognition logic is isolated** in `src/lib/` (framework-free), with React hooks (`useGestureLoop`, `useCamera`, `useGestureGame`) as the only bridge into the UI — keeping the CV pipeline testable and portable

## Roadmap

- [ ] **Custom gesture classifier** — train an MLP on extracted 21-landmark features (scikit-learn), export to ONNX, run in-browser with `onnxruntime-web` to support gestures beyond MediaPipe's built-in 7 (`training/` contains early exploration)
- [ ] Deploy to free static hosting with a public demo link
- [ ] Mobile layout

## Running locally

```bash
npm install
npm run dev
```

Then open the printed localhost URL and allow camera access. Requires Node 18+.

## Stack

React 19 · TypeScript · Vite · @mediapipe/tasks-vision (WASM) · HTML5 Canvas
