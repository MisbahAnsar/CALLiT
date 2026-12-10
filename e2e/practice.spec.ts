import { expect, test } from "@playwright/test"

test("practice round seals a guess and scores it", async ({ page, request }) => {
  await request.post("/api/test/clock", { data: { now: "2026-06-01T12:00:00.000Z" } })
  await page.goto("/practice")
  await page.getByTestId("guest-name").fill("ada")
  await page.getByTestId("token-SOL").click()
  await page.getByTestId("horizon-5").click()
  await expect(page.getByTestId("live-price")).toContainText("142")
  await page.getByTestId("guess-input").fill("142.18")
  await page.getByTestId("submit-guess").click()
  await expect(page.getByTestId("practice-waiting")).toBeVisible()
  await request.post("/api/test/clock", { data: { now: "2026-06-01T12:08:00.000Z" } })
  await expect(page.getByTestId("practice-result")).toBeVisible({ timeout: 20_000 })
  await expect(page.getByTestId("practice-result")).toContainText("your score")
})
