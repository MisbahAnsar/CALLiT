"use client"

import { useEffect, useState } from "react"
import confetti from "canvas-confetti"
import { useReducedMotion } from "framer-motion"
import { formatError, formatUsd, shortWallet } from "@/lib/format"
import { Attribution } from "./attribution"
import { LineChart } from "./chart"
import { Mascot } from "./mascot"
import { playTone } from "./sound"

export type RevealGuess = {
  wallet: string
  guess: number
  error: number | null
  points: number | null
  isWinner: boolean
  place: number | null
  createdAt?: string
}

export function Reveal({
  symbol,
  price,
  guesses,
  evidence,
  auto = true,
}: {
  symbol: string
  price: number
  guesses: RevealGuess[]
  evidence?: string | null
  auto?: boolean
}) {
  const reduce = useReducedMotion()
  const [shown, setShown] = useState(reduce || !auto ? guesses.length : 0)
  const [line, setLine] = useState(reduce || !auto)
  useEffect(() => {
    if (reduce || !auto) return
    const timers = guesses.map((_, index) => window.setTimeout(() => setShown(index + 1), 280 + index * 160))
    timers.push(window.setTimeout(() => setLine(true), 280 + guesses.length * 160 + 240))
    timers.push(
      window.setTimeout(() => {
        playTone("win")
        confetti({ particleCount: 90, spread: 70, origin: { y: 0.65 }, colors: ["#2b74d6", "#f6d7cc", "#f3d48a", "#d5efe3"] })
      }, 280 + guesses.length * 160 + 500),
    )
    return () => timers.forEach(clearTimeout)
  }, [auto, guesses, reduce])

  const visible = guesses.slice(0, shown)
  const markers = visible.map((guess, index) => ({
    x: index + 1,
    y: guess.guess,
    win: line && guess.isWinner,
  }))
  return (
    <div className="card space-y-5 p-5 sm:p-8" data-testid="reveal">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-muted">the call on {symbol}</p>
          <h2 className="display text-5xl text-gold sm:text-6xl">{line ? formatUsd(price) : "…"}</h2>
        </div>
        <Mascot mood={line ? "win" : "idle"} className="h-16 w-16" />
      </div>
      <LineChart points={visible.map((guess, index) => ({ x: index + 1, y: guess.guess }))} markers={markers} price={line ? price : null} highlight={line} />
      {line && evidence && <p className="text-sm leading-6 text-muted">{evidence}</p>}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[320px] text-left text-sm">
          <thead className="text-muted">
            <tr>
              <th className="py-2 font-medium">player</th>
              <th className="py-2 font-medium">guess</th>
              <th className="py-2 font-medium">error</th>
              <th className="py-2 font-medium">points</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((guess) => (
              <tr key={guess.wallet} className={guess.isWinner && line ? "bg-gold/40" : ""}>
                <td className="price py-2">{shortWallet(guess.wallet)}</td>
                <td className="price py-2">{formatUsd(guess.guess)}</td>
                <td className="py-2">{guess.error == null ? "—" : formatError(guess.error)}</td>
                <td className="py-2">{line ? guess.points ?? 0 : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Attribution />
    </div>
  )
}
