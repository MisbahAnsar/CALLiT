"use client"

import { useState } from "react"
import { Reveal } from "./reveal"

const GUESSES = [
  { wallet: "Alice1111111111111111111111111111111111", guess: 138.2, error: 0.028, points: 69, isWinner: false, place: 3 },
  { wallet: "Bea222222222222222222222222222222222222", guess: 142.2, error: 0.00012, points: 125, isWinner: true, place: 1 },
  { wallet: "Cam333333333333333333333333333333333333", guess: 141.4, error: 0.0055, points: 89, isWinner: false, place: 2 },
]

export function RevealDemo() {
  const [play, setPlay] = useState(0)
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted">a sample reveal. not a live room.</p>
        <button className="chip" type="button" onClick={() => setPlay((n) => n + 1)}>
          replay
        </button>
      </div>
      <Reveal key={play} symbol="SOL" price={142.1834} guesses={GUESSES} evidence="SOL closed at $142.1834 in the 1-minute candle 19:59 to 20:00 UTC, data by CoinGecko" />
    </section>
  )
}
