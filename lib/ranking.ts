import { fromGuessScaled } from "./guess"

export type GuessInput = {
  wallet: string
  guessScaled: string | null
}

export type RankedGuess = {
  wallet: string
  guessScaled: string | null
  guess: number | null
  error: number | null
  points: number
  place: number | null
  isWinner: boolean
}

export function basePoints(error: number): number {
  return Math.max(0, Math.round(100 - 2000 * error))
}

export function pointsFor(error: number, isWinner: boolean): number {
  return basePoints(error) + (isWinner ? 25 : 0)
}

function errorKey(error: number): number {
  return Math.round(error * 1e12)
}

export function rankGuesses(guesses: GuessInput[], price: number): RankedGuess[] {
  if (!(price > 0) || !Number.isFinite(price)) {
    throw new Error("settlement price must be positive")
  }

  const ranked: RankedGuess[] = guesses.map((guess) => {
    if (guess.guessScaled == null) {
      return {
        wallet: guess.wallet,
        guessScaled: null,
        guess: null,
        error: null,
        points: 0,
        place: null,
        isWinner: false,
      }
    }
    const value = fromGuessScaled(guess.guessScaled)
    const error = Math.abs(value - price) / price
    return {
      wallet: guess.wallet,
      guessScaled: guess.guessScaled,
      guess: value,
      error,
      points: 0,
      place: null,
      isWinner: false,
    }
  })

  const played = ranked.filter((row) => row.error != null)
  if (played.length === 0) return ranked

  const best = Math.min(...played.map((row) => row.error as number))
  const bestKey = errorKey(best)
  for (const row of played) {
    const winner = errorKey(row.error as number) === bestKey
    row.isWinner = winner
    row.points = pointsFor(row.error as number, winner)
  }

  const ordered = [...played].sort(
    (a, b) => (a.error as number) - (b.error as number) || a.wallet.localeCompare(b.wallet),
  )
  let place = 1
  for (let index = 0; index < ordered.length; index += 1) {
    if (index > 0 && errorKey(ordered[index].error as number) !== errorKey(ordered[index - 1].error as number)) {
      place = index + 1
    }
    ordered[index].place = place
  }

  return ranked
}
