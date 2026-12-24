// The small hand-drawn-looking star used as a quiet decoration.
export default function Starburst() {
  const lines = Array.from({ length: 16 }, (_, i) => {
    const a = (i * Math.PI) / 8
    const r = i % 2 ? 11 : 16
    return <line key={i} x1="18" y1="18" x2={18 + r * Math.cos(a)} y2={18 + r * Math.sin(a)} />
  })
  return (
    <svg className="starburst" viewBox="0 0 36 36" aria-hidden="true">
      {lines}
    </svg>
  )
}
