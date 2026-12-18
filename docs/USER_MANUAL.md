# StayScape — User Manual

StayScape is a hotel booking website. Travellers can find hotels on a map, book and pay online, and plan their trip with an AI chat assistant. Hotel staff manage bookings and listings from an admin dashboard.

This manual has two parts:

- **Part A — Travellers:** searching, booking, paying, managing trips, and the trip planner.
- **Part B — Administrators:** the dashboard, bookings, and hotel listings.

Every screenshot in this manual was captured automatically by the end-to-end test suite while it exercised the live application.

---

## Demo accounts

| Role | Username | Password |
|---|---|---|
| Traveller | `demo` | `demo12345` |
| Administrator | `admin` | `admin12345` |

The test card for payments is **4242 4242 4242 4242**, with any future expiry date and any 3-digit CVC.

---

# Part A — Travellers

## 1. The home page

![Home page](screenshots/01-home.png)

The home page has three things you can do:

1. **Search** — type a destination, pick check-in and check-out dates and the number of guests, then press **Search**.
2. **Popular destinations** — click a city to see every hotel there.
3. **Top-rated hotels** — jump straight to the highest-rated properties.

Lower down the page, **Open the trip planner** starts a conversation with the AI travel assistant (see section 7).

## 2. Searching and the map

![Search results with map](screenshots/02-search-paris-map.png)

Results appear in a list on the left and as price pins on an interactive map on the right.

- **Hover** over a hotel in the list to highlight its pin on the map.
- **Click** a pin to see the hotel's name and starting price, with a link to the hotel page.
- **Zoom and drag** the map to explore neighbourhoods.
- Only hotels with rooms free for your dates are shown.

### Filters and sorting

![Filtering to 5-star hotels](screenshots/03-search-filter-5-star.png)

Use the controls above the list to narrow the results:

| Control | Options |
|---|---|
| Stars | Any, 3★ and up, 4★ and up, 5★ only |
| Price | Any, or up to $150 / $250 / $400 per night |
| Sort | Top rated, Price low to high, Price high to low |

The number of matching hotels is shown on the right.

## 3. Hotel page and choosing a room

![Hotel detail page](screenshots/04-hotel-detail.png)

The hotel page shows the photo, guest rating, star rating, address, a location map, a description, and the hotel's amenities.

Under **Choose your room**, each room type lists:

- what it includes, and how many guests it sleeps;
- how many rooms are **left** for your dates (or **Sold out**);
- the price per night.

Press **Select** on a room. The **Your stay** panel on the right then shows the total price for your dates. You can change dates, guests and number of rooms there, and the availability updates.

## 4. Signing in or creating an account

You need an account to make a booking. If you press **Sign in to reserve** while signed out, you are taken to the sign-in page and brought back to the same hotel afterwards.

![Sign-in page](screenshots/05-sign-in.png)

To create an account, click **Create an account** (or **Create account** in the top bar) and fill in your name, a username, your email address and a password of at least 8 characters.

![Create account](screenshots/11-register.png)

## 5. Booking and paying

### Step 1 — Reserve

![Booking form filled in](screenshots/06-booking-form-filled.png)

With a room selected, check your name and email (filled in from your account), add any **special requests** such as late check-in or a cot, and press **Reserve & continue to payment**. The rooms are held for you while you pay.

### Step 2 — Pay

![Payment page](screenshots/08-payment-form.png)

The left side summarises your booking and its reference number. On the right, enter your card details and press **Pay**.

> **Test mode vs. live payments.** In the demo, the yellow **Test mode** notice is shown and no real money moves. Once the site is connected to a live Stripe account, the **Pay** button takes you to Stripe's secure checkout page instead, and you return to StayScape automatically when payment is complete.

If your card is declined, a message explains why and the booking stays reserved so you can try another card:

![Card declined](screenshots/07-payment-declined.png)

| Test card | Result |
|---|---|
| 4242 4242 4242 4242 | Payment succeeds |
| 5555 5555 5555 4444 | Payment succeeds (Mastercard) |
| 4000 0000 0000 0002 | Card declined |
| 4000 0000 0000 9995 | Insufficient funds |

### Step 3 — Confirmation

![Booking confirmed](screenshots/09-booking-confirmed.png)

When payment succeeds, you see **You're booked!** with your booking reference (for example `SS-B4SW77`). Show this reference at check-in.

## 6. My trips

![My trips](screenshots/10-my-trips.png)

**My trips** in the top bar lists all your bookings with their status:

