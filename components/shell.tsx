"use client"

import Link from "next/link"
import { useSyncExternalStore } from "react"
import { Attribution } from "./attribution"
import { setSoundEnabled, soundEnabled } from "./sound"
import { AppWallet, WalletButton } from "./wallet"

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <AppWallet>
      <div className="relative mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 pb-16 sm:px-6">
        <a className="skip" href="#content">
          skip to content
        </a>
        <header className="sticky top-0 z-30 -mx-4 flex flex-wrap items-center justify-between gap-3 border-b border-line/70 bg-paper/80 px-4 py-4 backdrop-blur-md sm:-mx-6 sm:px-6">
          <Link href="/" className="flex items-center gap-3">
            <span className="live-dot" />
            <span className="display text-3xl">call it</span>
          </Link>
          <nav className="flex flex-wrap items-center gap-3 text-sm">
            <Link href="/practice">practice</Link>
            <Link href="/leaderboard">board</Link>
            <Link href="/how-it-works">how it works</Link>
            <ThemeToggle />
            <SoundToggle />
            <WalletButton />
          </nav>
        </header>
        <main id="content" className="flex-1">
          {children}
        </main>
        <footer className="mt-16 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6 text-sm text-muted">
          <p>guesses stay sealed. the candle decides.</p>
          <Attribution />
        </footer>
      </div>
    </AppWallet>
  )
}

function subscribeTheme(onStoreChange: () => void) {
  const observer = new MutationObserver(onStoreChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
  return () => observer.disconnect()
}

function ThemeToggle() {
  const light = useSyncExternalStore(subscribeTheme, () => document.documentElement.classList.contains("light"), () => false)
  return (
    <button
      type="button"
      className="chip"
      aria-label="toggle color mode"
      onClick={() => {
        const next = !document.documentElement.classList.contains("light")
        document.documentElement.classList.toggle("light", next)
        localStorage.setItem("theme", next ? "light" : "dark")
      }}
    >
      {light ? "dark" : "light"}
    </button>
  )
}

function subscribeSound(onStoreChange: () => void) {
  window.addEventListener("callit-sound", onStoreChange)
  return () => window.removeEventListener("callit-sound", onStoreChange)
}

function SoundToggle() {
  const on = useSyncExternalStore(subscribeSound, soundEnabled, () => false)
  return (
    <button
      type="button"
      className="chip"
      aria-label="toggle sound"
      onClick={() => {
        setSoundEnabled(!soundEnabled())
        window.dispatchEvent(new Event("callit-sound"))
      }}
    >
      {on ? "sound on" : "sound off"}
    </button>
  )
}
