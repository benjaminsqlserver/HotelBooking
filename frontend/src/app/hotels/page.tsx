import { Suspense } from "react";
import HotelSearch from "./HotelSearch";

export default function HotelsPage() {
  return <Suspense fallback={<div className="p-10 text-center text-slate-500">Loading hotels…</div>}><HotelSearch /></Suspense>;
}
