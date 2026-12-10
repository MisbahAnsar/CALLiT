"use client"

import { useCallback, useEffect, useState } from "react"
import { Transaction } from "@solana/web3.js"
import { commitmentHex, randomSalt } from "@/lib/commitment"
import { explorerTxUrl } from "@/lib/explorer"
import { formatError, formatUsd, shortWallet } from "@/lib/format"
import { Attribution } from "@/components/attribution"
import { LineChart } from "@/components/chart"
import { Countdown, useServerNow } from "@/components/countdown"
import { Mascot } from "@/components/mascot"
import { PriceDial } from "@/components/price-dial"
import { Reveal, type RevealGuess } from "@/components/reveal"
import { playTone } from "@/components/sound"
import { useCallitWallet } from "@/components/wallet"

type Guess = {
  wallet: string
  createdAt: string
  sealed: boolean
  guess?: number
  guessScaled?: string
  salt?: string
  commitment?: string
  memoSignature?: string
  error: number | null
  points: number | null
  place: number | null
  isWinner: boolean
}

type RoomPayload = {
  serverNow: string
  phase: "open" | "sealed" | "settling" | "revealed" | "cancelled"
  viewer: string | null
  room: {
    id: string
    code: string
    hostWallet: string
    tokenSymbol: string
    tokenAddress: string
    poolAddress: string
    closesAt: string
    settlesAt: string
    playerCount: number
    guessedCount: number
  }
  guesses: Guess[]
  settlement: { price: number | null; evidence: string | null; cancelled: boolean; candle: { timestamp: number } | null } | null
}

