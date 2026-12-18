"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { addDays, isoDate } from "@/lib/format";

export default function SearchBar({ initial = {} as { q?: string; check_in?: string; check_out?: string; guests?: string }, compact = false }) {
  const router = useRouter();
  const today = isoDate(new Date());
  const [q, setQ] = useState(initial.q ?? "");
  const [checkIn, setCheckIn] = useState(initial.check_in ?? addDays(today, 14));
  const [checkOut, setCheckOut] = useState(initial.check_out ?? addDays(today, 17));
  const [guests, setGuests] = useState(initial.guests ?? "2");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const p = new URLSearchParams({ check_in: checkIn, check_out: checkOut, guests });
    if (q.trim()) p.set("q", q.trim());
    router.push(`/hotels?${p}`);
  };
  const field = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20";
  return (
    <form onSubmit={submit} className={`grid gap-2 rounded-2xl bg-white p-2 shadow-lg ring-1 ring-slate-900/5 ${compact ? "md:grid-cols-[2fr_1fr_1fr_100px_auto]" : "md:grid-cols-[2fr_1fr_1fr_110px_auto]"}`}>
      <label className="block"><span className="sr-only">Destination</span>
        <input aria-label="Destination" className={field} placeholder="Where are you going? e.g. Paris" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      <label className="block"><span className="sr-only">Check-in</span>
        <input aria-label="Check-in" type="date" min={today} className={field} value={checkIn}
          onChange={(e) => { setCheckIn(e.target.value); if (e.target.value >= checkOut) setCheckOut(addDays(e.target.value, 1)); }} />
      </label>
      <label className="block"><span className="sr-only">Check-out</span>
        <input aria-label="Check-out" type="date" min={addDays(checkIn, 1)} className={field} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} />
      </label>
      <label className="block"><span className="sr-only">Guests</span>
        <select aria-label="Guests" className={field} value={guests} onChange={(e) => setGuests(e.target.value)}>
          {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n} guest{n > 1 ? "s" : ""}</option>)}
        </select>
      </label>
      <button className="rounded-xl bg-teal-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-teal-700">Search</button>
    </form>
  );
}
