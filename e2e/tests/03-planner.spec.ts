import { expect, test } from "@playwright/test";
import { shot } from "./helpers";

test("trip planner chat drafts an itinerary and recommends hotels", async ({ page }) => {
  await page.goto("/planner");
  await expect(page.getByRole("heading", { name: "Where to next?" })).toBeVisible();
  await shot(page, "12-planner-empty");

  await page.getByLabel("Message").fill("Plan 4 days in Rome for my anniversary, budget $300 a night");
  await page.getByRole("button", { name: "Send" }).click();
  const reply = page.getByTestId("msg-assistant").last();
  await expect(reply).toContainText("Rome", { timeout: 60_000 });
  await expect(reply.getByTestId("hotel-card").first()).toBeVisible();

  await page.getByLabel("Message").fill("What about Tokyo instead, 3 days?");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByTestId("msg-assistant")).toHaveCount(2, { timeout: 60_000 });
  await expect(page.getByTestId("msg-assistant").last()).toContainText("Tokyo");
  await page.waitForTimeout(1500);
  await shot(page, "13-planner-conversation");
});
