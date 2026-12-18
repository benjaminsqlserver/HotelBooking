import { expect, test } from "@playwright/test";
import { login, shot } from "./helpers";

test("non-admin users cannot open the dashboard", async ({ page }) => {
  await login(page, "demo", "demo12345");
  await page.goto("/admin");
  await expect(page.getByText("This area is for administrators only.")).toBeVisible();
});

test("admin sees KPIs, revenue chart and recent bookings", async ({ page }) => {
  await login(page, "admin", "admin12345");
  await expect(page).toHaveURL(/\/admin/);
  await expect(page.getByText("Total revenue")).toBeVisible();
  await expect(page.getByRole("img", { name: "Revenue by month bar chart" })).toBeVisible();
  await expect(page.getByTestId("admin-booking-row").first()).toBeVisible();
  await page.getByRole("img", { name: "Revenue by month bar chart" }).locator("g path").last().hover();
  await shot(page, "14-admin-overview", true);
});

test("admin manages bookings: search, filter and change status", async ({ page }) => {
  await login(page, "admin", "admin12345");
  await page.getByRole("button", { name: "bookings" }).click();
  await page.getByLabel("Filter by status").selectOption("pending");
  const row = page.getByTestId("admin-booking-row").first();
  await expect(row).toContainText("Awaiting payment");
  const ref = (await row.locator("td").first().textContent())!.trim();
  await shot(page, "15-admin-bookings-pending");
  await row.getByRole("combobox").selectOption("confirmed");
  await expect(page.getByText(`${ref} marked as confirmed.`)).toBeVisible();
  await page.getByLabel("Filter by status").selectOption("");
  await page.getByLabel("Search bookings").fill(ref);
  await expect(page.getByTestId("admin-booking-row")).toHaveCount(1);
  await expect(page.getByTestId("admin-booking-row")).toContainText("Confirmed");
});

test("admin adds a hotel with a room type and it appears in search", async ({ page }) => {
  await login(page, "admin", "admin12345");
  await page.getByRole("button", { name: "hotels" }).click();
  await page.getByRole("button", { name: "+ Add hotel" }).click();
  const form = page.getByTestId("hotel-form");
  await form.getByLabel("Name").fill("Fjord View Hotel");
  await form.getByLabel("City").fill("Oslo");
  await form.getByLabel("Country").fill("Norway");
  await form.getByLabel("Address").fill("Aker Brygge 1");
  await form.getByLabel("Latitude").fill("59.9100");
  await form.getByLabel("Longitude").fill("10.7270");
  await form.getByLabel("Photo URL").fill("https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=1200&q=80&auto=format&fit=crop");
  await form.getByLabel("Amenities (comma separated)").fill("Sauna, Free Wi-Fi, Harbour view");
  await form.getByLabel("Description").fill("Scandinavian design on the Oslo waterfront.");
  await form.getByRole("button", { name: "Save hotel" }).click();
  await expect(page.getByText("Saved Fjord View Hotel.")).toBeVisible();
  await form.getByLabel("Room name").fill("Harbour Double");
  await form.getByLabel("Price").fill("210");
  await form.getByLabel("Total rooms").fill("6");
  await form.getByRole("button", { name: "Add" }).click();
  await expect(page.getByText("Room saved.")).toBeVisible();
  await shot(page, "16-admin-hotel-editor", true);

  await page.goto("/hotels?q=Oslo");
  await expect(page.getByTestId("hotel-card")).toHaveCount(1);
  await expect(page.getByTestId("hotel-card")).toContainText("$210");
});
