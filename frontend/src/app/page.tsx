"use client";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import HotelCard from "@/components/HotelCard";
import SearchBar from "@/components/SearchBar";
import { api, type Hotel } from "@/lib/api";

type City = { city: string; country: string; hotels: number };

export default function Home() {
  const [cities, setCities] = useState<City[]>([]);
  const [featured, setFeatured] = useState<Hotel[]>([]);
  useEffect(() => {
    api<City[]>("/cities/").then(setCities).catch(() => {});
    api<Hotel[]>("/hotels/").then((h) => setFeatured([...h].sort((a, b) => Number(b.guest_rating) - Number(a.guest_rating)).slice(0, 4))).catch(() => {});
  }, []);

  return (
    <>
      <section className="relative isolate overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=2000&q=80&auto=format&fit=crop" alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-slate-900/70 via-slate-900/40 to-slate-50" />
        <div className="mx-auto max-w-5xl px-4 pb-24 pt-24 text-center sm:px-6">
          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-6xl">Find your next stay</h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-slate-100">
            Search hotels on the map, book in seconds with secure payments, and let our AI trip planner build your itinerary.
          </p>
          <div className="mt-10"><Suspense fallback={<div className="h-14 rounded-2xl bg-white/80" />}><SearchBar /></Suspense></div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <h2 className="text-2xl font-bold text-slate-900">Popular destinations</h2>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {cities.map((c) => (
            <Link key={c.city} href={`/hotels?q=${encodeURIComponent(c.city)}`}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-teal-400 hover:shadow-md">
              <div className="font-semibold text-slate-900">{c.city}</div>
              <div className="text-sm text-slate-500">{c.country} · {c.hotels} hotel{c.hotels > 1 ? "s" : ""}</div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6">
        <div className="flex items-end justify-between">
          <h2 className="text-2xl font-bold text-slate-900">Top-rated hotels</h2>
          <Link href="/hotels" className="text-sm font-semibold text-teal-700 hover:underline">See all on the map →</Link>
        </div>
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          {featured.map((h) => <HotelCard key={h.id} hotel={h} />)}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <div className="grid items-center gap-6 rounded-3xl bg-teal-700 p-8 text-white sm:p-12 md:grid-cols-[2fr_1fr]">
          <div>
            <h2 className="text-2xl font-bold sm:text-3xl">Not sure where to go?</h2>
            <p className="mt-2 text-teal-50">Tell our trip planner your dates, budget and interests. It drafts a day-by-day plan and recommends hotels you can book right away.</p>
          </div>
          <Link href="/planner" className="justify-self-start rounded-full bg-white px-6 py-3 font-semibold text-teal-800 hover:bg-teal-50 md:justify-self-end">
            Open the trip planner
          </Link>
        </div>
      </section>
    </>
  );
}
