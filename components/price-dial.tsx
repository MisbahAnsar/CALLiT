"use client"

import { formatPrice } from "@/lib/format"

export function PriceDial({
  live,
  value,
  onChange,
}: {
  live: number | null
  value: string
  onChange: (next: string) => void
}) {
  const base = live && live > 0 ? live : 1
  const min = base * 0.85
  const max = base * 1.15
  const numeric = Number(value)
  const slider = Number.isFinite(numeric) && numeric > 0 ? Math.min(max, Math.max(min, numeric)) : base

  function fromSlider(raw: number) {
    const step = base >= 1 ? base * 0.001 : base * 0.002
    let next = Math.round(raw / step) * step
    if (live && Math.abs(next - live) / live < 0.0015) next = live
    onChange(trim(next))
  }

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <label className="text-sm text-muted" htmlFor="guess">
          your call, in usd
        </label>
        {live != null && <span className="price text-sm text-muted">now {formatPrice(live)}</span>}
      </div>
      <input
        id="guess"
        data-testid="guess-input"
        className="field price text-2xl"
        inputMode="decimal"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={live ? formatPrice(live) : "0.00"}
        aria-label="guess in usd"
      />
      <input
        type="range"
        min={min}
        max={max}
        step={(max - min) / 400}
        value={slider}
        aria-label="price dial"
        onChange={(event) => fromSlider(Number(event.target.value))}
        className="w-full accent-[var(--ink)]"
      />
      <p className="text-sm text-muted">drag the dial. it snaps toward round numbers. type if you want the exact digit.</p>
    </div>
  )
}

function trim(value: number): string {
  const abs = Math.abs(value)
  const digits = abs >= 100 ? 4 : abs >= 1 ? 6 : 8
  return value.toPrecision(digits).replace(/\.?0+$/, "")
}
