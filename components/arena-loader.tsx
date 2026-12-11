"use client"

import dynamic from "next/dynamic"

const Arena = dynamic(() => import("./arena").then((mod) => mod.Arena), { ssr: false })

export function ArenaLoader() {
  return <Arena />
}
