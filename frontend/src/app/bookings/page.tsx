"use client";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import RequireAuth from "@/components/RequireAuth";
import Status from "@/components/Status";
import { api, type Booking } from "@/lib/api";
import { isoDate, money, shortDate } from "@/lib/format";

function Trips() {
  const [items, setItems] = useState<Booking[] | null>(null);
  const [msg, setMsg] = useState("");
  const load = () => api<Booking[]>("/bookings/").then(setItems);
  useEffect(() => { load(); }, []);
  const cancel = async (b: Booking) => {
    try { await api(`/bookings/${b.id}/cancel/`, { method: "POST" }); setMsg(`Booking ${b.reference} was cancelled.`); load(); }
    catch (e) { setMsg((e as Error).message); }
  };
  const today = isoDate(new Date());
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold">My trips</h1>
      {msg && <p className="mt-4 rounded-xl bg-teal-50 p-3 text-sm text-teal-800">{msg}</p>}
      {items && items.length === 0 && (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500">
          No trips yet. <Link className="font-semibold text-teal-700" href="/hotels">Find a hotel →</Link>
        </div>
      )}
      <div className="mt-6 space-y-3">
        {items?.map((b) => (
          <div key={b.id} data-testid="trip" className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white sm:flex-row">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={b.hotel.image_url} alt="" className="h-32 w-full object-cover sm:h-auto sm:w-48" />
            <div className="flex flex-1 flex-wrap items-center justify-between gap-4 p-4">
              <div>
                <div className="flex items-center gap-2"><h2 className="font-semibold">{b.hotel.name}</h2><Status status={b.status} /></div>
                <p className="text-sm text-slate-600">{b.hotel.city} · {b.room_name} · {b.guests} guest{b.guests > 1 ? "s" : ""}</p>
                <p className="text-sm text-slate-600">{shortDate(b.check_in)} → {shortDate(b.check_out)} · Ref <span className="font-mono">{b.reference}</span></p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-lg font-bold">{money(b.total_price, 2)}</span>
                {b.status === "pending" && <Link href={`/bookings/${b.id}/pay`} className="rounded-full bg-teal-600 px-4 py-1.5 text-sm font-semibold text-white">Pay now</Link>}
                {(b.status === "pending" || b.status === "confirmed") && b.check_in > today && (
                  <button onClick={() => cancel(b)} className="rounded-full border border-slate-300 px-4 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function BookingsPage() {
  return <Suspense><RequireAuth><Trips /></RequireAuth></Suspense>;
}
