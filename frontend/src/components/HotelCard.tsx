import Link from "next/link";
import type { Hotel } from "@/lib/api";
import { money } from "@/lib/format";
import Stars from "./Stars";

export default function HotelCard({ hotel, query = "", highlight = false, onHover }: {
  hotel: Hotel; query?: string; highlight?: boolean; onHover?: (id: number | null) => void;
}) {
  return (
    <Link
      href={`/hotels/${hotel.slug}${query}`}
      onMouseEnter={() => onHover?.(hotel.id)} onMouseLeave={() => onHover?.(null)}
      data-testid="hotel-card"
      className={`group flex overflow-hidden rounded-2xl border bg-white shadow-sm transition hover:shadow-md ${highlight ? "border-teal-500 ring-2 ring-teal-500/30" : "border-slate-200"}`}
    >
      <div className="relative w-40 shrink-0 sm:w-52">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={hotel.image_url} alt={hotel.name} className="h-full w-full object-cover transition group-hover:scale-105" />
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-semibold text-slate-900">{hotel.name}</h3>
            <p className="text-sm text-slate-500">{hotel.city}, {hotel.country}</p>
          </div>
          <span className="rounded-lg bg-teal-700 px-2 py-1 text-sm font-bold text-white">{hotel.guest_rating}</span>
        </div>
        <Stars n={hotel.star_rating} />
        <div className="mt-2 flex flex-wrap gap-1">
          {hotel.amenities.slice(0, 3).map((a) => (
            <span key={a} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{a}</span>
          ))}
        </div>
        <div className="mt-auto pt-3 text-right">
          <span className="text-xs text-slate-500">from </span>
          <span className="text-lg font-bold text-slate-900">{money(hotel.min_price)}</span>
          <span className="text-xs text-slate-500"> / night</span>
        </div>
      </div>
    </Link>
  );
}
