import Link from "next/link"
import { Mascot } from "@/components/mascot"
import { RevealDemo } from "@/components/reveal-demo"

export default function HomePage() {
  return (
    <div className="space-y-10 pt-6 sm:pt-12">
      <section className="grid items-end gap-8 sm:grid-cols-[1.3fr_0.7fr]">
        <div className="space-y-6">
          <p className="text-sm uppercase tracking-[0.18em] text-muted">a room. a token. one number.</p>
          <h1 className="display max-w-xl text-6xl sm:text-8xl">
            guess the price.
            <br />
            closest wins.
          </h1>
          <p className="max-w-md text-lg leading-8 text-muted">
            seal a usd call before the clock runs out. when the candle closes, the nearest guess takes it. no sol needed to play.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/practice" className="btn btn-primary" data-testid="practice-now">
              practice now
            </Link>
            <Link href="/create" className="btn btn-ghost" data-testid="create-room">
              create a room
            </Link>
          </div>
        </div>
        <div className="flex items-end justify-start sm:justify-end">
          <Mascot className="h-28 w-28" />
        </div>
      </section>
      <RevealDemo />
      <section className="grid gap-4 sm:grid-cols-3">
        {[
          ["1. pick a token", "sol, jup, bonk, or any solana token with real liquidity."],
          ["2. seal a number", "one guess. it is hashed onchain before anyone can see it."],
          ["3. the candle decides", "the 1-minute close at settle time. closest error wins."],
        ].map(([title, body]) => (
          <article key={title} className="card p-5">
            <h2 className="display text-3xl">{title}</h2>
            <p className="mt-3 text-sm leading-6 text-muted">{body}</p>
          </article>
        ))}
      </section>
    </div>
  )
}
