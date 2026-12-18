"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";

export default function Navbar() {
  const { user, logout } = useAuth();
  const path = usePathname();
  const router = useRouter();
  const link = (href: string, label: string) => (
    <Link href={href} className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition ${path.startsWith(href) ? "bg-teal-50 text-teal-800" : "text-slate-600 hover:text-slate-900"}`}>
      {label}
    </Link>
  );
  return (
    <header className="sticky top-0 z-[1000] border-b border-slate-200 bg-white/90 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:px-6">
        <Link href="/" className="mr-4 flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-teal-600 text-white">S</span>
          StayScape
        </Link>
        <div className="hidden items-center gap-1 sm:flex">
          {link("/hotels", "Explore")}
          {link("/planner", "Trip planner")}
          {user && link("/bookings", "My trips")}
          {user?.is_staff && link("/admin", "Admin")}
        </div>
        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <>
              <span className="hidden text-sm text-slate-600 md:inline">Hi, {user.first_name || user.username}</span>
              <button onClick={() => { logout(); router.push("/"); }} className="rounded-full border border-slate-300 px-4 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50">Sign in</Link>
              <Link href="/register" className="whitespace-nowrap rounded-full bg-teal-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-teal-700"><span className="sm:hidden">Join</span><span className="hidden sm:inline">Create account</span></Link>
            </>
          )}
        </div>
      </nav>
      <div className="flex gap-1 overflow-x-auto border-t border-slate-100 px-3 py-2 sm:hidden">
        {link("/hotels", "Explore")}
        {link("/planner", "Trip planner")}
        {user && link("/bookings", "My trips")}
        {user?.is_staff && link("/admin", "Admin")}
      </div>
    </header>
  );
}
