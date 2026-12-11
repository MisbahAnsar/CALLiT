"use client"

import { useEffect, useState } from "react"
import { formatUsd } from "@/lib/format"
import { CURATED_TOKENS } from "@/lib/tokens"
import { Mascot } from "./mascot"

export function LiveBoard() {
  const sol = CURATED_TOKENS[0]
  const [price, setPrice] = useState<number | null>(null)
  const [change, setChange] = useState<number | null>(null)

  useEffect(() => {
    let stop = false
    const load = () => {
      fetch(`/api/prices?addresses=${sol.address}`)
        .then((res) => res.json())
        .then((body) => {
          if (stop) return
          setPrice(body.prices?.[0]?.priceUsd ?? null)
          setChange(body.prices?.[0]?.change24h ?? null)
        })
        .catch(() => undefined)
    }
    load()
    const id = setInterval(load, 30_000)
    return () => {
      stop = true
      clearInterval(id)
    }
  }, [sol.address])

  return (
    <aside className="stage p-6 sm:p-8" data-testid="live-board">
      <div className="relative z-10 space-y-6">
        <div className="flex items-center justify-between">
          <p className="hud flex items-center gap-2">
            <span className="live-dot" />
            sol / usd · live
          </p>
          <Mascot className="h-10 w-10" />
        </div>
        <div>
          <p className="price text-5xl sm:text-6xl text-gold">{price != null ? formatUsd(price) : "—"}</p>
          <p className="mt-2 text-sm text-muted">{change == null ? "waiting on the feed" : `${change > 0 ? "+" : ""}${change.toFixed(2)}% today`}</p>
        </div>
        <div className="grid grid-cols-3 gap-3 border-t border-line pt-4">
          {[
            ["room", "open"],
            ["calls", "sealed"],
            ["stake", "none"],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="hud">{label}</p>
              <p className="mt-1 text-sm">{value}</p>
            </div>
          ))}
        </div>
        <p className="text-sm leading-6 text-muted">one number each. hidden until the clock. the 1-minute candle names the winner.</p>
      </div>
    </aside>
  )
}
