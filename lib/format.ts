export function formatPrice(price: number): string {
  if (!Number.isFinite(price)) return "—"
  const abs = Math.abs(price)
  const max = abs >= 1000 ? 2 : abs >= 1 ? 4 : abs >= 0.0001 ? 6 : 8
  return price.toFixed(max).replace(/\.?0+$/, "")
}

export function formatError(error: number): string {
  return `${(error * 100).toFixed(2)}%`
}

export function formatUsd(price: number): string {
  return `$${formatPrice(price)}`
}

function utcClock(date: Date): string {
  return date.toISOString().slice(11, 16)
}

export function settlementEvidence(symbol: string, price: number, candleStartSec: number): string {
  const start = new Date(candleStartSec * 1000)
  const end = new Date((candleStartSec + 60) * 1000)
  return `${symbol} closed at ${formatUsd(price)} in the 1-minute candle ${utcClock(start)} to ${utcClock(end)} UTC, data by CoinGecko`
}

export function shortWallet(wallet: string): string {
  if (wallet.length <= 8) return wallet
  return `${wallet.slice(0, 4)}…${wallet.slice(-4)}`
}

export const ROOM_CODE_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"

export function roomCode(bytes = crypto.getRandomValues(new Uint8Array(6))): string {
  return [...bytes].map((byte) => ROOM_CODE_ALPHABET[byte % ROOM_CODE_ALPHABET.length]).join("")
}