export function RoomClient({ code }: { code: string }) {
  const { wallet, signTransaction } = useCallitWallet()
  const [room, setRoom] = useState<RoomPayload | null>(null)
  const [price, setPrice] = useState<number | null>(null)
  const [change, setChange] = useState<number | null>(null)
  const [candles, setCandles] = useState<{ timestamp: number; close: number }[]>([])
  const [guess, setGuess] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const [checked, setChecked] = useState<string | null>(null)
  const clock = useServerNow(room?.serverNow)

  const load = useCallback(async () => {
    const next = await fetch(`/api/rooms/${code}`).then((res) => res.json())
    if (next.error) {
      setError(next.error)
      return
    }
    setRoom(next)
  }, [code])

  useEffect(() => {
    const boot = setTimeout(() => void load(), 0)
    const id = setInterval(() => void load(), 5000)
    return () => {
      clearTimeout(boot)
      clearInterval(id)
    }
  }, [load])

  const tokenAddress = room?.room.tokenAddress
  const poolAddress = room?.room.poolAddress
  useEffect(() => {
    if (!tokenAddress || !poolAddress) return
    fetch(`/api/prices?addresses=${tokenAddress}`)
      .then((res) => res.json())
      .then((body) => {
        const row = body.prices?.[0]
        setPrice(row?.priceUsd ?? null)
        setChange(row?.change24h ?? null)
      })
      .catch(() => undefined)
    fetch(`/api/chart?pool=${poolAddress}&token=${tokenAddress}`)
      .then((res) => res.json())
      .then((body) => setCandles(body.candles ?? []))
      .catch(() => undefined)
  }, [tokenAddress, poolAddress])

  const mine = room?.guesses.find((item) => item.wallet === wallet && item.guess != null)
  const link = typeof window === "undefined" ? `/r/${code}` : `${window.location.origin}/r/${code}`

  async function submit() {
    if (!room || !wallet) return
    setBusy(true)
    setError(null)
    try {
      const salt = randomSalt()
      const commitment = await commitmentHex(room.room.id, wallet, (await import("@/lib/guess")).toGuessScaled(guess), salt)
      const prepared = await fetch(`/api/rooms/${code}/guess/prepare`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ commitment }),
      })
      const prepBody = await prepared.json()
      if (!prepared.ok) throw new Error(prepBody.error ?? "could not prepare")
      const tx = Transaction.from(fromB64(prepBody.transaction))
      const signed = await signTransaction(tx)
      const raw = signed.serialize({ requireAllSignatures: false, verifySignatures: false })
      const sent = await fetch(`/api/rooms/${code}/guess`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ guess, salt, signedTransaction: toB64(raw) }),
      })
      const body = await sent.json()
      if (!sent.ok) throw new Error(body.error ?? "guess rejected")
      playTone("tick")
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : "could not seal the guess")
    } finally {
      setBusy(false)
    }
  }

  async function verify(item: Guess) {
    if (!room || !item.guessScaled || !item.salt || !item.commitment) return
    const next = await commitmentHex(room.room.id, item.wallet, item.guessScaled, item.salt)
    setChecked(next === item.commitment ? `${shortWallet(item.wallet)} matches the memo` : `${shortWallet(item.wallet)} does not match`)
  }

  if (!room) return <p className="pt-10 text-muted">{error ?? "opening the room…"}</p>

  const revealGuesses: RevealGuess[] = room.guesses
    .filter((item) => item.guess != null)
    .map((item) => ({
      wallet: item.wallet,
      guess: item.guess as number,
      error: item.error,
      points: item.points,
      isWinner: item.isWinner,
      place: item.place,
      createdAt: item.createdAt,
    }))

  return (
    <div className="space-y-6 pt-2">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted" data-testid="room-state">
            {room.phase} · {room.room.guessedCount}/50 called
          </p>
          <h1 className="display text-5xl sm:text-7xl">{room.room.tokenSymbol}</h1>
          <p className="price text-3xl">{price != null ? formatUsd(price) : "…"}</p>
          {change != null && <p className="text-sm text-muted">{change.toFixed(2)}% 24h</p>}
        </div>
        <Mascot mood={room.phase === "revealed" ? "win" : room.phase === "cancelled" ? "lose" : "idle"} className="h-16 w-16" />
      </div>
      <div className="card space-y-4 p-5">
        <LineChart points={candles.map((c) => ({ x: c.timestamp, y: c.close }))} />
        <Attribution />
        <div className="flex flex-wrap items-center gap-3">
          <button
            className="btn btn-ghost"
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(link)
              setCopied(true)
            }}
          >
            {copied ? "link copied" : "copy invite"}
          </button>
          <p className="price text-sm text-muted">{link}</p>
        </div>
      </div>
      {room.phase === "open" && (
        <div className="card space-y-4 p-5">
          <p className="text-sm text-muted">guesses close in</p>
          <Countdown to={room.room.closesAt} now={clock} />
          {mine ? (
            <p className="price text-2xl">you called {formatUsd(mine.guess as number)}. it stays sealed.</p>
          ) : wallet ? (
            <>
              <PriceDial live={price} value={guess} onChange={setGuess} />
              {error && <p>{error}</p>}
              <button className="btn btn-primary" type="button" data-testid="seal-guess" disabled={busy} onClick={submit}>
                {busy ? "sealing" : "seal it"}
              </button>
              <p className="text-sm text-muted">one guess. the server pays the memo fee. you need no sol.</p>
            </>
          ) : (
            <p>connect a wallet to call it. new here? practice needs no wallet.</p>
          )}
        </div>
      )}
      {room.phase === "sealed" && (
        <div className="card space-y-4 p-5" data-testid="sealed">
          <p>guesses are sealed. the price lands in</p>
          <Countdown to={room.room.settlesAt} now={clock} />
        </div>
      )}
      {room.phase === "settling" && <p className="card p-5">reading the candle… if it is missing, we try again. after six hours with no candle, the room is called off.</p>}
      {room.phase === "cancelled" && <p className="card p-5">we could not read a matching candle, so nobody is scored. {room.settlement?.evidence}</p>}
      {room.phase === "revealed" && room.settlement?.price != null && (
        <Reveal symbol={room.room.tokenSymbol} price={room.settlement.price} guesses={revealGuesses} evidence={room.settlement.evidence} />
      )}
      {room.phase !== "open" && (
        <div className="card space-y-3 p-5">
          <h2 className="display text-3xl">the calls</h2>
          {room.guesses.map((item) => (
            <div key={item.wallet} className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-2">
              <span className="price">{shortWallet(item.wallet)}</span>
              <span className="price">{item.guess != null ? formatUsd(item.guess) : "sealed"}</span>
              {item.error != null && <span>{formatError(item.error)}</span>}
              {item.salt && (
                <button className="chip" type="button" data-testid={`verify-${item.wallet.slice(0, 4)}`} onClick={() => verify(item)}>
                  verify
                </button>
              )}
              {item.memoSignature && (
                <a className="text-sm underline" href={explorerTxUrl(item.memoSignature)} target="_blank" rel="noreferrer">
                  explorer
                </a>
              )}
            </div>
          ))}
          {checked && <p data-testid="verify-result">{checked}</p>}
        </div>
      )}
    </div>
  )
}

function fromB64(value: string): Uint8Array {
  const binary = atob(value)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return bytes
}

function toB64(bytes: Uint8Array): string {
  let binary = ""
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}
