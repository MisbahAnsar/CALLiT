import { boolean, doublePrecision, integer, jsonb, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core"
import type { Candle } from "../candles"

export const rooms = pgTable("rooms", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").notNull().unique(),
  hostWallet: text("host_wallet").notNull(),
  tokenAddress: text("token_address").notNull(),
  tokenSymbol: text("token_symbol").notNull(),
  tokenName: text("token_name").notNull(),
  tokenImage: text("token_image"),
  poolAddress: text("pool_address").notNull(),
  closesAt: timestamp("closes_at", { withTimezone: true, mode: "date" }).notNull(),
  settlesAt: timestamp("settles_at", { withTimezone: true, mode: "date" }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
})

export const players = pgTable(
  "players",
  {
    roomId: uuid("room_id")
      .notNull()
      .references(() => rooms.id),
    wallet: text("wallet").notNull(),
    joinedAt: timestamp("joined_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.roomId, table.wallet] })],
)

export const guesses = pgTable(
  "guesses",
  {
    roomId: uuid("room_id")
      .notNull()
      .references(() => rooms.id),
    wallet: text("wallet").notNull(),
    guessScaled: text("guess_scaled").notNull(),
    salt: text("salt").notNull(),
    commitment: text("commitment").notNull(),
    memoSignature: text("memo_signature").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.roomId, table.wallet] })],
)

export const settlements = pgTable("settlements", {
  roomId: uuid("room_id")
    .primaryKey()
    .references(() => rooms.id),
  price: doublePrecision("price"),
  candle: jsonb("candle").$type<Candle | null>(),
  cancelled: boolean("cancelled").notNull().default(false),
  evidence: text("evidence"),
  settledAt: timestamp("settled_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
})

export const results = pgTable(
  "results",
  {
    roomId: uuid("room_id")
      .notNull()
      .references(() => rooms.id),
    wallet: text("wallet").notNull(),
    guessScaled: text("guess_scaled").notNull(),
    error: doublePrecision("error").notNull(),
    points: integer("points").notNull(),
    place: integer("place").notNull(),
    isWinner: boolean("is_winner").notNull(),
  },
  (table) => [primaryKey({ columns: [table.roomId, table.wallet] })],
)

export const practiceRounds = pgTable("practice_rounds", {
  id: uuid("id").primaryKey().defaultRandom(),
  guestId: text("guest_id").notNull(),
  guestName: text("guest_name").notNull(),
  tokenAddress: text("token_address").notNull(),
  tokenSymbol: text("token_symbol").notNull(),
  poolAddress: text("pool_address").notNull(),
  horizonMinutes: integer("horizon_minutes").notNull(),
  guessScaled: text("guess_scaled").notNull(),
  settlesAt: timestamp("settles_at", { withTimezone: true, mode: "date" }).notNull(),
  status: text("status").notNull().default("open"),
  price: doublePrecision("price"),
  candle: jsonb("candle").$type<Candle | null>(),
  error: doublePrecision("error"),
  points: integer("points"),
  evidence: text("evidence"),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
  settledAt: timestamp("settled_at", { withTimezone: true, mode: "date" }),
})
