"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import BookingSummary from "@/components/BookingSummary";
import { api, ApiError, type Booking } from "@/lib/api";
import { money } from "@/lib/format";

export default function PayView({ id }: { id: string }) {
  const router = useRouter();
  const sp = useSearchParams();
  const [b, setB] = useState<Booking | null>(null);
  const [mode, setMode] = useState<"test" | "stripe" | null>(null);
  const [card, setCard] = useState("");
  const [exp, setExp] = useState("");
  const [cvc, setCvc] = useState("");
  const [holder, setHolder] = useState("");
  const [error, setError] = useState(sp.get("cancelled") ? "Payment was cancelled. You can try again." : "");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<Booking>(`/bookings/${id}/`).then((x) => { setB(x); setHolder(x.guest_name); }).catch((e) => setError(e.message));
    api<{ mode: "test" | "stripe" }>("/payments/config/").then((c) => setMode(c.mode));
  }, [id]);
  useEffect(() => { if (b && b.status !== "pending") router.replace(`/bookings/${id}/confirmation`); }, [b, id, router]);

  const pay = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      if (mode === "stripe") {
        const r = await api<{ checkout_url: string }>(`/bookings/${id}/pay/`, { method: "POST", body: {} });
        window.location.href = r.checkout_url;
        return;
      }
      const [mm, yy] = exp.split("/").map((s) => s.trim());
      const r = await api<{ payment_status: string; detail: string }>(`/bookings/${id}/pay/`, { method: "POST", body: {
        card_number: card, exp_month: Number(mm), exp_year: 2000 + Number(yy), cvc, name: holder } });
      if (r.payment_status !== "succeeded") { setError(r.detail || "Payment failed."); setBusy(false); return; }
      router.push(`/bookings/${id}/confirmation`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Payment failed.");
      setBusy(false);
    }
  };

  const fmtCard = (v: string) => v.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim();
  const fmtExp = (v: string) => { const d = v.replace(/\D/g, "").slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d; };
  const input = "w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20";

  if (!b) return <div className="p-10 text-center text-slate-500">{error || "Loading booking…"}</div>;
  return (
    <div className="mx-auto grid max-w-5xl gap-6 px-4 py-10 sm:px-6 md:grid-cols-[1fr_1.1fr]">
      <BookingSummary b={b} />
      <form onSubmit={pay} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm" data-testid="payment-form">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold">Secure payment</h1>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">🔒 Powered by Stripe</span>
        </div>
        {mode === "test" && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <strong>Test mode</strong> — no real money moves. Use card <code className="font-mono">4242 4242 4242 4242</code>, any future expiry and any CVC.
            Card <code className="font-mono">4000 0000 0000 0002</code> simulates a decline.
          </div>
        )}
        {mode === "stripe" ? (
          <p className="text-sm text-slate-600">You&apos;ll be redirected to Stripe&apos;s secure checkout page to complete your payment of <strong>{money(b.total_price, 2)}</strong>.</p>
        ) : (
          <>
            <label className="block text-xs font-medium text-slate-600">Name on card
              <input required className={input} value={holder} onChange={(e) => setHolder(e.target.value)} />
            </label>
            <label className="block text-xs font-medium text-slate-600">Card number
              <input required inputMode="numeric" autoComplete="cc-number" placeholder="1234 5678 9012 3456" className={`${input} font-mono`} value={card} onChange={(e) => setCard(fmtCard(e.target.value))} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-medium text-slate-600">Expiry (MM/YY)
                <input required placeholder="12/29" className={`${input} font-mono`} value={exp} onChange={(e) => setExp(fmtExp(e.target.value))} />
              </label>
              <label className="block text-xs font-medium text-slate-600">CVC
                <input required inputMode="numeric" placeholder="123" className={`${input} font-mono`} value={cvc} onChange={(e) => setCvc(e.target.value.replace(/\D/g, "").slice(0, 4))} />
              </label>
            </div>
          </>
        )}
        {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
        <button disabled={busy || !mode} className="w-full rounded-xl bg-teal-600 py-3 font-semibold text-white hover:bg-teal-700 disabled:bg-slate-300">
          {busy ? "Processing…" : `Pay ${money(b.total_price, 2)}`}
        </button>
      </form>
    </div>
  );
}
