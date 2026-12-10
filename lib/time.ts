let fixtureNow: number | null = null

export function now(): Date {
  if (process.env.CALLIT_FIXTURES === "1" && fixtureNow != null) return new Date(fixtureNow)
  return new Date()
}

export function setFixtureNow(ms: number | null): void {
  fixtureNow = ms
}

export function fixtureClock(): number | null {
  return fixtureNow
}
