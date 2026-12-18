"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import HotelMap from "@/components/HotelMap";
import Stars from "@/components/Stars";
import { api, type Booking, type Hotel, type RoomType } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { addDays, isoDate, money, nightsBetween } from "@/lib/format";

export default function HotelDetail({ slug }: { slug: string }) {
  const sp = useSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const today = isoDate(new Date());
  const [checkIn, setCheckIn] = useState(sp.get("check_in") ?? addDays(today, 14));
  const [checkOut, setCheckOut] = useState(sp.get("check_out") ?? addDays(today, 17));
  const [guests, setGuests] = useState(Number(sp.get("guests") ?? 2));
  const [hotel, setHotel] = useState<Hotel | null>(null);
  const [selected, setSelected] = useState<RoomType | null>(null);
  const [rooms, setRooms] = useState(1);
  const [nameInput, setName] = useState<string | null>(null);
  const [emailInput, setEmail] = useState<string | null>(null);
  const name = nameInput ?? (user ? `${user.first_name} ${user.last_name}`.trim() : "");
  const email = emailInput ?? user?.email ?? "";
  const [requests, setRequests] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (checkOut <= checkIn) return;
    api<Hotel>(`/hotels/${slug}/?check_in=${checkIn}&check_out=${checkOut}`).then(setHotel).catch((e) => setError(e.message));
  }, [slug, checkIn, checkOut]);

  const nights = Math.max(nightsBetween(checkIn, checkOut), 0);
  const total = selected ? Number(selected.price_per_night) * nights * rooms : 0;

  const book = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setBusy(true); setError("");
    try {
      const b = await api<Booking>("/bookings/", { method: "POST", body: {
        room_type: selected.id, check_in: checkIn, check_out: checkOut, guests, rooms,
        guest_name: name, guest_email: email, special_requests: requests } });
      router.push(`/bookings/${b.id}/pay`);
    } catch (err) { setError((err as Error).message); setBusy(false); }
  };

  if (!hotel) return <div className="p-10 text-center text-slate-500">{error || "Loading hotel…"}</div>;
  const input = "w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20";

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <Link href="/hotels" className="text-sm font-medium text-teal-700 hover:underline">← Back to search</Link>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">{hotel.name}</h1>
          <p className="mt-1 text-slate-600"><Stars n={hotel.star_rating} /> · {hotel.address}, {hotel.city}, {hotel.country}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-teal-700 px-2.5 py-1.5 text-lg font-bold text-white">{hotel.guest_rating}</span>
          <span className="text-sm text-slate-600">Guest rating</span>
        </div>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-[2fr_1fr]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={hotel.image_url} alt={hotel.name} className="h-80 w-full rounded-2xl object-cover" />
        <div className="h-80"><HotelMap hotels={[hotel]} activeId={hotel.id} /></div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[2fr_1fr]">
        <div>
          <h2 className="text-xl font-semibold">About this hotel</h2>
          <p className="mt-2 text-slate-700">{hotel.description}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {hotel.amenities.map((a) => <span key={a} className="rounded-full bg-teal-50 px-3 py-1 text-sm text-teal-800">{a}</span>)}
          </div>

          <h2 className="mt-8 text-xl font-semibold">Choose your room</h2>
          <div className="mt-3 space-y-3">
            {hotel.room_types?.map((r) => {
              const soldOut = r.rooms_available === 0;
              const tooSmall = guests > r.capacity * 3;
              return (
                <div key={r.id} data-testid="room-option" className={`flex overflow-hidden rounded-2xl border bg-white ${selected?.id === r.id ? "border-teal-500 ring-2 ring-teal-500/30" : "border-slate-200"}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={r.image_url} alt={r.name} className="w-36 shrink-0 object-cover sm:w-48" />
                  <div className="flex flex-1 flex-wrap items-center justify-between gap-3 p-4">
                    <div>
                      <h3 className="font-semibold">{r.name}</h3>
                      <p className="text-sm text-slate-600">{r.description}</p>
                      <p className="mt-1 text-xs text-slate-500">Sleeps {r.capacity} · {soldOut ? <span className="font-semibold text-rose-600">Sold out for these dates</span> : `${r.rooms_available} left`}</p>
                    </div>
                    <div className="text-right">
                      <div className="text-xl font-bold">{money(r.price_per_night)}</div>
                      <div className="text-xs text-slate-500">per night</div>
                      <button disabled={soldOut || tooSmall} onClick={() => { setSelected(r); setRooms(Math.max(1, Math.ceil(guests / r.capacity))); }}
                        className="mt-2 rounded-full bg-teal-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:bg-slate-300">
                        {selected?.id === r.id ? "Selected" : "Select"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <aside className="lg:sticky lg:top-20 lg:self-start">
          <form onSubmit={book} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" data-testid="booking-form">
            <h2 className="text-lg font-semibold">Your stay</h2>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs font-medium text-slate-600">Check-in
                <input type="date" min={today} className={input} value={checkIn} onChange={(e) => { setCheckIn(e.target.value); if (e.target.value >= checkOut) setCheckOut(addDays(e.target.value, 1)); }} />
              </label>
              <label className="text-xs font-medium text-slate-600">Check-out
                <input type="date" min={addDays(checkIn, 1)} className={input} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} />
              </label>
              <label className="text-xs font-medium text-slate-600">Guests
                <input type="number" min={1} max={12} className={input} value={guests} onChange={(e) => setGuests(Number(e.target.value))} />
              </label>
              <label className="text-xs font-medium text-slate-600">Rooms
                <input type="number" min={1} max={5} className={input} value={rooms} onChange={(e) => setRooms(Number(e.target.value))} />
              </label>
            </div>
            <label className="block text-xs font-medium text-slate-600">Full name
              <input required className={input} value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label className="block text-xs font-medium text-slate-600">Email
              <input required type="email" className={input} value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <label className="block text-xs font-medium text-slate-600">Special requests (optional)
              <textarea rows={2} className={input} value={requests} onChange={(e) => setRequests(e.target.value)} placeholder="Late check-in, cot, etc." />
            </label>
            <div className="rounded-xl bg-slate-50 p-3 text-sm">
              {selected ? (
                <>
                  <div className="flex justify-between"><span>{selected.name} × {rooms}</span><span>{money(selected.price_per_night)} / night</span></div>
                  <div className="flex justify-between text-slate-600"><span>{nights} night{nights === 1 ? "" : "s"}</span></div>
                  <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 text-base font-bold"><span>Total</span><span data-testid="booking-total">{money(total, 2)}</span></div>
                </>
              ) : <span className="text-slate-500">Select a room to see your total.</span>}
            </div>
            {error && <p className="rounded-xl bg-rose-50 p-2 text-sm text-rose-700">{error}</p>}
            {user ? (
              <button disabled={!selected || busy || nights < 1} className="w-full rounded-xl bg-teal-600 py-3 font-semibold text-white hover:bg-teal-700 disabled:bg-slate-300">
                {busy ? "Reserving…" : "Reserve & continue to payment"}
              </button>
            ) : (
              <button type="button" onClick={() => router.push(`/login?next=${encodeURIComponent(`/hotels/${slug}?check_in=${checkIn}&check_out=${checkOut}&guests=${guests}`)}`)}
                className="w-full rounded-xl bg-teal-600 py-3 font-semibold text-white hover:bg-teal-700">
                Sign in to reserve
              </button>
            )}
            <p className="text-center text-xs text-slate-500">Free cancellation until the day before check-in.</p>
          </form>
        </aside>
      </div>
    </div>
  );
}
