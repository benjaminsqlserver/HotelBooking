import { Suspense } from "react";
import HotelDetail from "./HotelDetail";

async function Content({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <HotelDetail slug={slug} />;
}

export default function HotelPage({ params }: PageProps<"/hotels/[slug]">) {
  return <Suspense fallback={<div className="p-10 text-center text-slate-500">Loading…</div>}><Content params={params} /></Suspense>;
}
