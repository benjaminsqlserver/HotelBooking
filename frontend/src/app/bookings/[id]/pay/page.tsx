import { Suspense } from "react";
import RequireAuth from "@/components/RequireAuth";
import PayView from "./PayView";

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RequireAuth><PayView id={id} /></RequireAuth>;
}

export default function PayPage({ params }: PageProps<"/bookings/[id]/pay">) {
  return <Suspense fallback={<div className="p-10 text-center text-slate-500">Loading…</div>}><Content params={params} /></Suspense>;
}
