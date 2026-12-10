"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { CURATED_TOKENS } from "@/lib/tokens"
import { Attribution } from "@/components/attribution"
import { useCallitWallet } from "@/components/wallet"

type Hit = { address: string; symbol: string; name: string; tradable?: boolean }

export default function CreatePage() {
  const router = useRouter()
  const { wallet } = useCallitWallet()
  const [token, setToken] = useState(CURATED_TOKENS[0].address)
  const [query, setQuery] = useState("")
  const [hits, setHits] = useState<Hit[]>([])
  const [hot, setHot] = useState<Hit[]>([])
  const [preset, setPreset] = useState<"tonight" | "tomorrow" | "friday" | "custom">("tonight")
  const [closesAt, setClosesAt] = useState("")
  const [settlesAt, setSettlesAt] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const escrow = Boolean(process.env.NEXT_PUBLIC_ESCROW_PROGRAM_ID)

  useEffect(() => {
    fetch("/api/tokens/trending")
      .then((res) => res.json())
      .then((body) => setHot(body.tokens ?? []))
      .catch(() => undefined)
  }, [])

  useEffect(() => {
    if (query.trim().length < 2) return
    const id = setTimeout(() => {
      fetch(`/api/tokens/search?q=${encodeURIComponent(query.trim())}`)
        .then((res) => res.json())
        .then((body) => setHits(body.tokens ?? []))
        .catch(() => setHits([]))
    }, 250)
    return () => clearTimeout(id)
  }, [query])

  async function create() {
    setBusy(true)
    setError(null)
    const res = await fetch("/api/rooms", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(
        preset === "custom" ? { tokenAddress: token, closesAt: toUtc(closesAt), settlesAt: toUtc(settlesAt) } : { tokenAddress: token, preset },
      ),
    })
    const body = await res.json()
    setBusy(false)
    if (!res.ok) {
      setError(body.error ?? "could not create the room")
      return
    }
    router.push(`/r/${body.code}`)
  }

  return (
    <div className="mx-auto max-w-xl space-y-6 pt-4">
      <div>
        <p className="text-sm text-muted">host a room</p>
        <h1 className="display text-5xl">pick a token and a clock.</h1>
      </div>
      {!wallet && <p className="card p-4 text-sm">connect a wallet to host. it is a free sign-in. guessing needs no sol.</p>}
      <div className="card space-y-5 p-5">
        <div className="flex flex-wrap gap-2">
          {CURATED_TOKENS.map((item) => (
            <button key={item.address} className="chip" type="button" data-on={token === item.address} data-testid={`create-${item.symbol}`} onClick={() => setToken(item.address)}>
              {item.symbol}
            </button>
          ))}
        </div>
        <input className="field" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="search any solana token" aria-label="search tokens" />
        {hits.length > 0 && (
          <ul className="space-y-2">
            {hits.map((hit) => (
              <li key={hit.address}>
                <button className="chip w-full justify-between" type="button" disabled={hit.tradable === false} onClick={() => setToken(hit.address)}>
                  {hit.symbol} · {hit.name}
                  {hit.tradable === false ? " · too thin" : ""}
                </button>
              </li>
            ))}
          </ul>
        )}
        {hot.length > 0 && (
          <div>
            <p className="mb-2 text-sm text-muted">hot right now</p>
            <div className="flex flex-wrap gap-2">
              {hot.slice(0, 6).map((hit) => (
                <button key={hit.address} className="chip" type="button" onClick={() => setToken(hit.address)}>
                  {hit.symbol}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {(["tonight", "tomorrow", "friday", "custom"] as const).map((item) => (
            <button key={item} className="chip" type="button" data-on={preset === item} data-testid={`preset-${item}`} onClick={() => setPreset(item)}>
              {item}
            </button>
          ))}
        </div>
        {preset === "custom" && (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm text-muted">
              guesses close, utc
              <input className="field mt-1" value={closesAt} onChange={(e) => setClosesAt(e.target.value)} placeholder="2026-06-01T13:00" />
            </label>
            <label className="text-sm text-muted">
              settles, utc
              <input className="field mt-1" value={settlesAt} onChange={(e) => setSettlesAt(e.target.value)} placeholder="2026-06-01T15:00" />
            </label>
          </div>
        )}
        <p className="text-sm text-muted">tonight closes in an hour and settles in three. friday closes thursday 20:00 utc. settlement is at least 10 minutes later. 50 players max.</p>
        {escrow && <p className="rounded-2xl bg-gold/50 p-3 text-sm">devnet only, test sol, no real money. pots stay off unless you opt in later.</p>}
        {error && <p>{error}</p>}
        <button className="btn btn-primary w-full" type="button" data-testid="create-submit" disabled={!wallet || busy} onClick={create}>
          {busy ? "creating" : "create the room"}
        </button>
        <Attribution />
      </div>
    </div>
  )
}

function toUtc(value: string): string {
  if (value.endsWith("Z")) return value
  return `${value}:00.000Z`
}
