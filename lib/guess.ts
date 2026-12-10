const GUESS_PATTERN = /^\d+(\.\d+)?$/

export class GuessError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "GuessError"
  }
}

export function countSignificantDigits(raw: string): number {
  const value = raw.trim()
  if (!GUESS_PATTERN.test(value)) {
    throw new GuessError("enter a positive usd number")
  }
  if (value.includes(".")) {
    const [intPart, frac] = value.split(".")
    const intNorm = intPart.replace(/^0+/, "")
    if (intNorm.length === 0) {
      return frac.replace(/^0+/, "").length
    }
    return intNorm.length + frac.length
  }
  const stripped = value.replace(/^0+/, "").replace(/0+$/, "")
  return stripped.length || 1
}

/** guessScaled = round(guess * 1e8), as an integer string. */
export function toGuessScaled(raw: string): string {
  const value = raw.trim()
  if (!GUESS_PATTERN.test(value)) {
    throw new GuessError("enter a positive usd number")
  }
  if (Number(value) <= 0) {
    throw new GuessError("guess must be positive")
  }
  const digits = countSignificantDigits(value)
  if (digits > 8) {
    throw new GuessError("use at most 8 significant digits")
  }
  const [intPart, frac = ""] = value.split(".")
  const padded = (frac + "000000000").slice(0, 9)
  const base = padded.slice(0, 8)
  const roundDigit = padded[8] ?? "0"
  let scaled = BigInt(intPart) * BigInt(100_000_000) + BigInt(base)
  if (roundDigit >= "5") scaled += BigInt(1)
  if (scaled <= BigInt(0)) {
    throw new GuessError("guess is too small to record")
  }
  return scaled.toString()
}

export function fromGuessScaled(guessScaled: string): number {
  if (!/^\d+$/.test(guessScaled)) {
    throw new GuessError("invalid scaled guess")
  }
  return Number(guessScaled) / 1e8
}
