import type { ReactNode } from "react"

const ROWS = [
  "................",
  "......gggg......",
  "....gggggggg....",
  "...ggwwggwwgg...",
  "...ggbggggbgg...",
  "....gggggggg....",
  "...gggggggggg...",
  "..gggyyyygggg...",
  "..gggyyyyyggg...",
  "...gggggggggg...",
  "....gggggggg....",
  "....gg....gg....",
  "....gg....gg....",
  "................",
  "................",
  "................",
]

const LOSE = ROWS.map((row, index) => (index === 4 ? "...ggggggggggg..." : row))

const COLOR: Record<string, string> = {
  g: "#3d9a62",
  w: "#fffdf8",
  b: "#1b2430",
  y: "#f6e2b3",
}

export function Mascot({ mood = "idle", className = "" }: { mood?: "idle" | "win" | "lose"; className?: string }) {
  const rows = mood === "lose" ? LOSE : ROWS
  const rects: ReactNode[] = []
  rows.forEach((row, y) => {
    ;[...row].forEach((cell, x) => {
      if (cell === ".") return
      rects.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={COLOR[cell]} />)
    })
  })
  return (
    <svg
      viewBox="0 0 16 16"
      className={`mascot ${mood} ${className}`}
      role="img"
      aria-label={mood === "win" ? "happy gecko" : mood === "lose" ? "disappointed gecko" : "gecko"}
      shapeRendering="crispEdges"
    >
      {rects}
    </svg>
  )
}
