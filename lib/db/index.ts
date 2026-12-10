import "server-only"
import { drizzle } from "drizzle-orm/postgres-js"
import postgres from "postgres"
import * as schema from "./schema"

type Sql = ReturnType<typeof postgres>

const globalForDb = globalThis as unknown as { callitSql?: Sql }

export function databaseUrl(): string {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error("DATABASE_URL is not set")
  return url
}

export function getSql(): Sql {
  if (!globalForDb.callitSql) {
    globalForDb.callitSql = postgres(databaseUrl(), { max: 1, prepare: false })
  }
  return globalForDb.callitSql
}

export function getDb() {
  return drizzle(getSql(), { schema })
}

export async function closeDb(): Promise<void> {
  if (globalForDb.callitSql) {
    await globalForDb.callitSql.end({ timeout: 5 })
    globalForDb.callitSql = undefined
  }
}
