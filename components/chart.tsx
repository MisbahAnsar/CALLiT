export function LineChart({
  points,
  markers = [],
  price,
  highlight,
}: {
  points: { x: number; y: number }[]
  markers?: { x: number; y: number; win?: boolean; label?: string }[]
  price?: number | null
  highlight?: boolean
}) {
  const ys = [...points.map((p) => p.y), ...markers.map((m) => m.y), ...(price ? [price] : [])]
  const xs = [...points.map((p) => p.x), ...markers.map((m) => m.x)]
  if (ys.length === 0) {
    return <div className="grid h-48 place-items-center text-sm text-muted">chart arrives with the price</div>
  }
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)
  const minX = xs.length ? Math.min(...xs) : 0
  const maxX = xs.length ? Math.max(...xs) : 1
  const pad = (maxY - minY) * 0.12 || Math.abs(maxY) * 0.04 || 1
  const y0 = minY - pad
  const y1 = maxY + pad
  const w = 640
  const h = 240
  const sx = (x: number) => (maxX === minX ? w / 2 : ((x - minX) / (maxX - minX)) * (w - 32) + 16)
  const sy = (y: number) => h - 16 - ((y - y0) / (y1 - y0)) * (h - 32)
  const d = points.map((p, i) => `${i === 0 ? "M" : "L"} ${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`).join(" ")
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-56 w-full" role="img" aria-label="price chart">
      <rect width={w} height={h} fill="transparent" />
      {price != null && (
        <line
          x1="12"
          x2={w - 12}
          y1={sy(price)}
          y2={sy(price)}
          stroke="currentColor"
          strokeDasharray="5 6"
          className={highlight ? "text-sky-deep" : "text-line"}
          strokeWidth="2"
        />
      )}
      {d && <path d={d} fill="none" stroke="currentColor" className="text-ink/70" strokeWidth="2.5" />}
      {markers.map((marker, index) => (
        <g key={index}>
          <circle
            cx={sx(marker.x)}
            cy={sy(marker.y)}
            r={marker.win ? 8 : 5}
            className={marker.win ? "fill-gold pulse-dot" : "fill-blush"}
            stroke="currentColor"
          />
        </g>
      ))}
    </svg>
  )
}
