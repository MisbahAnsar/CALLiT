import { describe, expect, it } from "vitest"
import { selectSettlementCandle, settlementAction } from "../lib/candles"
import { decideSettlement } from "../lib/settlement"

const candle = { timestamp: 1000, open: 1, high: 2, low: 0.5, close: 1.5, volume: 10 }

describe("settlement candle", () => {
  it("accepts the candle that starts exactly 60 seconds before settle", () => {
    expect(selectSettlementCandle([candle], 1060)).toEqual({ status: "ok", candle })
  })

  it("treats a missing candle as retry, then cancel after 6 hours", () => {
    expect(selectSettlementCandle([], 1060).status).toBe("missing")
    const settlesAt = new Date(1_060_000)
    expect(settlementAction(settlesAt.getTime() + 130_000, settlesAt.getTime(), { status: "missing" })).toBe("retry")
    expect(settlementAction(settlesAt.getTime() + 6 * 60 * 60 * 1000, settlesAt.getTime(), { status: "missing" })).toBe("cancel")
  })

  it("accepts an empty interval filled with the previous close", () => {
    const empty = { ...candle, volume: 0, close: 1.25 }
    expect(selectSettlementCandle([empty], 1060)).toEqual({ status: "ok", candle: empty })
  })

  it("rejects a candle with the wrong timestamp", () => {
    expect(selectSettlementCandle([{ ...candle, timestamp: 999 }], 1060).status).toBe("wrong_timestamp")
  })

  it("is idempotent once a settlement exists", () => {
    const existing = { price: 1.5, candle, cancelled: false, evidence: "locked" }
    const again = decideSettlement({
      now: new Date(1_060_000 + 200_000),
      settlesAt: new Date(1_060_000),
      symbol: "SOL",
      existing,
      candles: [{ ...candle, close: 99 }],
    })
    expect(again).toEqual({ action: "existing", record: existing })
  })

  it("cancels when the candle is still missing 6 hours later", () => {
    const decision = decideSettlement({
      now: new Date(1_060_000 + 6 * 60 * 60 * 1000),
      settlesAt: new Date(1_060_000),
      symbol: "SOL",
      existing: null,
      candles: [],
    })
    expect(decision.action).toBe("cancel")
    expect(decision.record?.cancelled).toBe(true)
  })
})
