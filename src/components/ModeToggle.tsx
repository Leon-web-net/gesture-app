export type Mode = 'webcam' | 'upload' | 'game'

const MODES: { id: Mode; label: string }[] = [
  { id: 'webcam', label: 'Webcam' },
  { id: 'upload', label: 'Upload' },
  { id: 'game', label: 'Game' },
]

interface ModeToggleProps {
  mode: Mode
  onChange: (mode: Mode) => void
}

export function ModeToggle({ mode, onChange }: ModeToggleProps) {
  return (
    <div className="mode-toggle" role="tablist" aria-label="Input source">
      {MODES.map((m) => (
        <button
          key={m.id}
          type="button"
          role="tab"
          aria-selected={mode === m.id}
          className={mode === m.id ? 'active' : ''}
          onClick={() => onChange(m.id)}
        >
          {m.label}
        </button>
      ))}
    </div>
  )
}
