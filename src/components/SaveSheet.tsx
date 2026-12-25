// The sheet you see when you share a link to studiOne (or tap + to add one).
// It shows the link, lets you pick a group (or make a new one), and saves it.
import { useEffect, useMemo, useRef, useState } from 'react'
import Sheet from './Sheet'
import Thumb from './Thumb'
import { useStash } from '../lib/store'
import { extractUrl, fetchPreview, siteName, type Preview } from '../lib/links'

type Props = {
  sharedText?: string
  subject?: string
  onClose: () => void
  onSaved: (groupName: string) => void
}

export default function SaveSheet({ sharedText = '', subject, onClose, onSaved }: Props) {
  const { groups, links, lastGroupId, addGroup, addLink, updateLink } = useStash()
  const [text, setText] = useState(sharedText)
  const url = useMemo(() => extractUrl(text), [text])
  const [preview, setPreview] = useState<Preview>({})
  const [loading, setLoading] = useState(false)
  const previewPromise = useRef<Promise<Preview> | null>(null)
  const [groupId, setGroupId] = useState<string | undefined>(
    groups.find((g) => g.id === lastGroupId)?.id ?? groups[0]?.id,
  )
  const [newName, setNewName] = useState('')
  const [adding, setAdding] = useState(groups.length === 0)

  // Fetch the title and thumbnail as soon as we have a link
  useEffect(() => {
    setPreview({})
    if (!url) return
    setLoading(true)
    const p = fetchPreview(url)
    previewPromise.current = p
    p.then((res) => { if (previewPromise.current === p) setPreview(res) }).finally(() => setLoading(false))
  }, [url])

  const already = url ? links.find((l) => l.url === url) : undefined
  const alreadyIn = already ? groups.find((g) => g.id === already.groupId)?.name : undefined

  const canSave = !!url && (adding ? newName.trim().length > 0 : !!groupId)

  function save() {
    if (!url || !canSave) return
    const gid = adding ? addGroup(newName) : groupId!
    const gname = adding ? newName.trim() : groups.find((g) => g.id === gid)?.name ?? ''
    const id = addLink({
      url,
      groupId: gid,
      site: siteName(url),
      title: preview.title || subject || undefined,
      image: preview.image,
      previewTried: !loading,
    })
    // If the preview is still loading, finish it in the background
    if (loading && previewPromise.current) {
      previewPromise.current.then((p) =>
        updateLink(id, { previewTried: true, image: p.image, ...(p.title ? { title: p.title } : {}) }),
      )
    }
    onSaved(gname)
  }

  return (
    <Sheet title="Save to Stash" onClose={onClose}>
      {!sharedText && (
        <input
          className="input" autoFocus inputMode="url" placeholder="Paste a link"
          value={text} onChange={(e) => setText(e.target.value)}
        />
      )}

      {url ? (
        <div className="save-preview">
          <Thumb image={preview.image} site={siteName(url)} className="save-thumb" />
          <div className="save-preview-text">
            <p className="save-title">{loading ? 'Getting the preview…' : preview.title || subject || siteName(url)}</p>
            <p className="muted small">{siteName(url)}</p>
          </div>
        </div>
      ) : (
        sharedText && <p className="muted">There's no link in what was shared.</p>
      )}
      {alreadyIn && <p className="note">Already saved in {alreadyIn}.</p>}

      <p className="label">Group</p>
      <div className="chips">
        {groups.map((g) => (
          <button
            key={g.id} type="button"
            className={`chip ${!adding && groupId === g.id ? 'chip-on' : ''}`}
            onClick={() => { setGroupId(g.id); setAdding(false) }}
          >
            {g.name}
          </button>
        ))}
        <button type="button" className={`chip chip-dashed ${adding ? 'chip-on' : ''}`} onClick={() => setAdding(true)}>
          + New group
        </button>
      </div>
      {adding && (
        <input className="input" placeholder="New group name" value={newName} maxLength={40} onChange={(e) => setNewName(e.target.value)} />
      )}

      <button className="btn btn-primary btn-full" disabled={!canSave} onClick={save}>Save</button>
    </Sheet>
  )
}
