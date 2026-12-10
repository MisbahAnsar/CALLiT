import type { Metadata } from "next"
import { RoomClient } from "./room-client"

export const dynamic = "force-dynamic"

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params
  return {
    title: `room ${code}`,
    description: "guess the price. closest wins.",
    openGraph: { images: [`/api/og/room/${code}`] },
  }
}

export default async function RoomPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  return <RoomClient code={code} />
}
