export const MIN_SETTLE_GAP_MS = 10 * 60 * 1000
export const MAX_ROOM_HORIZON_MS = 14 * 24 * 60 * 60 * 1000

export function floorToMinute(date: Date): Date {
  return new Date(Math.floor(date.getTime() / 60_000) * 60_000)
}

export function isWholeMinute(date: Date): boolean {
  return date.getTime() % 60_000 === 0
}

export type RoomWindow = {
  closesAt: Date
  settlesAt: Date
}

export function tonightPreset(now: Date): RoomWindow {
  return {
    closesAt: floorToMinute(new Date(now.getTime() + 60 * 60 * 1000)),
    settlesAt: floorToMinute(new Date(now.getTime() + 3 * 60 * 60 * 1000)),
  }
}

export function tomorrowPreset(now: Date): RoomWindow {
  return {
    closesAt: floorToMinute(new Date(now.getTime() + 12 * 60 * 60 * 1000)),
    settlesAt: floorToMinute(new Date(now.getTime() + 24 * 60 * 60 * 1000)),
  }
}

/** Upcoming Thursday 20:00 UTC close, Friday 20:00 UTC settle. */
export function fridayPreset(now: Date): RoomWindow {
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 20, 0, 0, 0))
  const day = now.getUTCDay()
  let delta = (4 - day + 7) % 7
  if (delta === 0 && now.getTime() >= today.getTime()) delta = 7
  const closesAt = new Date(today.getTime() + delta * 86_400_000)
  return { closesAt, settlesAt: new Date(closesAt.getTime() + 86_400_000) }
}

export function presets(now: Date) {
  return {
    tonight: tonightPreset(now),
    tomorrow: tomorrowPreset(now),
    friday: fridayPreset(now),
  }
}

export function assertRoomWindow(closesAt: Date, settlesAt: Date, now: Date): void {
  if (!isWholeMinute(closesAt) || !isWholeMinute(settlesAt)) {
    throw new Error("times must be whole minutes in utc")
  }
  if (closesAt.getTime() <= now.getTime()) {
    throw new Error("the guess deadline has to be in the future")
  }
  if (settlesAt.getTime() < closesAt.getTime() + MIN_SETTLE_GAP_MS) {
    throw new Error("settlement must be at least 10 minutes after guesses close")
  }
  if (settlesAt.getTime() - now.getTime() > MAX_ROOM_HORIZON_MS) {
    throw new Error("rooms can look ahead at most 14 days")
  }
}

export function guessClosed(now: Date, closesAt: Date): boolean {
  return now.getTime() > closesAt.getTime()
}

export function practiceSettleAt(now: Date, horizonMinutes: 5 | 15 | 60): Date {
  return floorToMinute(new Date(now.getTime() + horizonMinutes * 60_000))
}
