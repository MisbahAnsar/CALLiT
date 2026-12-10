"use client"

import { useEffect, useState } from "react"
import { formatError, shortWallet } from "@/lib/format"

type Row = { wallet: string; totalPoints: number; roomsPlayed: number; bestError: number }

export default function LeaderboardPage() {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    fetch("/api/leaderboard")
      .then(async (res) => {
        const body = await res.json()
        if (!res.ok) throw new Error(body.error ?? "board unavailable")
        setRows(body.rows)
      })
      .catch((err) => setError(err.message))
  }, [])
  return (
    <div className="space-y-6 pt-4">
      <div>
        <p className="text-sm text-muted">all-time</p>
        <h1 className="display text-6xl">the board.</h1>
      </div>
      {error && <p>{error}</p>}
      <div className="card overflow-x-auto p-4">
        <table className="w-full min-w-[320px] text-left text-sm">
          <thead className="text-muted">
            <tr>
              <th className="py-2 font-medium">#</th>
              <th className="py-2 font-medium">wallet</th>
              <th className="py-2 font-medium">points</th>
              <th className="py-2 font-medium">rooms</th>
              <th className="py-2 font-medium">best error</th>
            </tr>
          </thead>
          <tbody>
            {(rows ?? []).map((row, index) => (
              <tr key={row.wallet} className="border-t border-line">
                <td className="py-3">{index + 1}</td>
                <td className="price py-3">{shortWallet(row.wallet)}</td>
                <td className="py-3">{row.totalPoints}</td>
                <td className="py-3">{row.roomsPlayed}</td>
                <td className="py-3">{formatError(row.bestError)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows && rows.length === 0 && <p className="p-4 text-muted">no scored rooms yet. be the first call.</p>}
      </div>
    </div>
  )
}