| Status | Meaning |
|---|---|
| **Awaiting payment** | Reserved but not yet paid. Press **Pay now** to finish. |
| **Confirmed** | Paid and confirmed. |
| **Completed** | The stay has finished. |
| **Cancelled** | Cancelled by you or by the hotel. Any payment is marked as refunded. |

You can **Cancel** any upcoming booking until the day before check-in.

## 7. Trip planner (AI chat)

![Trip planner — start](screenshots/12-planner-empty.png)

Open **Trip planner** from the top bar. Type what you have in mind, or click one of the suggestions, for example:

- *"Plan 3 days in Paris for a couple, under $200 a night"*
- *"Family beach holiday in Barcelona for 5 days"*

![Trip planner — conversation](screenshots/13-planner-conversation.png)

The planner replies with a day-by-day itinerary and recommends StayScape hotels that match your budget. Recommended hotels appear as cards you can click to book, and as pins on the map beside the chat. You can keep the conversation going ("make it more relaxed", "what about Tokyo instead?"). Press **New chat** to start over.

The badge at the top shows which engine answered: **AI: Claude** when the AI service is connected, or **Built-in planner** when the site is running without it.

## 8. Using StayScape on a phone

The site adapts to small screens. The main menu (Explore, Trip planner, My trips) sits just under the top bar, and the search form stacks vertically.

| Home | Search |
|---|---|
| ![Mobile home](screenshots/17-mobile-home.png) | ![Mobile search](screenshots/18-mobile-search.png) |

---

# Part B — Administrators

Sign in with an administrator account. You land on the **Admin dashboard**, which you can also open from **Admin** in the top bar. Traveller accounts cannot see this area.

## 9. Overview

![Admin overview](screenshots/14-admin-overview.png)

The four tiles at the top show:

| Tile | What it counts |
|---|---|
| **Total revenue** | The sum of all successful payments. |
| **Bookings** | All bookings, with how many are confirmed or completed. |
| **Occupancy today** | Share of all rooms occupied tonight, and how many confirmed check-ins are coming up. |
| **Awaiting payment** | Bookings reserved but not yet paid, plus the number of hotels and customers. |

Below the tiles:

- **Revenue by month** — hover over a bar to see the exact amount and number of payments. Click **Show table** to see the figures as a table.
- **Revenue by city** — which destinations earn the most.
- **Recent bookings** — the eight newest bookings.

## 10. Managing bookings

![Admin bookings](screenshots/15-admin-bookings-pending.png)

Open the **Bookings** tab to see every booking on the site.

- **Search** by booking reference, guest name, guest email or hotel name.
- **Filter** by status, for example *Awaiting payment*.
- **Change a booking's status** with the drop-down on its row, for example to confirm a booking paid at reception or to cancel a no-show. Cancelling a paid booking marks its payment as refunded.

## 11. Managing hotels and rooms

![Hotel editor](screenshots/16-admin-hotel-editor.png)

Open the **Hotels** tab.

**To add a hotel:** press **+ Add hotel**, fill in the form, then press **Save hotel**.

| Field | Notes |
|---|---|
| Name, City, Country, Address | Shown to travellers. |
| Latitude / Longitude | Places the hotel's pin on the map. Right-click a spot in Google Maps or OpenStreetMap to copy its coordinates. |
| Stars, Guest rating | Star class (1–5) and the review score (0–10). |
| Photo URL | A link to the main hotel photo. |
| Amenities | A comma-separated list, for example `Pool, Spa, Free Wi-Fi`. |
| Description | The *About this hotel* text. |
| Listed on the site | Untick to hide a hotel from travellers without deleting it. |

**To add or change room types:** after saving, the **Room types** section appears. Fill in the empty bottom row (name, price per night, how many guests it sleeps, and how many rooms of this type exist) and press **Add**. To change an existing room type, edit its row and press **Update**. Price changes apply to new bookings only.

**To edit a hotel:** press **Edit** next to it in the list.

New hotels appear in search results and on the map straight away.

## 12. Advanced: the built-in Django admin

For anything not covered by the dashboard, such as looking up individual payment records or managing user accounts, administrators can use the full Django admin at `http://<api-server>/django-admin/` with the same administrator login.

---

## Frequently asked questions

**Why can't I select a room?** It is sold out for your dates, or your group is too large for that room type. Try other dates, or book more rooms.

**I closed the page before paying. Is my booking lost?** No. Open **My trips** and press **Pay now** on the booking.

**Can I change the dates of a booking?** Cancel the booking and make a new one. Cancellation is free until the day before check-in.

**Is my card stored?** No. In live mode, card details go directly to Stripe and never reach StayScape's servers.
