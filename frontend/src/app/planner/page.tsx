"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import HotelCard from "@/components/HotelCard";
import HotelMap from "@/components/HotelMap";
import RichText from "@/components/RichText";
import { api, type Hotel } from "@/lib/api";

type Msg = { role: "user" | "assistant"; content: string; hotels?: Hotel[] };
const SUGGESTIONS = [
  "Plan 3 days in Paris for a couple, under $200 a night",
  "Family beach holiday in Barcelona for 5 days",
  "Where should I stay in Tokyo for food and nightlife?",
  "A long weekend in Rome — what should I see?",
];

export default function PlannerPage() {
  return <Suspense><Planner /></Suspense>;
}

function Planner() {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [engine, setEngine] = useState("");
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [msgs]);

  const send = async (content: string) => {
    if (!content.trim() || busy) return;
    const next: Msg[] = [...msgs, { role: "user", content: content.trim() }];
    setMsgs(next); setText(""); setBusy(true);
    try {
      const r = await api<{ reply: string; hotels: Hotel[]; engine: string }>("/planner/", {
        method: "POST", auth: false, body: { messages: next.map(({ role, content }) => ({ role, content })) } });
      setEngine(r.engine);
      setMsgs([...next, { role: "assistant", content: r.reply, hotels: r.hotels }]);
    } catch {
      setMsgs([...next, { role: "assistant", content: "Sorry, I couldn't reach the planner. Please try again." }]);
    } finally { setBusy(false); }
  };

  const mapHotels = [...new Map(msgs.flatMap((m) => m.hotels ?? []).map((h) => [h.id, h])).values()];

  return (
    <div className="mx-auto grid max-w-[1500px] gap-4 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <section className="flex h-[calc(100vh-7rem)] min-h-[560px] flex-col rounded-2xl border border-slate-200 bg-white shadow-sm">
        <header className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
          <div>
            <h1 className="font-semibold">Trip planner</h1>
            <p className="text-xs text-slate-500">Itineraries, neighbourhoods and hotel picks — ask anything about your trip.</p>
          </div>
          <div className="flex items-center gap-2">
            {engine && <span className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-800">{engine === "claude" ? "AI: Claude" : "Built-in planner"}</span>}
            {msgs.length > 0 && <button onClick={() => setMsgs([])} className="text-xs font-medium text-slate-500 hover:text-slate-800">New chat</button>}
          </div>
        </header>
        <div className="flex-1 space-y-4 overflow-y-auto p-5" data-testid="chat-log">
          {msgs.length === 0 && (
            <div className="mx-auto max-w-lg py-8 text-center">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-teal-600 text-2xl text-white">✈</div>
              <h2 className="mt-4 text-xl font-semibold">Where to next?</h2>
              <p className="mt-1 text-sm text-slate-600">Tell me your destination, dates, budget and what you enjoy. I&apos;ll draft a plan and pick hotels you can book.</p>
              <div className="mt-6 grid gap-2 sm:grid-cols-2">
                {SUGGESTIONS.map((s) => (
                  <button key={s} onClick={() => send(s)} className="rounded-xl border border-slate-200 p-3 text-left text-sm text-slate-700 hover:border-teal-400 hover:bg-teal-50">{s}</button>
                ))}
              </div>
            </div>
          )}
          {msgs.map((m, i) => (
            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${m.role === "user" ? "bg-teal-600 text-white" : "bg-slate-100 text-slate-900"}`} data-testid={`msg-${m.role}`}>
                {m.role === "assistant" ? <RichText text={m.content} /> : <p className="text-sm">{m.content}</p>}
                {m.hotels && m.hotels.length > 0 && (
                  <div className="mt-3 space-y-2">{m.hotels.map((h) => <HotelCard key={h.id} hotel={h} />)}</div>
                )}
              </div>
            </div>
          ))}
          {busy && <div className="flex"><div className="rounded-2xl bg-slate-100 px-4 py-3 text-sm text-slate-500">Planning your trip…</div></div>}
          <div ref={end} />
        </div>
        <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex gap-2 border-t border-slate-200 p-3">
          <input aria-label="Message" value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. 4 days in Rome in May, budget $250/night"
            className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20" />
          <button disabled={busy || !text.trim()} className="rounded-xl bg-teal-600 px-5 text-sm font-semibold text-white hover:bg-teal-700 disabled:bg-slate-300">Send</button>
        </form>
      </section>
      <aside className="hidden h-[calc(100vh-7rem)] min-h-[560px] lg:block">
        {mapHotels.length ? <HotelMap hotels={mapHotels} /> : (
          <div className="grid h-full place-items-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            Hotels the planner recommends will appear on this map.
          </div>
        )}
      </aside>
    </div>
  );
}
