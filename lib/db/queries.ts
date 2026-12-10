import "server-only"
import { and, desc, eq, sql } from "drizzle-orm"
import type { Candle } from "../candles"
import { roomCode } from "../format"
import { GuessError } from "../guess"
import { rankGuesses } from "../ranking"
import type { SettlementRecord } from "../settlement"
import { getDb } from "./index"
import { guesses, players, practiceRounds, results, rooms, settlements } from "./schema"

function isUnique(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && (error as { code?: string }).code === "23505"
}

export async function insertRoom(input: {
  hostWallet: string
  tokenAddress: string
  tokenSymbol: string
  tokenName: string
  tokenImage: string | null
  poolAddress: string
  closesAt: Date
  settlesAt: Date
}) {
  const db = getDb()
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      const [room] = await db.insert(rooms).values({ ...input, code: roomCode() }).returning()
      await db.insert(players).values({ roomId: room.id, wallet: input.hostWallet })
      return room
    } catch (error) {
      if (isUnique(error) && attempt < 4) continue
      throw error
    }
  }
  throw new Error("could not mint a room code")
}

export async function getRoomByCode(code: string) {
  const db = getDb()
  const [room] = await db.select().from(rooms).where(eq(rooms.code, code.toLowerCase()))
  return room ?? null
}

export async function getRoomBundle(code: string) {
  const room = await getRoomByCode(code)
  if (!room) return null
  const db = getDb()
  const guessRows = await db.select().from(guesses).where(eq(guesses.roomId, room.id))
  const [settlement] = await db.select().from(settlements).where(eq(settlements.roomId, room.id))
  const playerRows = await db.select().from(players).where(eq(players.roomId, room.id))
  const resultRows = settlement && !settlement.cancelled ? await db.select().from(results).where(eq(results.roomId, room.id)) : []
  return { room, guesses: guessRows, settlement: settlement ?? null, players: playerRows, results: resultRows }
}

export async function saveGuess(input: {
  roomId: string
  wallet: string
  guessScaled: string
  salt: string
  commitment: string
  memoSignature: string
  now: Date
}) {
  const db = getDb()
  return db.transaction(async (tx) => {
    const [room] = await tx.select().from(rooms).where(eq(rooms.id, input.roomId))
    if (!room) throw new GuessError("room not found")
    if (input.now.getTime() > room.closesAt.getTime()) throw new GuessError("guesses are closed")
    const existing = await tx
      .select()
      .from(guesses)
      .where(and(eq(guesses.roomId, room.id), eq(guesses.wallet, input.wallet)))
    if (existing.length > 0) throw new GuessError("you already called it")
    const playerRows = await tx.select().from(players).where(eq(players.roomId, room.id))
    const inRoom = playerRows.some((player) => player.wallet === input.wallet)
    if (!inRoom && playerRows.length >= 50) throw new GuessError("this room is full")
    if (!inRoom) await tx.insert(players).values({ roomId: room.id, wallet: input.wallet })
    const [guess] = await tx
      .insert(guesses)
      .values({
        roomId: input.roomId,
        wallet: input.wallet,
        guessScaled: input.guessScaled,
        salt: input.salt,
        commitment: input.commitment,
        memoSignature: input.memoSignature,
      })
      .returning()
    return guess
  })
}

export async function saveSettlement(
  roomId: string,
  record: SettlementRecord,
  guessRows: { wallet: string; guessScaled: string }[],
) {
  const db = getDb()
  return db.transaction(async (tx) => {
    const inserted = await tx
      .insert(settlements)
      .values({
        roomId,
        price: record.price,
        candle: record.candle,
        cancelled: record.cancelled,
        evidence: record.evidence,
      })
      .onConflictDoNothing()
      .returning()
    if (inserted.length === 0) {
      const [existing] = await tx.select().from(settlements).where(eq(settlements.roomId, roomId))
      return existing
    }
    if (!record.cancelled && record.price != null && record.price > 0) {
      const ranked = rankGuesses(
        guessRows.map((guess) => ({ wallet: guess.wallet, guessScaled: guess.guessScaled })),
        record.price,
      ).filter((row) => row.error != null && row.place != null && row.guessScaled)
      if (ranked.length > 0) {
        await tx.insert(results).values(
          ranked.map((row) => ({
            roomId,
            wallet: row.wallet,
            guessScaled: row.guessScaled as string,
            error: row.error as number,
            points: row.points,
            place: row.place as number,
            isWinner: row.isWinner,
          })),
        )
      }
    }
    return inserted[0]
  })
}

export async function dueRoomIds(cutoff: Date): Promise<string[]> {
  const db = getDb()
  const rows = await db.execute<{ id: string }>(sql`
    select r.id
    from rooms r
    left join settlements s on s.room_id = r.id
    where s.room_id is null and r.settles_at <= ${cutoff}
  `)
  return rowsOf<{ id: string }>(rows).map((row) => row.id)
}

export async function insertPractice(input: {
  guestId: string
  guestName: string
  tokenAddress: string
  tokenSymbol: string
  poolAddress: string
  horizonMinutes: number
  guessScaled: string
  settlesAt: Date
}) {
  const db = getDb()
  const [round] = await db.insert(practiceRounds).values(input).returning()
  return round
}

export async function getPractice(id: string) {
  const db = getDb()
  const [round] = await db.select().from(practiceRounds).where(eq(practiceRounds.id, id))
  return round ?? null
}

export async function listPractice(guestId: string) {
  const db = getDb()
  return db.select().from(practiceRounds).where(eq(practiceRounds.guestId, guestId)).orderBy(desc(practiceRounds.createdAt))
}

export async function savePracticeResult(
  id: string,
  patch: {
    status: string
    price: number | null
    candle: Candle | null
    error: number | null
    points: number | null
    evidence: string | null
    settledAt: Date
  },
) {
  const db = getDb()
  const [round] = await db
    .update(practiceRounds)
    .set(patch)
    .where(and(eq(practiceRounds.id, id), eq(practiceRounds.status, "open")))
    .returning()
  if (round) return round
  return getPractice(id)
}

export async function leaderboard(limit = 50) {
  const db = getDb()
  const rows = await db.execute<{
    wallet: string
    total_points: number
    rooms_played: number
    best_error: number
  }>(sql`
    select wallet, total_points, rooms_played, best_error
    from leaderboard
    order by total_points desc, best_error asc
    limit ${limit}
  `)
  return rowsOf(rows)
}

function rowsOf<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[]
  if (value && typeof value === "object" && "rows" in value && Array.isArray((value as { rows: unknown }).rows)) {
    return (value as { rows: T[] }).rows
  }
  return []
}
