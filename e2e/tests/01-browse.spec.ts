import { expect, test } from "@playwright/test";
import { futureDate, shot } from "./helpers";

test("home page shows search, destinations and top hotels", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Find your next stay" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Paris/ }).first()).toBeVisible();
  await expect(page.getByTestId("hotel-card").first()).toBeVisible();
  await shot(page, "01-home");
  await shot(page, "01b-home-full", true);
});

test("search by destination shows results on a map", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Destination").fill("Paris");
  await page.getByLabel("Check-in").fill(futureDate(30));
  await page.getByLabel("Check-out").fill(futureDate(33));
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page).toHaveURL(/\/hotels\?/);
  await expect(page.getByTestId("result-count")).toHaveText("2 hotels found");
  await expect(page.locator(".price-pin")).toHaveCount(2);
  await page.waitForTimeout(1500); // let OpenStreetMap tiles load
  await shot(page, "02-search-paris-map");
});

test("all destinations on the world map with filters", async ({ page }) => {
  await page.goto("/hotels");
  await expect(page.getByTestId("hotel-card")).toHaveCount(15);
  await page.getByLabel("Star rating").selectOption("5");
  await expect(page.getByTestId("result-count")).toHaveText(/\d+ hotels? found/);
  const count = await page.getByTestId("hotel-card").count();
  expect(count).toBeLessThan(15);
  await page.waitForTimeout(1500);
  await shot(page, "03-search-filter-5-star");
});

test("hotel detail shows rooms, availability and location", async ({ page }) => {
  await page.goto(`/hotels/maison-lumiere?check_in=${futureDate(30)}&check_out=${futureDate(33)}&guests=2`);
  await expect(page.getByRole("heading", { name: "Maison Lumière" })).toBeVisible();
  await expect(page.getByTestId("room-option")).toHaveCount(3);
  await expect(page.getByText(/left/).first()).toBeVisible();
  await page.waitForTimeout(1500);
  await shot(page, "04-hotel-detail");
});
