export type RoomGuessRecord = {
  wallet: string
  createdAt: Date
  guessScaled: string
  salt: string
  commitment: string
  memoSignature: string
}

export type PublicGuess = {
  wallet: string
  createdAt: string
  sealed: boolean
  guessScaled?: string
  salt?: string
  commitment?: string
  memoSignature?: string
}

export function toPublicGuesses(
  guesses: RoomGuessRecord[],
  viewerWallet: string | null,
  now: Date,
  closesAt: Date,
): PublicGuess[] {
  const closed = now.getTime() > closesAt.getTime()
  return guesses.map((guess) => {
    const own = viewerWallet != null && guess.wallet === viewerWallet
    if (!closed && !own) {
      return { wallet: guess.wallet, createdAt: guess.createdAt.toISOString(), sealed: true }
    }
    return {
      wallet: guess.wallet,
      createdAt: guess.createdAt.toISOString(),
      sealed: false,
      guessScaled: guess.guessScaled,
      salt: guess.salt,
      commitment: guess.commitment,
      memoSignature: guess.memoSignature,
    }
  })
}

export type RoomPhase = "open" | "sealed" | "settling" | "revealed" | "cancelled"

export function roomPhase(input: {
  now: Date
  closesAt: Date
  settlesAt: Date
  settlement: { cancelled: boolean } | null
}): RoomPhase {
  if (input.settlement?.cancelled) return "cancelled"
  if (input.settlement) return "revealed"
  if (input.now.getTime() >= input.settlesAt.getTime()) return "settling"
  if (input.now.getTime() > input.closesAt.getTime()) return "sealed"
  return "open"
}
