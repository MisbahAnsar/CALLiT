export function soundEnabled(): boolean {
  if (typeof window === "undefined") return false
  return localStorage.getItem("callit-sound") === "on"
}

export function setSoundEnabled(on: boolean) {
  localStorage.setItem("callit-sound", on ? "on" : "off")
}

export function playTone(kind: "tick" | "win" | "lose") {
  if (!soundEnabled() || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
  const ctx = new AudioContext()
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = "sine"
  osc.frequency.value = kind === "win" ? 660 : kind === "lose" ? 196 : 520
  gain.gain.value = 0.03
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start()
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18)
  osc.stop(ctx.currentTime + 0.2)
}
