"use client"

import { useState } from "react"
import { commitmentHex } from "@/lib/commitment"
import { toGuessScaled } from "@/lib/guess"

export function HashDemo() {
  const [out, setOut] = useState("")
  return (
    <section className="card space-y-3 p-5">
      <h2 className="display text-3xl">try the hash</h2>
      <p className="text-sm text-muted">commitment = sha256(room id | wallet | guess × 1e8 | salt). the memo text is callit:v1:room:hash.</p>
      <button
        className="btn btn-ghost"
        type="button"
        onClick={async () => {
          const scaled = toGuessScaled("142.18")
          const hash = await commitmentHex("room", "wallet", scaled, "ab".repeat(32))
          setOut(`${scaled} → ${hash}`)
        }}
      >
        hash a sample call
      </button>
      {out && <p className="price break-all text-sm">{out}</p>}
    </section>
  )
}
