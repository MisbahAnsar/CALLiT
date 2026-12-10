import { describe, expect, it } from "vitest"
import { GuessError } from "../lib/guess"
import { assertGuessAllowed } from "../lib/guess-rules"
import { toPublicGuesses } from "../lib/room-view"

const now = new Date("2026-06-01T12:00:00Z")
const closesAt = new Date("2026-06-01T13:00:00Z")

describe("guess rules", () => {
  it("rejects a guess after closes_at and a duplicate", () => {
    expect(() =>
      assertGuessAllowed({ now: new Date(closesAt.getTime() + 1), closesAt, alreadyGuessed: false, playerCount: 1, walletInRoom: true }),
    ).toThrow(GuessError)
    expect(() => assertGuessAllowed({ now, closesAt, alreadyGuessed: true, playerCount: 1, walletInRoom: true })).toThrow(/already called/)
    expect(() => assertGuessAllowed({ now, closesAt, alreadyGuessed: false, playerCount: 50, walletInRoom: false })).toThrow(/full/)
    expect(() => assertGuessAllowed({ now, closesAt, alreadyGuessed: false, playerCount: 50, walletInRoom: true })).not.toThrow()
  })

  it("hides other numbers before close and publishes them after", () => {
    const guesses = [
      {
        wallet: "alice",
        createdAt: now,
        guessScaled: "1",
        salt: "ab".repeat(32),
        commitment: "cd".repeat(32),
        memoSignature: "sig",
      },
    ]
    expect(toPublicGuesses(guesses, "bob", now, closesAt)[0].sealed).toBe(true)
    expect(toPublicGuesses(guesses, "bob", now, closesAt)[0].guessScaled).toBeUndefined()
    expect(toPublicGuesses(guesses, "alice", now, closesAt)[0].guessScaled).toBe("1")
    expect(toPublicGuesses(guesses, "bob", new Date(closesAt.getTime() + 1), closesAt)[0].salt).toBe("ab".repeat(32))
  })
})
