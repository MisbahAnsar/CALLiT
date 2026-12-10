import { describe, expect, it } from "vitest"
import { toGuessScaled } from "../lib/guess"
import { rankGuesses } from "../lib/ranking"

function row(wallet: string, guess: string | null) {
  return { wallet, guessScaled: guess == null ? null : toGuessScaled(guess) }
}

describe("ranking and points", () => {
  it("scores a zero error as 125 and ranks the closest call first", () => {
    const ranked = rankGuesses([row("a", "100"), row("b", "110"), row("c", "90")], 100)
    const winner = ranked.find((item) => item.wallet === "a")
    expect(winner).toMatchObject({ error: 0, points: 125, place: 1, isWinner: true })
    expect(ranked.find((item) => item.wallet === "b")?.place).toBe(2)
  })

  it("shares first place and the full bonus on an exact tie", () => {
    const ranked = rankGuesses([row("a", "100"), row("b", "100"), row("c", "80")], 100)
    const tied = ranked.filter((item) => item.isWinner)
    expect(tied).toHaveLength(2)
    expect(tied.every((item) => item.points === 125 && item.place === 1)).toBe(true)
    expect(ranked.find((item) => item.wallet === "c")?.place).toBe(3)
  })

  it("gives huge errors no base points, but still the winner bonus if they are closest", () => {
    const ranked = rankGuesses([row("a", "1"), row("b", "1000")], 100)
    expect(ranked.find((item) => item.wallet === "a")).toMatchObject({ points: 25, isWinner: true })
    expect(ranked.find((item) => item.wallet === "b")?.points).toBe(0)
  })

  it("gives nothing to a player who did not guess", () => {
    const ranked = rankGuesses([row("a", "100"), row("b", null)], 100)
    expect(ranked.find((item) => item.wallet === "b")).toMatchObject({
      points: 0,
      place: null,
      isWinner: false,
      error: null,
    })
  })
})
