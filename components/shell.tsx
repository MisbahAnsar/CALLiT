"use client"

import Link from "next/link"
import { useSyncExternalStore } from "react"
import { Attribution } from "./attribution"
import { setSoundEnabled, soundEnabled } from "./sound"
import { AppWallet, WalletButton } from "./wallet"

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <AppWallet>
      <div className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-4 pb-16 sm:px-6">
        <a className="skip" href="#content">
          skip to content
        </a>
        <header className="flex flex-wrap items-center justify-between gap-3 py-5">
          <Link href="/" className="display text-3xl">
            call it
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
  const dark = useSyncExternalStore(subscribeTheme, () => document.documentElement.classList.contains("dark"), () => false)
  return (
    <button
      type="button"
      className="chip"
      aria-label="toggle dark mode"
      onClick={() => {
        const next = !document.documentElement.classList.contains("dark")
        document.documentElement.classList.toggle("dark", next)
        localStorage.setItem("theme", next ? "dark" : "light")
      }}
    >
      {dark ? "light" : "dark"}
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
