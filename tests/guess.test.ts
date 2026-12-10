import { describe, expect, it } from "vitest"
import { GuessError, fromGuessScaled, toGuessScaled } from "../lib/guess"

describe("guessScaled", () => {
  it("rounds half up to 8 decimal places", () => {
    expect(toGuessScaled("142.18")).toBe("14218000000")
    expect(toGuessScaled("1.2345678")).toBe("123456780")
    expect(toGuessScaled("0.000000015")).toBe("2")
    expect(fromGuessScaled(toGuessScaled("142.18"))).toBeCloseTo(142.18)
  })

  it("rejects more than 8 significant digits, zero, and junk", () => {
    expect(() => toGuessScaled("1.23456789")).toThrow(GuessError)
    expect(() => toGuessScaled("1.234567891")).toThrow(GuessError)
    expect(() => toGuessScaled("0")).toThrow(GuessError)
    expect(() => toGuessScaled("-1")).toThrow(GuessError)
    expect(() => toGuessScaled("abc")).toThrow(GuessError)
  })
})
