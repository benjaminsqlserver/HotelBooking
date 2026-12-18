"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import BookingSummary from "@/components/BookingSummary";
import { api, type Booking } from "@/lib/api";

export default function ConfirmationView({ id }: { id: string }) {
  const sp = useSearchParams();
  const [b, setB] = useState<Booking | null>(null);
  useEffect(() => {
    api<Booking>(`/bookings/${id}/verify/`, { method: "POST", body: { session_id: sp.get("session_id") ?? "" } }).then(setB);
  }, [id, sp]);
  if (!b) return <div className="p-10 text-center text-slate-500">Confirming your booking…</div>;
  const ok = b.status === "confirmed" || b.status === "completed";
  return (
    <div className="mx-auto max-w-xl px-4 py-12 text-center sm:px-6">
      <div className={`mx-auto grid h-16 w-16 place-items-center rounded-full text-3xl ${ok ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>{ok ? "✓" : "…"}</div>
      <h1 className="mt-4 text-3xl font-bold">{ok ? "You're booked!" : "Payment pending"}</h1>
      <p className="mt-2 text-slate-600">
        {ok ? `A confirmation has been sent to ${b.guest_email}. Show your reference at check-in.` : "We haven't received your payment yet."}
      </p>
      <div className="mt-6 text-left"><BookingSummary b={b} /></div>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/bookings" className="rounded-full bg-teal-600 px-5 py-2.5 font-semibold text-white hover:bg-teal-700">View my trips</Link>
        <Link href="/planner" className="rounded-full border border-slate-300 px-5 py-2.5 font-semibold text-slate-700 hover:bg-slate-50">Plan my itinerary</Link>
      </div>
    </div>
  );
}
