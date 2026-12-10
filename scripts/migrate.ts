import { readFileSync } from "fs"
import { resolve } from "path"
import postgres from "postgres"

async function main() {
  const url = process.env.DATABASE_URL
  if (!url) {
    console.error("DATABASE_URL is not set")
    process.exit(1)
  }
  const sql = postgres(url, { max: 1 })
  const file = readFileSync(resolve(process.cwd(), "drizzle/0000_init.sql"), "utf8")
  await sql.unsafe(file)
  await sql.end()
  console.log("migrated")
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
