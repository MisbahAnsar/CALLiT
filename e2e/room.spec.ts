import { expect, test } from "@playwright/test"

test("two wallets guess, seal, and reveal", async ({ page, request }) => {
  await request.post("/api/test/clock", { data: { now: "2026-06-01T12:00:00.000Z" } })
  await page.goto("/create")
  await page.getByTestId("connect-wallet").click()
  await page.getByTestId("test-wallet-a").click()
  await expect(page.getByTestId("wallet-connected")).toBeVisible()
  await page.getByTestId("create-SOL").click()
  await page.getByTestId("preset-tonight").click()
  await page.getByTestId("create-submit").click()
  await page.waitForURL(/\/r\//)
  await page.getByTestId("guess-input").fill("100")
  await page.getByTestId("seal-guess").click()
  await expect(page.getByText("you called")).toBeVisible()

  await page.getByTestId("wallet-connected").click()
  await page.getByTestId("connect-wallet").click()
  await page.getByTestId("test-wallet-b").click()
  await page.getByTestId("guess-input").fill("143")
  await page.getByTestId("seal-guess").click()
  await expect(page.getByText("you called")).toBeVisible()

  await request.post("/api/test/clock", { data: { now: "2026-06-01T13:00:05.000Z" } })
  await page.reload()
  await expect(page.getByTestId("room-state")).toContainText("sealed")
  await expect(page.getByTestId("sealed")).toBeVisible()

  await request.post("/api/test/clock", { data: { now: "2026-06-01T15:03:00.000Z" } })
  await page.reload()
  await expect(page.getByTestId("reveal")).toBeVisible({ timeout: 20_000 })
  await expect(page.getByTestId("reveal")).toContainText("143")
})
