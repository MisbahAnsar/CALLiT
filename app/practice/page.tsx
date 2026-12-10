"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { CURATED_TOKENS } from "@/lib/tokens"
import { formatError, formatUsd } from "@/lib/format"
import { Attribution } from "@/components/attribution"
import { LineChart } from "@/components/chart"
import { Countdown, useServerNow } from "@/components/countdown"
import { Mascot } from "@/components/mascot"
import { PriceDial } from "@/components/price-dial"
import { playTone } from "@/components/sound"

type Price = { priceUsd: number | null; change24h: number | null }
type Round = {
  id: string
  status: string
  guess: number
  settlesAt: string
  serverNow: string
  price: number | null
  error: number | null
  points: number | null
  evidence: string | null
  tokenSymbol: string
  poolAddress: string
  tokenAddress: string
  streak: number
  played: number
  promptFriends: boolean
}

function guest() {
  const raw = localStorage.getItem("callit-guest")
  if (raw) return JSON.parse(raw) as { id: string; name: string }
  const next = { id: crypto.randomUUID(), name: "" }
  localStorage.setItem("callit-guest", JSON.stringify(next))
  return next
}

export default function PracticePage() {
  const [name, setName] = useState("")
  const [guestId, setGuestId] = useState("")
  if (typeof window !== "undefined" && !guestId) {
    const stored = guest()
    setGuestId(stored.id)
    if (stored.name) setName(stored.name)
  }
  const [token, setToken] = useState(CURATED_TOKENS[0].address)
  const [horizon, setHorizon] = useState<5 | 15 | 60>(5)
  const [price, setPrice] = useState<Price | null>(null)
  const [pool, setPool] = useState<string | null>(null)
  const [candles, setCandles] = useState<{ timestamp: number; close: number }[]>([])
  const [guess, setGuess] = useState("")
  const [round, setRound] = useState<Round | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const clock = useServerNow(round?.serverNow)

  useEffect(() => {
    let stop = false
    fetch(`/api/tokens/${token}`)
      .then((res) => res.json())
      .then(async (body) => {
        if (stop) return
        setPrice({ priceUsd: body.priceUsd, change24h: body.change24h })
        setPool(body.poolAddress ?? null)
        if (body.poolAddress) {
          const chart = await fetch(`/api/chart?pool=${body.poolAddress}&token=${token}`).then((res) => res.json())
          if (!stop) setCandles(chart.candles ?? [])
        }
      })
      .catch(() => setError("price data is unavailable right now"))
    return () => {
      stop = true
    }
  }, [token])

  useEffect(() => {
    if (!round || round.status !== "open") return
    const id = setInterval(async () => {
      const next = await fetch(`/api/practice/${round.id}?guestId=${guestId}`).then((res) => res.json())
      setRound(next)
      if (next.status === "revealed") playTone((next.points ?? 0) > 0 ? "win" : "lose")
    }, 4000)
    return () => clearInterval(id)
  }, [round, guestId])

  const symbol = useMemo(() => CURATED_TOKENS.find((item) => item.address === token)?.symbol ?? "SOL", [token])

  async function submit() {
    setBusy(true)
    setError(null)
    const stored = { id: guestId || crypto.randomUUID(), name: name.trim() }
    localStorage.setItem("callit-guest", JSON.stringify(stored))
    const res = await fetch("/api/practice", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ guestId: stored.id, guestName: stored.name, tokenAddress: token, horizonMinutes: horizon, guess }),
    })
    const body = await res.json()
    setBusy(false)
    if (!res.ok) {
      setError(body.error ?? "could not start")
      return
    }
    const created = await fetch(`/api/practice/${body.id}?guestId=${stored.id}`).then((r) => r.json())
    setRound(created)
    playTone("tick")
  }

  return (
    <div className="mx-auto max-w-xl space-y-6 pt-4">
      <div>
        <p className="text-sm text-muted">practice. no wallet. off-chain.</p>
        <h1 className="display text-5xl">call it, solo.</h1>
      </div>
      {!round && (
        <div className="card space-y-5 p-5">
          <label className="block text-sm text-muted" htmlFor="name">
            what should we call you
          </label>
          <input id="name" data-testid="guest-name" className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="your name" />
          <div className="flex flex-wrap gap-2">
            {CURATED_TOKENS.map((item) => (
              <button key={item.address} type="button" className="chip" data-on={token === item.address} data-testid={`token-${item.symbol}`} onClick={() => setToken(item.address)}>
                {item.symbol}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            {([5, 15, 60] as const).map((minutes) => (
              <button key={minutes} type="button" className="chip" data-on={horizon === minutes} data-testid={`horizon-${minutes}`} onClick={() => setHorizon(minutes)}>
                {minutes}m
              </button>
            ))}
          </div>
          <div className="flex items-end justify-between">
            <div>
              <p className="text-sm text-muted">live {symbol}</p>
              <p className="price text-4xl" data-testid="live-price">{price?.priceUsd != null ? formatUsd(price.priceUsd) : "…"}</p>
              {price?.change24h != null && <p className="text-sm text-muted">{price.change24h.toFixed(2)}% 24h</p>}
            </div>
            <Mascot className="h-14 w-14" />
          </div>
          <LineChart points={candles.map((c) => ({ x: c.timestamp, y: c.close }))} />
          <Attribution />
          <PriceDial live={price?.priceUsd ?? null} value={guess} onChange={setGuess} />
          {error && <p className="text-sm">{error}</p>}
          <button className="btn btn-primary w-full" type="button" data-testid="submit-guess" disabled={busy || !name.trim()} onClick={submit}>
            {busy ? "sealing" : "seal this call"}
          </button>
        </div>
      )}
      {round && round.status === "open" && (
        <div className="card space-y-4 p-5" data-testid="practice-waiting">
          <p className="text-sm text-muted">sealed. no edits. the candle closes in</p>
          <Countdown to={round.settlesAt} now={clock} />
          <p className="price text-2xl">you called {formatUsd(round.guess)}</p>
          <p className="text-sm text-muted">we wait two extra minutes so the 1-minute candle can land.</p>
        </div>
      )}
      {round && round.status !== "open" && (
        <div className="card space-y-4 p-5" data-testid="practice-result">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted">{round.status === "cancelled" ? "called off" : "your score"}</p>
              <p className="display text-6xl">{round.points ?? 0}</p>
            </div>
            <Mascot mood={(round.points ?? 0) > 0 ? "win" : "lose"} className="h-16 w-16" />
          </div>
          <p>{round.evidence}</p>
          {round.error != null && <p>you were {formatError(round.error)} off. streak {round.streak}.</p>}
          <ScoreGauge points={round.points ?? 0} />
          {round.promptFriends && (
            <div className="rounded-2xl bg-blush p-4">
              <p>play your friends: create a room</p>
              <Link href="/create" className="btn btn-primary mt-3">
                create a room
              </Link>
            </div>
          )}
          <button className="btn btn-ghost" type="button" onClick={() => setRound(null)}>
            play again
          </button>
          <Attribution />
        </div>
      )}
      {pool && <span className="sr-only">{pool}</span>}
    </div>
  )
}

function ScoreGauge({ points }: { points: number }) {
  const pct = Math.max(0, Math.min(1, points / 125))
  return (
    <div className="h-3 overflow-hidden rounded-full bg-line" aria-label="score gauge">
      <div className="h-full bg-ink" style={{ width: `${pct * 100}%` }} />
    </div>
  )
}
