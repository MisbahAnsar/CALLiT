import postgres from "postgres"
import { CURATED_TOKENS } from "../lib/tokens"

async function main() {
  const url = process.env.DATABASE_URL
  if (!url) {
    console.error("DATABASE_URL is not set")
    process.exit(1)
  }
  const sql = postgres(url, { max: 1 })
  const rows = await sql<{ count: string }[]>`select count(*)::text as count from rooms`
  await sql.end()
  console.log(`database ready. ${rows[0]?.count ?? 0} rooms.`)
  console.log("curated tokens:")
  for (const token of CURATED_TOKENS) console.log(`  ${token.symbol}  ${token.address}`)
  console.log("no sample rooms were inserted. create one in the app.")
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
