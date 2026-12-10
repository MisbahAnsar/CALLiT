import { type Candle, selectSettlementCandle, settlementAction, SETTLE_DELAY_MS } from "./candles"
import { settlementEvidence } from "./format"

export type SettlementRecord = {
  price: number | null
  candle: Candle | null
  cancelled: boolean
  evidence: string
}

export type SettlementDecision = {
  action: "existing" | "too_early" | "retry" | "cancel" | "settle"
  record: SettlementRecord | null
}

export function decideSettlement(input: {
  now: Date
  settlesAt: Date
  symbol: string
  existing: SettlementRecord | null
  candles: Candle[] | null
}): SettlementDecision {
  if (input.existing) return { action: "existing", record: input.existing }

  const settlesAtMs = input.settlesAt.getTime()
  const nowMs = input.now.getTime()
  if (nowMs < settlesAtMs + SETTLE_DELAY_MS) return { action: "too_early", record: null }

  const settlesAtSec = Math.floor(settlesAtMs / 1000)
  const selection = input.candles ? selectSettlementCandle(input.candles, settlesAtSec) : { status: "missing" as const }
  const action = settlementAction(nowMs, settlesAtMs, selection)

  if (action === "cancel") {
    return {
      action: "cancel",
      record: {
        price: null,
        candle: selection.status === "wrong_timestamp" ? selection.candle : null,
        cancelled: true,
        evidence: "no matching candle was available for 6 hours, so this room was cancelled",
      },
    }
  }
  if (action !== "settle" || selection.status !== "ok") return { action: "retry", record: null }

  return {
    action: "settle",
    record: {
      price: selection.candle.close,
      candle: selection.candle,
      cancelled: false,
      evidence: settlementEvidence(input.symbol, selection.candle.close, selection.candle.timestamp),
    },
  }
}
