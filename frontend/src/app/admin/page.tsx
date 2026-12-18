"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import RequireAuth from "@/components/RequireAuth";
import Status from "@/components/Status";
import { api, type Booking, type Hotel, type RoomType } from "@/lib/api";
import { money, shortDate, STATUS_LABEL } from "@/lib/format";
import { CityBars, RevenueChart } from "./charts";

type Stats = {
  total_revenue: string; total_bookings: number; confirmed_bookings: number; upcoming_check_ins: number;
  pending_payments: number; occupancy_rate: number; hotels: number; customers: number;
  revenue_by_month: { month: string; revenue: string; count: number }[];
  bookings_by_city: { city: string; bookings: number; revenue: string }[];
  bookings_by_status: Record<string, number>; recent_bookings: Booking[];
};

function Tile({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="text-sm text-slate-500">{label}</div>
      <div className="mt-1 text-3xl font-bold tabular-nums text-slate-900">{value}</div>
      {sub && <div className="mt-1 text-xs text-slate-500">{sub}</div>}
    </div>
  );
}

function BookingsTable({ rows, onStatus }: { rows: Booking[]; onStatus?: (b: Booking, s: string) => void }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead><tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
          <th className="py-2 pr-3">Ref</th><th className="pr-3">Guest</th><th className="pr-3">Hotel / room</th><th className="pr-3">Stay</th>
          <th className="pr-3 text-right">Total</th><th className="pr-3">Status</th>{onStatus && <th>Action</th>}
        </tr></thead>
        <tbody>
          {rows.map((b) => (
            <tr key={b.id} className="border-b border-slate-100" data-testid="admin-booking-row">
              <td className="py-2 pr-3 font-mono text-xs">{b.reference}</td>
              <td className="pr-3"><div className="font-medium">{b.guest_name}</div><div className="text-xs text-slate-500">{b.guest_email}</div></td>
              <td className="pr-3"><div>{b.hotel.name}</div><div className="text-xs text-slate-500">{b.room_name}</div></td>
              <td className="whitespace-nowrap pr-3 text-xs">{shortDate(b.check_in)} → {shortDate(b.check_out)}</td>
              <td className="pr-3 text-right tabular-nums">{money(b.total_price, 2)}</td>
              <td className="pr-3"><Status status={b.status} /></td>
              {onStatus && (
                <td>
                  <select aria-label={`Change status of ${b.reference}`} value={b.status} onChange={(e) => onStatus(b, e.target.value)} className="rounded-lg border border-slate-200 px-2 py-1 text-xs">
                    {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Overview() {
  const [s, setS] = useState<Stats | null>(null);
  useEffect(() => { api<Stats>("/admin/stats/").then(setS); }, []);
  if (!s) return <p className="text-slate-500">Loading statistics…</p>;
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label="Total revenue" value={money(s.total_revenue)} sub="Successful payments" />
        <Tile label="Bookings" value={s.total_bookings} sub={`${s.confirmed_bookings} confirmed or completed`} />
        <Tile label="Occupancy today" value={`${s.occupancy_rate}%`} sub={`${s.upcoming_check_ins} upcoming check-ins`} />
        <Tile label="Awaiting payment" value={s.pending_payments} sub={`${s.hotels} hotels · ${s.customers} customers`} />
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-5"><RevenueChart data={s.revenue_by_month} /></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5"><CityBars data={s.bookings_by_city} /></div>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="mb-3 font-semibold">Recent bookings</h3>
        <BookingsTable rows={s.recent_bookings} />
      </div>
    </div>
  );
}

function Bookings() {
  const [rows, setRows] = useState<Booking[]>([]);
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState("");
  const load = useCallback(() => {
    const p = new URLSearchParams(); if (status) p.set("status", status); if (q) p.set("q", q);
    api<Booking[]>(`/admin/bookings/?${p}`).then(setRows);
  }, [status, q]);
  useEffect(() => { load(); }, [load]);
  const change = async (b: Booking, s: string) => {
    await api(`/admin/bookings/${b.id}/`, { method: "PATCH", body: { status: s } });
    setMsg(`${b.reference} marked as ${STATUS_LABEL[s].toLowerCase()}.`); load();
  };
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="mb-4 flex flex-wrap gap-2">
        <input aria-label="Search bookings" placeholder="Search reference, guest or hotel" value={q} onChange={(e) => setQ(e.target.value)} className="w-72 rounded-xl border border-slate-200 px-3 py-2 text-sm" />
        <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
          <option value="">All statuses</option>{Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <span className="ml-auto self-center text-sm text-slate-500">{rows.length} bookings</span>
      </div>
      {msg && <p className="mb-3 rounded-xl bg-teal-50 p-2 text-sm text-teal-800">{msg}</p>}
      <BookingsTable rows={rows} onStatus={change} />
    </div>
  );
}

const EMPTY = { name: "", slug: "", city: "", country: "", address: "", description: "", latitude: "", longitude: "", star_rating: "4", guest_rating: "8.5", image_url: "", amenities: "", is_active: true };

function Hotels() {
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [form, setForm] = useState<typeof EMPTY & { id?: number }>(EMPTY);
  const [open, setOpen] = useState(false);
  const [rooms, setRooms] = useState<RoomType[]>([]);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const load = () => api<Hotel[]>("/admin/hotels/").then(setHotels);
  useEffect(() => { load(); }, []);

  const edit = (h?: Hotel) => {
    setErr(""); setOpen(true);
    if (!h) { setForm(EMPTY); setRooms([]); return; }
    setForm({ ...h, latitude: String(h.latitude), longitude: String(h.longitude), star_rating: String(h.star_rating), amenities: h.amenities.join(", "), description: h.description ?? "" });
    api<RoomType[]>(`/admin/room-types/?hotel=${h.id}`).then(setRooms);
  };
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    const slug = form.slug || form.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    const body = { ...form, slug, latitude: Number(form.latitude), longitude: Number(form.longitude), star_rating: Number(form.star_rating),
      amenities: form.amenities.split(",").map((a) => a.trim()).filter(Boolean) };
    try {
      const h = await api<Hotel>(form.id ? `/admin/hotels/${form.id}/` : "/admin/hotels/", { method: form.id ? "PATCH" : "POST", body });
      setMsg(`Saved ${h.name}.`); setForm({ ...form, id: h.id, slug }); load();
    } catch (e2) { setErr((e2 as Error).message); }
  };
  const saveRoom = async (r: Partial<RoomType>) => {
    try {
      if (r.id) await api(`/admin/room-types/${r.id}/`, { method: "PATCH", body: r });
      else await api("/admin/room-types/", { method: "POST", body: { ...r, hotel: form.id } });
      setRooms(await api<RoomType[]>(`/admin/room-types/?hotel=${form.id}`)); setMsg("Room saved.");
    } catch (e2) { setErr((e2 as Error).message); }
  };
  const field = (k: keyof typeof EMPTY, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="text-xs font-medium text-slate-600">{label}
      <input {...props} value={String(form[k])} onChange={(e) => setForm({ ...form, [k]: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
    </label>
  );
  return (
    <div className="space-y-4">
      {msg && <p className="rounded-xl bg-teal-50 p-2 text-sm text-teal-800">{msg}</p>}
      {open && (
        <form onSubmit={save} className="space-y-3 rounded-2xl border border-teal-200 bg-white p-5" data-testid="hotel-form">
          <div className="flex items-center justify-between"><h3 className="font-semibold">{form.id ? `Edit ${form.name}` : "Add a hotel"}</h3>
            <button type="button" onClick={() => setOpen(false)} className="text-sm text-slate-500">Close</button></div>
          <div className="grid gap-3 md:grid-cols-3">
            {field("name", "Name", { required: true })}{field("city", "City", { required: true })}{field("country", "Country", { required: true })}
            {field("address", "Address", { required: true })}{field("latitude", "Latitude", { required: true, type: "number", step: "any" })}{field("longitude", "Longitude", { required: true, type: "number", step: "any" })}
            {field("star_rating", "Stars (1-5)", { type: "number", min: 1, max: 5 })}{field("guest_rating", "Guest rating", { type: "number", step: "0.1", min: 0, max: 10 })}{field("image_url", "Photo URL", { type: "url" })}
          </div>
          {field("amenities", "Amenities (comma separated)")}
          <label className="block text-xs font-medium text-slate-600">Description
            <textarea required rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} /> Listed on the site</label>
          {err && <p className="rounded-xl bg-rose-50 p-2 text-sm text-rose-700">{err}</p>}
          <button className="rounded-xl bg-teal-600 px-5 py-2 text-sm font-semibold text-white">Save hotel</button>
          {form.id && (
            <div className="border-t border-slate-200 pt-3">
              <h4 className="mb-2 font-semibold">Room types</h4>
              <table className="w-full text-sm"><thead><tr className="text-left text-xs text-slate-500"><th>Name</th><th>Price / night</th><th>Sleeps</th><th>Rooms</th><th /></tr></thead>
                <tbody>
                  {[...rooms, { id: 0, name: "", description: "", price_per_night: "", capacity: 2, total_rooms: 1, image_url: "" } as unknown as RoomType].map((r) => (
                    <RoomRow key={r.id || `new-${rooms.length}`} room={r} onSave={saveRoom} />
                  ))}
                </tbody></table>
            </div>
          )}
        </form>
      )}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-3 flex items-center justify-between"><h3 className="font-semibold">{hotels.length} hotels</h3>
          <button onClick={() => edit()} className="rounded-full bg-teal-600 px-4 py-1.5 text-sm font-semibold text-white">+ Add hotel</button></div>
        <table className="w-full text-sm"><thead><tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500"><th className="py-2">Hotel</th><th>City</th><th>Stars</th><th>Rating</th><th>Listed</th><th /></tr></thead>
          <tbody>{hotels.map((h) => (
            <tr key={h.id} className="border-b border-slate-100">
              <td className="py-2 font-medium">{h.name}</td><td>{h.city}, {h.country}</td><td>{h.star_rating}★</td><td>{h.guest_rating}</td>
              <td>{h.is_active ? "Yes" : <span className="text-rose-600">Hidden</span>}</td>
              <td className="text-right"><button onClick={() => edit(h)} className="text-sm font-medium text-teal-700 hover:underline">Edit</button></td>
            </tr>))}</tbody></table>
      </div>
    </div>
  );
}

function RoomRow({ room, onSave }: { room: RoomType; onSave: (r: Partial<RoomType>) => void }) {
  const [r, setR] = useState(room);
  const cell = "w-full rounded-lg border border-slate-200 px-2 py-1 text-sm";
  return (
    <tr>
      <td className="pr-2 py-1"><input aria-label="Room name" placeholder="New room type" className={cell} value={r.name} onChange={(e) => setR({ ...r, name: e.target.value })} /></td>
      <td className="pr-2"><input aria-label="Price" type="number" className={cell} value={r.price_per_night} onChange={(e) => setR({ ...r, price_per_night: e.target.value })} /></td>
      <td className="pr-2"><input aria-label="Capacity" type="number" className={cell} value={r.capacity} onChange={(e) => setR({ ...r, capacity: Number(e.target.value) })} /></td>
      <td className="pr-2"><input aria-label="Total rooms" type="number" className={cell} value={r.total_rooms} onChange={(e) => setR({ ...r, total_rooms: Number(e.target.value) })} /></td>
      <td><button type="button" disabled={!r.name || !r.price_per_night} onClick={() => onSave(r.id ? r : { ...r, id: undefined })} className="rounded-lg bg-slate-800 px-3 py-1 text-xs font-semibold text-white disabled:bg-slate-300">{r.id ? "Update" : "Add"}</button></td>
    </tr>
  );
}

function Dashboard() {
  const [tab, setTab] = useState<"overview" | "bookings" | "hotels">("overview");
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">Admin dashboard</h1>
        <div className="flex rounded-full bg-slate-200/70 p-1">
          {(["overview", "bookings", "hotels"] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`rounded-full px-4 py-1.5 text-sm font-medium capitalize ${tab === t ? "bg-white text-slate-900 shadow" : "text-slate-600"}`}>{t}</button>
          ))}
        </div>
      </div>
      <div className="mt-6">{tab === "overview" ? <Overview /> : tab === "bookings" ? <Bookings /> : <Hotels />}</div>
    </div>
  );
}

export default function AdminPage() {
  return <Suspense><RequireAuth staff><Dashboard /></RequireAuth></Suspense>;
}
