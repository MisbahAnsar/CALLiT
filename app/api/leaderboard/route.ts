import { leaderboard } from "@/lib/db/queries"
import { jsonError } from "@/lib/http"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const rows = (await leaderboard(50)) as {
      wallet: string
      total_points: number
      rooms_played: number
      best_error: number
    }[]
    return Response.json({
      rows: rows.map((row) => ({
        wallet: row.wallet,
        totalPoints: Number(row.total_points),
        roomsPlayed: Number(row.rooms_played),
        bestError: Number(row.best_error),
      })),
    })
  } catch (error) {
    return jsonError(error)
  }
}
