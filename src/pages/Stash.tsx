// The Stash page: where saved links will live, grouped into folders.
// For now it only shows example folders. Nothing is saved yet (no database).
// The soft color blocks stand in for link thumbnails until we have real ones.
import type { Tone } from '../data/sections'

const exampleFolders: { name: string; note: string; count: number; tone: Tone }[] = [
  { name: 'Lock in', note: 'Gym reels, focus music', count: 0, tone: 'sage' },
  { name: 'Shopping I want to try', note: 'Things to buy someday', count: 0, tone: 'gold' },
]

export default function Stash() {
  return (
    <div className="panel panel-page">
      <div className="page-head">
        <div>
          <p className="label">Saved links</p>
          <h1 className="display display-sm">Your stash</h1>
          <p className="lead">Folders of links you saved to come back to.</p>
        </div>
        <button className="button" type="button">+ New folder</button>
      </div>

      <div className="folder-grid">
        {exampleFolders.map((f) => (
          <article key={f.name} className="folder-card">
            <div className={`thumb tone-${f.tone}`}>
              <span className="thumb-oval" />
              <span className="badge">{f.count} links</span>
            </div>
            <div className="folder-body">
              <h2>{f.name}</h2>
              <p>{f.note}</p>
            </div>
          </article>
        ))}
        <button className="folder-card folder-new" type="button">
          <span className="plus">+</span>
          New folder
        </button>
      </div>
    </div>
  )
}
