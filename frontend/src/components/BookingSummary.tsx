import type { Booking } from "@/lib/api";
import { money, shortDate } from "@/lib/format";
import Status from "./Status";

export default function BookingSummary({ b }: { b: Booking }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={b.hotel.image_url} alt={b.hotel.name} className="h-40 w-full object-cover" />
      <div className="space-y-2 p-5 text-sm">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold">{b.hotel.name}</h2>
            <p className="text-slate-500">{b.hotel.city}, {b.hotel.country}</p>
          </div>
          <Status status={b.status} />
        </div>
        <dl className="grid grid-cols-2 gap-y-1">
          <dt className="text-slate-500">Reference</dt><dd className="font-mono font-semibold" data-testid="booking-ref">{b.reference}</dd>
          <dt className="text-slate-500">Room</dt><dd>{b.room_name} × {b.rooms}</dd>
          <dt className="text-slate-500">Check-in</dt><dd>{shortDate(b.check_in)}</dd>
          <dt className="text-slate-500">Check-out</dt><dd>{shortDate(b.check_out)}</dd>
          <dt className="text-slate-500">Guests</dt><dd>{b.guests} · {b.nights} night{b.nights === 1 ? "" : "s"}</dd>
        </dl>
        <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-bold"><span>Total</span><span>{money(b.total_price, 2)}</span></div>
      </div>
    </div>
  );
}
