import { expect, test } from "@playwright/test";
import { futureDate, login, shot } from "./helpers";

test("guest must sign in before reserving", async ({ page }) => {
  await page.goto(`/hotels/villa-trastevere?check_in=${futureDate(40)}&check_out=${futureDate(42)}`);
  await page.getByTestId("room-option").first().getByRole("button", { name: "Select" }).click();
  await page.getByRole("button", { name: "Sign in to reserve" }).click();
  await expect(page).toHaveURL(/\/login\?next=/);
  await shot(page, "05-sign-in");
});

test("traveller books a room, a declined card is handled, then pays", async ({ page }) => {
  await login(page, "demo", "demo12345");
  await page.goto(`/hotels/sakura-garden-hotel?check_in=${futureDate(45)}&check_out=${futureDate(49)}&guests=2`);
  await page.getByTestId("room-option").nth(1).getByRole("button", { name: "Select" }).click();
  await expect(page.getByTestId("booking-total")).toHaveText("$1,336.00"); // 4 nights x $334
  await page.getByLabel("Special requests (optional)").fill("Quiet room on a high floor, please.");
  await shot(page, "06-booking-form-filled");

  await page.getByRole("button", { name: "Reserve & continue to payment" }).click();
  await expect(page).toHaveURL(/\/bookings\/\d+\/pay/);
  await expect(page.getByText("Test mode")).toBeVisible();

  const form = page.getByTestId("payment-form");
  await form.getByLabel("Card number").fill("4000000000000002");
  await form.getByLabel("Expiry (MM/YY)").fill("1230");
  await form.getByLabel("CVC").fill("123");
  await form.getByRole("button", { name: /Pay/ }).click();
  await expect(form.getByRole("alert")).toHaveText("Your card was declined.");
  await shot(page, "07-payment-declined");

  await form.getByLabel("Card number").fill("4242424242424242");
  await shot(page, "08-payment-form");
  await form.getByRole("button", { name: /Pay/ }).click();
  await expect(page.getByRole("heading", { name: "You're booked!" })).toBeVisible();
  await expect(page.locator("[data-testid=booking-ref]:visible")).toHaveText(/^SS-/);
  await shot(page, "09-booking-confirmed", true);

  await page.getByRole("link", { name: "View my trips" }).click();
  await expect(page.getByTestId("trip").first()).toContainText("Sakura Garden Hotel");
  await expect(page.getByTestId("trip").first()).toContainText("Confirmed");
  await shot(page, "10-my-trips");
});

test("traveller can cancel an upcoming booking", async ({ page }) => {
  await login(page, "demo", "demo12345");
  await page.goto(`/hotels/casa-gaudi-rooms?check_in=${futureDate(60)}&check_out=${futureDate(62)}`);
  await page.getByTestId("room-option").first().getByRole("button", { name: "Select" }).click();
  await page.getByRole("button", { name: "Reserve & continue to payment" }).click();
  await expect(page).toHaveURL(/\/pay/);
  await page.goto("/bookings");
  const trip = page.getByTestId("trip").filter({ hasText: "Casa Gaudí Rooms" }).filter({ hasText: "Awaiting payment" }).first();
  await trip.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByText(/was cancelled/)).toBeVisible();
});

test("new visitor can create an account", async ({ page }) => {
  const u = `e2e${Date.now()}`;
  await page.goto("/register");
  await page.getByLabel("First name").fill("Grace");
  await page.getByLabel("Last name").fill("Hopper");
  await page.getByLabel("Username").fill(u);
  await page.getByLabel("Email").fill(`${u}@example.com`);
  await page.getByLabel("Password").fill("supersecret1");
  await shot(page, "11-register");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Hi, Grace")).toBeVisible();
});
