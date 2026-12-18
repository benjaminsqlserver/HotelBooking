"use client";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import HotelCard from "@/components/HotelCard";
import HotelMap from "@/components/HotelMap";
import SearchBar from "@/components/SearchBar";
import { api, type Hotel } from "@/lib/api";

export default function HotelSearch() {
  const sp = useSearchParams();
  const [hotels, setHotels] = useState<Hotel[] | null>(null);
  const [error, setError] = useState("");
  const [stars, setStars] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState("rating");
  const [active, setActive] = useState<number | null>(null);

  const initial = { q: sp.get("q") ?? "", check_in: sp.get("check_in") ?? undefined, check_out: sp.get("check_out") ?? undefined, guests: sp.get("guests") ?? undefined };
  const stayQuery = useMemo(() => {
    const p = new URLSearchParams();
    for (const k of ["check_in", "check_out", "guests"]) { const v = sp.get(k); if (v) p.set(k, v); }
    const s = p.toString();
    return s ? `?${s}` : "";
  }, [sp]);

  useEffect(() => {
    const p = new URLSearchParams(sp.toString());
    if (stars) p.set("stars", stars);
    if (maxPrice) p.set("max_price", maxPrice);
    api<Hotel[]>(`/hotels/?${p}`).then(setHotels).catch((e) => setError(e.message));
  }, [sp, stars, maxPrice]);

  const sorted = useMemo(() => {
    if (!hotels) return null;
    const list = [...hotels];
    if (sort === "price") list.sort((a, b) => Number(a.min_price) - Number(b.min_price));
    else if (sort === "price-desc") list.sort((a, b) => Number(b.min_price) - Number(a.min_price));
    else list.sort((a, b) => Number(b.guest_rating) - Number(a.guest_rating));
    return list;
  }, [hotels, sort]);

  const select = "rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm";
  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6">
      <SearchBar key={sp.toString()} initial={initial} compact />
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <select aria-label="Star rating" className={select} value={stars} onChange={(e) => setStars(e.target.value)}>
          <option value="">Any stars</option><option value="3">3★ +</option><option value="4">4★ +</option><option value="5">5★ only</option>
        </select>
        <select aria-label="Max price" className={select} value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)}>
          <option value="">Any price</option><option value="150">Up to $150</option><option value="250">Up to $250</option><option value="400">Up to $400</option>
        </select>
        <select aria-label="Sort" className={select} value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="rating">Top rated</option><option value="price">Price: low to high</option><option value="price-desc">Price: high to low</option>
        </select>
        <span className="ml-auto text-sm text-slate-500" data-testid="result-count">
          {sorted ? `${sorted.length} hotel${sorted.length === 1 ? "" : "s"} found` : "Searching…"}
        </span>
      </div>
      {error && <p className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-3">
          {sorted?.map((h) => <HotelCard key={h.id} hotel={h} query={stayQuery} highlight={active === h.id} onHover={setActive} />)}
          {sorted && sorted.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500">
              No hotels match your search. Try another destination or fewer filters.
            </div>
          )}
        </div>
        <div className="h-[420px] lg:sticky lg:top-20 lg:h-[calc(100vh-7rem)]">
          <HotelMap hotels={sorted ?? []} activeId={active} onSelect={setActive} query={stayQuery} />
        </div>
      </div>
    </div>
  );
}
