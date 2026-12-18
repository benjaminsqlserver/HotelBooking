import { expect, test } from "@playwright/test";
import { shot } from "./helpers";

test.use({ viewport: { width: 390, height: 844 } });

test("site is usable on a phone", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Find your next stay" })).toBeVisible();
  await shot(page, "17-mobile-home");
  await page.goto("/hotels?q=Barcelona");
  await expect(page.getByTestId("hotel-card")).toHaveCount(2);
  await shot(page, "18-mobile-search");
});
