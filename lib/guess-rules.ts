import { GuessError } from "./guess"

export const MAX_PLAYERS = 50

export function assertGuessAllowed(input: {
  now: Date
  closesAt: Date
  alreadyGuessed: boolean
  playerCount: number
  walletInRoom: boolean
}): void {
  if (input.now.getTime() > input.closesAt.getTime()) {
    throw new GuessError("guesses are closed")
  }
  if (input.alreadyGuessed) {
    throw new GuessError("you already called it")
  }
  if (!input.walletInRoom && input.playerCount >= MAX_PLAYERS) {
    throw new GuessError("this room is full")
  }
}
