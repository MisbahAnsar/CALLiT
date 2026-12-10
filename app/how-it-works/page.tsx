import { HashDemo } from "@/components/hash-demo"

export default function HowPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-8 pt-4">
      <div>
        <p className="text-sm text-muted">plain language</p>
        <h1 className="display text-6xl">how a call works.</h1>
      </div>
      <section className="card space-y-3 p-5">
        <h2 className="display text-3xl">the room</h2>
        <p>a host picks a solana token, a time when guessing closes, and a later time when the price is read. settlement is at least 10 minutes after close. both times are whole minutes in utc. up to 50 players. one guess each, and no edits.</p>
      </section>
      <section className="card space-y-3 p-5">
        <h2 className="display text-3xl">why you cannot see the other numbers</h2>
        <p>before the deadline, the room page only shows how many people have called it. the numbers stay on the server. each player also posts a hash of their number in a solana memo, so the call cannot be swapped later.</p>
      </section>
      <section className="card space-y-3 p-5">
        <h2 className="display text-3xl">the candle</h2>
        <p>the winning price is the close of the 1-minute candle that ends exactly at the settle time, from coingecko&apos;s onchain data for the pool chosen when the room was created. that pool never changes. we wait two minutes so the candle can land. if it is still missing six hours later, the room is cancelled and nobody scores.</p>
      </section>
      <section className="card space-y-3 p-5">
        <h2 className="display text-3xl">who wins</h2>
        <p>error is the absolute difference divided by the price. lowest error wins. an exact tie shares first place, and each tied winner gets the full 25 bonus. points are max(0, round(100 - 2000 × error)), plus 25 for first. people who never guessed get nothing.</p>
      </section>
      <section className="card space-y-3 p-5">
        <h2 className="display text-3xl">what you have to trust</h2>
        <p>the memo proves a commitment existed before the deadline, and after close anyone can recompute the hash. the server does see guesses while they are sealed, because it stores them. a dishonest operator could guess last with that knowledge. the memo stops the server from changing a published guess after the price is known. it does not make the operator blind.</p>
        <p>settlement is done by this server. the ranking rule is fixed, and running it twice gives the same result. the raw candle is shown so you can check coingecko. if an optional devnet pot is on, the onchain program trusts a settler key to name the winners. that is not trustless. pots are labeled devnet only, test sol, no real money, and stay hidden unless configured.</p>
      </section>
      <HashDemo />
    </div>
  )
}
