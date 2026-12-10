import "server-only"
import { getSettlementCandles, getToken, getTopPool } from "./coingecko"
import { dueRoomIds, getPractice, getRoomBundle, listPractice, savePracticeResult, saveSettlement } from "./db/queries"
import { LiquidityError, pickTopPool } from "./liquidity"
import { fromGuessScaled } from "./guess"
import { pointsFor } from "./ranking"
import { practiceSettleAt, type RoomWindow, presets, assertRoomWindow } from "./schedule"
import { decideSettlement, type SettlementRecord } from "./settlement"
import { cleanSymbol, HttpError, safeImage } from "./http"
import { now } from "./time"
import { CURATED_TOKENS } from "./tokens"

export async function resolvePlayableToken(address: string) {
  const [token, pool] = await Promise.all([getToken(address), getTopPool(address)])
  const picked = pickTopPool(pool ? [pool] : [])
  if (!picked) throw new LiquidityError()
  return {
    address: token.address || address,
    symbol: cleanSymbol(token.symbol),
    name: token.name.slice(0, 48),
    imageUrl: safeImage(token.imageUrl),
    poolAddress: picked.address,
  }
}

export function windowFromInput(input: { preset?: string; closesAt?: string; settlesAt?: string }, current = now()): RoomWindow {
  if (input.preset === "tonight" || input.preset === "tomorrow" || input.preset === "friday") {
    return presets(current)[input.preset]
  }
  if (!input.closesAt || !input.settlesAt) throw new HttpError("pick a time", 400)
  const closesAt = new Date(input.closesAt)
  const settlesAt = new Date(input.settlesAt)
  if (Number.isNaN(closesAt.getTime()) || Number.isNaN(settlesAt.getTime())) throw new HttpError("those times are not valid", 400)
  assertRoomWindow(closesAt, settlesAt, current)
  return { closesAt, settlesAt }
}

export async function settleRoomCode(code: string, current = now()) {
  const bundle = await getRoomBundle(code)
  if (!bundle || bundle.settlement) return bundle
  const record = await decideAndFetch(bundle.room.poolAddress, bundle.room.tokenAddress, bundle.room.tokenSymbol, bundle.room.settlesAt, current)
  if (!record) return bundle
  await saveSettlement(
    bundle.room.id,
    record,
    bundle.guesses.map((guess) => ({ wallet: guess.wallet, guessScaled: guess.guessScaled })),
  )
  return getRoomBundle(code)
}

async function decideAndFetch(
  pool: string,
  token: string,
  symbol: string,
  settlesAt: Date,
  current: Date,
): Promise<SettlementRecord | null> {
  if (current.getTime() < settlesAt.getTime() + 120_000) return null
  let candles = null
  try {
    candles = await getSettlementCandles(pool, token, Math.floor(settlesAt.getTime() / 1000))
  } catch {
    candles = null
  }
  const decision = decideSettlement({ now: current, settlesAt, symbol, existing: null, candles })
  if (decision.action === "settle" || decision.action === "cancel") return decision.record
  return null
}

export async function settleDue(current = now()): Promise<{ settled: number; skipped: number }> {
  const cutoff = new Date(current.getTime() - 120_000)
  const ids = await dueRoomIds(cutoff)
  let settled = 0
  for (const id of ids) {
    const bundle = await roomBundleById(id)
    if (!bundle) continue
    const done = await settleRoomCode(bundle.room.code, current)
    if (done?.settlement) settled += 1
  }
  return { settled, skipped: ids.length - settled }
}

async function roomBundleById(id: string) {
  const { getDb } = await import("./db/index")
  const { rooms } = await import("./db/schema")
  const { eq } = await import("drizzle-orm")
  const [room] = await getDb().select().from(rooms).where(eq(rooms.id, id))
  if (!room) return null
  return getRoomBundle(room.code)
}

export async function settlePractice(id: string, guestId: string, current = now()) {
  const round = await getPractice(id)
  if (!round || round.guestId !== guestId) return null
  if (round.status !== "open") return round
  const record = await decideAndFetch(round.poolAddress, round.tokenAddress, round.tokenSymbol, round.settlesAt, current)
  if (!record) return round
  if (record.cancelled || record.price == null) {
    return savePracticeResult(id, {
      status: "cancelled",
      price: null,
      candle: record.candle,
      error: null,
      points: null,
      evidence: record.evidence,
      settledAt: current,
    })
  }
  const guess = fromGuessScaled(round.guessScaled)
  const error = Math.abs(guess - record.price) / record.price
  return savePracticeResult(id, {
    status: "revealed",
    price: record.price,
    candle: record.candle,
    error,
    points: pointsFor(error, true),
    evidence: record.evidence,
    settledAt: current,
  })
}

export function practiceWindow(horizon: 5 | 15 | 60, current = now()) {
  return practiceSettleAt(current, horizon)
}

export async function practiceStats(guestId: string) {
  const rounds = await listPractice(guestId)
  let streak = 0
  for (const round of rounds) {
    if (round.status === "revealed" && (round.points ?? 0) > 0) streak += 1
    else if (round.status === "open") continue
    else break
  }
  return { played: rounds.filter((round) => round.status !== "open").length, streak }
}

export function curatedAddresses() {
  return CURATED_TOKENS
}
