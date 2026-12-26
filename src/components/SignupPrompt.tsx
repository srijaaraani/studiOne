// "Lazy registration": the app works without an account, and only offers one
// once you've saved a few links. If you tap "Maybe later", it asks once more
// after about 10 more links, and then never again.
import Sheet from './Sheet'

export const FIRST_PROMPT_AT = 3
export const SECOND_PROMPT_AFTER = 10

export default function SignupPrompt({ count, onCreate, onLater }: { count: number; onCreate: () => void; onLater: () => void }) {
  return (
    <Sheet title={`You've saved ${count} links`} onClose={onLater}>
      <p className="muted">Create a free account to back them up and see them on your other devices. Your links stay on this phone either way.</p>
      <button className="btn btn-primary btn-full" onClick={onCreate}>Create account</button>
      <button className="btn btn-ghost btn-full" onClick={onLater}>Maybe later</button>
    </Sheet>
  )
}
