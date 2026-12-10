import { describe, expect, it } from "vitest"
import { assertRoomWindow, fridayPreset, tonightPreset } from "../lib/schedule"

describe("room windows", () => {
  it("keeps friday on thursday 20:00 utc and tonight at least 10 minutes apart", () => {
    const now = new Date("2026-06-03T12:00:00Z")
    const friday = fridayPreset(now)
    expect(friday.closesAt.toISOString()).toBe("2026-06-04T20:00:00.000Z")
    expect(friday.settlesAt.toISOString()).toBe("2026-06-05T20:00:00.000Z")
    const tonight = tonightPreset(now)
    expect(tonight.settlesAt.getTime() - tonight.closesAt.getTime()).toBeGreaterThanOrEqual(10 * 60 * 1000)
    expect(() => assertRoomWindow(tonight.closesAt, tonight.settlesAt, now)).not.toThrow()
  })
})
