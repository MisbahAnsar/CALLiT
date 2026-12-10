export type Candle = {
  timestamp: number
  open: number
  high: number
  low: number
  close: number
  volume: number
}

export const SETTLE_DELAY_MS = 120_000
export const CANCEL_AFTER_MS = 6 * 60 * 60 * 1000

export function expectedCandleStart(settlesAtSec: number): number {
  return settlesAtSec - 60
}

export type CandleSelection =
  | { status: "ok"; candle: Candle }
  | { status: "missing" }
  | { status: "wrong_timestamp"; candle: Candle }

export function selectSettlementCandle(candles: Candle[], settlesAtSec: number): CandleSelection {
  if (candles.length === 0) return { status: "missing" }
  const candle = candles[0]
  if (candle.timestamp !== expectedCandleStart(settlesAtSec)) {
    return { status: "wrong_timestamp", candle }
  }
  if (!Number.isFinite(candle.close) || candle.close <= 0) {
    return { status: "missing" }
  }
  return { status: "ok", candle }
}

export type SettleAction = "too_early" | "settle" | "retry" | "cancel"

export function settlementAction(
  nowMs: number,
  settlesAtMs: number,
  selection: CandleSelection | null,
): SettleAction {
  if (nowMs < settlesAtMs + SETTLE_DELAY_MS) return "too_early"
  if (!selection || selection.status !== "ok") {
    return nowMs >= settlesAtMs + CANCEL_AFTER_MS ? "cancel" : "retry"
  }
  return "settle"
}
