// The bar at the bottom while you're selecting several groups or links:
// how many are picked, what you can do with them, and a way out.
import ActionRow, { type Action } from './ActionRow'
import { IconClose } from './icons'

export default function SelectBar({ count, actions, onCancel }: { count: number; actions: Action[]; onCancel: () => void }) {
  return (
    <div className="select-bar" role="toolbar" aria-label="Selected items">
      <div className="select-bar-top">
        <span className="select-count">{count} selected</span>
        <button className="icon-btn icon-sm" onClick={onCancel} aria-label="Stop selecting"><IconClose width={20} height={20} /></button>
      </div>
      <ActionRow actions={actions.map((a) => ({ ...a, onClick: count ? a.onClick : () => {} }))} />
    </div>
  )
}
