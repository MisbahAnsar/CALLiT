import dynamic from "next/dynamic"
import Link from "next/link"
import { LiveBoard } from "@/components/live-board"
import { RevealDemo } from "@/components/reveal-demo"

const Arena = dynamic(() => import("@/components/arena").then((mod) => mod.Arena), { ssr: false })

const steps = [
  ["01", "pick", "sol, jup, bonk, or any solana token deep enough that a thin pool cannot be pushed."],
  ["02", "seal", "one usd number. hashed into a solana memo before anyone else can see it. no sol required."],
  ["03", "candle", "the 1-minute close at the settle time. closest error wins. ties share first."],
]

export default function HomePage() {
  return (
    <div className="relative space-y-16 pt-4 sm:pt-8">
      <div className="pointer-events-none fixed inset-0 z-0">
        <Arena />
      </div>
      <section className="relative z-10 grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="rise space-y-6">
          <p className="hud">price call · solana devnet</p>
          <h1 className="display max-w-xl text-6xl sm:text-8xl">
            guess the price.
            <br />
            closest wins.
          </h1>
          <p className="max-w-md text-lg leading-8 text-muted">
            a room, a token, one number. seal it before the clock. when the candle closes, the nearest call takes the round.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/practice" className="btn btn-primary" data-testid="practice-now">
              practice now
            </Link>
            <Link href="/create" className="btn btn-ghost" data-testid="create-room">
              create a room
            </Link>
          </div>
          <div className="grid max-w-lg grid-cols-3 gap-4 pt-2">
            {[
              ["0", "sol to play"],
              ["1", "guess each"],
              ["50", "players max"],
            ].map(([n, label]) => (
              <div key={label}>
                <p className="price text-2xl text-gold">{n}</p>
                <p className="hud mt-1">{label}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="rise-late">
          <LiveBoard />
        </div>
      </section>

      <section className="relative z-10 grid gap-px overflow-hidden rounded-[22px] border border-line bg-line sm:grid-cols-3">
        {steps.map(([n, title, body]) => (
          <article key={n} className="bg-card p-5 sm:p-6">
            <p className="hud text-gold">{n}</p>
            <h2 className="display mt-3 text-4xl">{title}</h2>
            <p className="mt-3 text-sm leading-6 text-muted">{body}</p>
          </article>
        ))}
      </section>

      <section className="relative z-10 space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="hud">sample round</p>
            <h2 className="display text-5xl">the call.</h2>
          </div>
        </div>
        <RevealDemo />
      </section>
    </div>
  )
}
