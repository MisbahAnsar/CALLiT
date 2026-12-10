"use client"

import { useEffect, useState } from "react"

export function useServerNow(serverNow?: string) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const tick = () => {
      const offset = serverNow ? new Date(serverNow).getTime() - Date.now() : 0
      setNow(Date.now() + offset)
    }
    const boot = setTimeout(tick, 0)
    const id = setInterval(tick, 1000)
    return () => {
      clearTimeout(boot)
      clearInterval(id)
    }
  }, [serverNow])
  return now
}

export function Countdown({ to, now }: { to: string; now: number }) {
  const left = Math.max(0, new Date(to).getTime() - now)
  const total = Math.floor(left / 1000)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const parts = [h, m, s].map((n) => String(n).padStart(2, "0"))
  return (
    <div className="price flex gap-2 text-4xl sm:text-5xl" aria-live="polite">
      {parts.map((part, index) => (
        <span key={index} className="min-w-16 rounded-2xl bg-sky/70 px-3 py-2 text-center">
          {part}
        </span>
      ))}
    </div>
  )
}
