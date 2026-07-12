import os
import time
import zipfile

import cv2
import mediapipe as mp
from mediapipe.tasks import python as mp_python
from mediapipe.tasks.python import vision

# Resolve the model relative to THIS file so the script runs from any working
# directory. Falls back to a bare filename if the bundled copy isn't found.
_HERE = os.path.dirname(os.path.abspath(__file__))
_BUNDLED_MODEL = os.path.join(_HERE, "..", "public", "models", "gesture_recognizer.task")
MODEL_PATH = _BUNDLED_MODEL if os.path.exists(_BUNDLED_MODEL) else "gesture_recognizer.task"

# The standard 21-landmark hand topology (pairs of landmark indices to connect).
# Hardcoded so the script has no dependency on the legacy mp.solutions API.
HAND_CONNECTIONS = [
    (0, 1), (1, 2), (2, 3), (3, 4),          # thumb
    (0, 5), (5, 6), (6, 7), (7, 8),          # index
    (5, 9), (9, 10), (10, 11), (11, 12),     # middle
    (9, 13), (13, 14), (14, 15), (15, 16),   # ring
    (13, 17), (17, 18), (18, 19), (19, 20),  # pinky
    (0, 17),                                 # palm base
]


def inspect_bundle(path: str) -> None:
    """A .task file is just a zip archive of the stacked sub-models + metadata.
    Palm detection, the 21-landmark model, and the gesture classifier all live inside."""
    print(f"=== Contents of {path} ===")
    with zipfile.ZipFile(path) as z:
        for name in z.namelist():
            size_kb = z.getinfo(name).file_size / 1024
            print(f"  {name:<45s} {size_kb:8.1f} KB")
    print()


def build_recognizer() -> vision.GestureRecognizer:
    """All the knobs you asked about live here. Change and re-run to see the effect."""
    options = vision.GestureRecognizerOptions(
        base_options=mp_python.BaseOptions(model_asset_path=MODEL_PATH),
        running_mode=vision.RunningMode.VIDEO,   # synchronous & easy to read
        num_hands=2,                             # <-- how many hands to detect
        min_hand_detection_confidence=0.5,       # <-- palm-detector threshold
        min_hand_presence_confidence=0.5,        # <-- landmark presence threshold
        min_tracking_confidence=0.5,             # <-- frame-to-frame tracking threshold
    )
    return vision.GestureRecognizer.create_from_options(options)


def draw(frame, result) -> None:
    """Draw the 21-point skeleton and the top gesture label for each detected hand."""
    h, w, _ = frame.shape
    for idx, landmarks in enumerate(result.hand_landmarks):
        pts = [(int(lm.x * w), int(lm.y * h)) for lm in landmarks]

        for a, b in HAND_CONNECTIONS:            # skeleton (BGR green)
            cv2.line(frame, pts[a], pts[b], (0, 255, 0), 2)
        for (x, y) in pts:                       # joints (BGR red)
            cv2.circle(frame, (x, y), 4, (0, 0, 255), -1)

        if result.gestures and result.gestures[idx]:
            top = result.gestures[idx][0]        # highest-scoring gesture for this hand
            label = f"{top.category_name} ({top.score:.2f})"
            cv2.putText(frame, label, (pts[0][0] - 20, pts[0][1] + 30),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)


def main() -> None:
    inspect_bundle(MODEL_PATH)

    recognizer = build_recognizer()
    cap = cv2.VideoCapture(0)                     # 0 = default webcam
    if not cap.isOpened():
        raise RuntimeError("Could not open webcam (is another app using it?)")

    printed_once = False
    last_ts = -1

    while True:
        ok, frame = cap.read()
        if not ok:
            break

        frame = cv2.flip(frame, 1)               # mirror, like a selfie cam
        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)

        # VIDEO mode needs strictly increasing timestamps; guard against collisions.
        timestamp_ms = int(time.monotonic() * 1000)
        if timestamp_ms <= last_ts:
            timestamp_ms = last_ts + 1
        last_ts = timestamp_ms

        result = recognizer.recognize_for_video(mp_image, timestamp_ms)

        # Print the full result once, so you can see EVERY field it returns.
        if not printed_once and result.hand_landmarks:
            print("=== Full result for one frame ===")
            print("gestures:      ", result.gestures)
            print("handedness:    ", result.handedness)
            print("image landmarks:", len(result.hand_landmarks[0]), "points (normalized x/y/z)")
            print("world landmarks:", len(result.hand_world_landmarks[0]), "points (meters)")
            print("\n-> the 21 image landmarks are the 63 numbers you'll train on in Phase 2.\n")
            printed_once = True

        draw(frame, result)
        cv2.imshow("Gesture Recognizer (press q to quit)", frame)
        if cv2.waitKey(1) & 0xFF == ord("q"):
            break

    cap.release()
    cv2.destroyAllWindows()


if __name__ == "__main__":
    main()