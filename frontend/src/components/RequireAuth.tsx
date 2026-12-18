"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth";

export default function RequireAuth({ children, staff = false }: { children: React.ReactNode; staff?: boolean }) {
  const { user, ready } = useAuth();
  const router = useRouter();
  const path = usePathname();
  useEffect(() => {
    if (ready && !user) router.replace(`/login?next=${encodeURIComponent(path)}`);
  }, [ready, user, router, path]);
  if (!ready || !user) return <div className="p-10 text-center text-slate-500">Loading…</div>;
  if (staff && !user.is_staff) return <div className="p-10 text-center text-slate-600">This area is for administrators only.</div>;
  return <>{children}</>;
}
