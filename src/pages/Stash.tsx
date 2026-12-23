// The Stash page: where saved links will live, grouped into folders.
// For now it only shows example folders. Nothing is saved yet (no database).
const exampleFolders = [
  { name: 'Lock in', count: 0 },
  { name: 'Shopping I want to try', count: 0 },
]

export default function Stash() {
  return (
    <section className="page">
      <h1>Your stash</h1>
      <p className="lead">Folders of links you saved to come back to.</p>
      <div className="card-grid">
        {exampleFolders.map((f) => (
          <div key={f.name} className="card">
            <h3>{f.name}</h3>
            <p>{f.count} links</p>
          </div>
        ))}
        <button className="card card-new" type="button">+ New folder</button>
      </div>
    </section>
  )
}
