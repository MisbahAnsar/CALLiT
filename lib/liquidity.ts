export const MIN_RESERVE_USD = 100_000
export const MIN_VOLUME_H24_USD = 50_000

export function passesLiquidity(reserveInUsd: number, volumeH24Usd: number): boolean {
  return (
    Number.isFinite(reserveInUsd) &&
    Number.isFinite(volumeH24Usd) &&
    reserveInUsd >= MIN_RESERVE_USD &&
    volumeH24Usd >= MIN_VOLUME_H24_USD
  )
}

export class LiquidityError extends Error {
  constructor(message = "that token is too thin to play with") {
    super(message)
    this.name = "LiquidityError"
  }
}

export type PoolCandidate = {
  address: string
  reserveInUsd: number
  volumeH24Usd: number
}

export function pickTopPool<T extends PoolCandidate>(pools: T[]): T | null {
  const top = pools[0]
  if (!top || !passesLiquidity(top.reserveInUsd, top.volumeH24Usd)) return null
  return top
}
