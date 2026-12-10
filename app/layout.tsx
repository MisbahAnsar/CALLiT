import type { Metadata } from "next"
import { Geist_Mono, Instrument_Serif, Inter } from "next/font/google"
import { Shell } from "@/components/shell"
import "./globals.css"

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" })
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", variable: "--font-serif" })
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono" })

export const metadata: Metadata = {
  title: "call it",
  description: "guess the price. closest wins.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
}

const themeBoot = `try{var t=localStorage.getItem("theme");if(t==="dark"||(!t&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${inter.variable} ${serif.variable} ${mono.variable} h-full`} suppressHydrationWarning>
      <body className="min-h-full antialiased">
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
        <Shell>{children}</Shell>
      </body>
    </html>
  )
}
