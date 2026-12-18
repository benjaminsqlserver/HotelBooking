export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

export type RoomType = {
  id: number; hotel: number; name: string; description: string; price_per_night: string;
  capacity: number; total_rooms: number; image_url: string; rooms_available: number | null;
};
export type Hotel = {
  id: number; name: string; slug: string; city: string; country: string; address: string;
  latitude: number; longitude: number; star_rating: number; guest_rating: string; image_url: string;
  amenities: string[]; min_price: string | null; is_active: boolean; description?: string; room_types?: RoomType[];
};
export type Payment = { id: number; amount: string; provider: string; status: string; card_last4: string; failure_reason: string; created_at: string };
export type Booking = {
  id: number; reference: string; room_type: number; room_name: string;
  hotel: { id: number; name: string; slug: string; city: string; country: string; image_url: string; address: string };
  check_in: string; check_out: string; nights: number; guests: number; rooms: number; guest_name: string;
  guest_email: string; special_requests: string; total_price: string; status: string; payments: Payment[];
  username: string; created_at: string;
};
export type User = { id: number; username: string; email: string; first_name: string; last_name: string; is_staff: boolean };

export class ApiError extends Error {
  constructor(public status: number, public data: unknown) {
    super(ApiError.message(data));
  }
  static message(data: unknown): string {
    if (!data || typeof data !== "object") return "Something went wrong. Please try again.";
    const d = data as Record<string, unknown>;
    if (typeof d.detail === "string") return d.detail;
    const first = Object.entries(d)[0];
    if (!first) return "Something went wrong.";
    const [field, val] = first;
    const msg = Array.isArray(val) ? String(val[0]) : String(val);
    return field === "non_field_errors" ? msg : `${field.replace(/_/g, " ")}: ${msg}`;
  }
}

const TOKEN_KEY = "stayscape_tokens";
type Tokens = { access: string; refresh: string };

export function getTokens(): Tokens | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(TOKEN_KEY);
  return raw ? (JSON.parse(raw) as Tokens) : null;
}
export function setTokens(t: Tokens | null) {
  if (t) localStorage.setItem(TOKEN_KEY, JSON.stringify(t));
  else localStorage.removeItem(TOKEN_KEY);
}

async function refresh(): Promise<boolean> {
  const t = getTokens();
  if (!t) return false;
  const r = await fetch(`${API_URL}/auth/refresh/`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ refresh: t.refresh }),
  });
  if (!r.ok) { setTokens(null); return false; }
  const data = await r.json();
  setTokens({ ...t, access: data.access });
  return true;
}

export async function api<T>(path: string, init: { method?: string; body?: unknown; auth?: boolean } = {}, retry = true): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const t = getTokens();
  if (t && init.auth !== false) headers.Authorization = `Bearer ${t.access}`;
  const r = await fetch(`${API_URL}${path}`, {
    method: init.method || "GET", headers, body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  if (r.status === 401 && t && retry && (await refresh())) return api<T>(path, init, false);
  const text = await r.text();
  const data = text ? JSON.parse(text) : null;
  if (!r.ok) throw new ApiError(r.status, data);
  return data as T;
}
