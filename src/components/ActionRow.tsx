// A row of round icon buttons. On a computer, hovering one shows its name.
import type { ReactNode } from 'react'

export type Action = { label: string; icon: ReactNode; onClick: () => void; danger?: boolean }

export default function ActionRow({ actions }: { actions: Action[] }) {
  return (
    <div className="action-row">
      {actions.map((a) => (
        <button key={a.label} type="button" className={`action ${a.danger ? 'action-danger' : ''}`}
          onClick={a.onClick} aria-label={a.label} data-label={a.label}>
          {a.icon}
        </button>
      ))}
    </div>
  )
}
