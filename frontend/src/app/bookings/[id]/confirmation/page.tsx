import { Suspense } from "react";
import RequireAuth from "@/components/RequireAuth";
import ConfirmationView from "./ConfirmationView";

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RequireAuth><ConfirmationView id={id} /></RequireAuth>;
}

export default function ConfirmationPage({ params }: PageProps<"/bookings/[id]/confirmation">) {
  return <Suspense fallback={<div className="p-10 text-center text-slate-500">Loading…</div>}><Content params={params} /></Suspense>;
}
