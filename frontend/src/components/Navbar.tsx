"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";

export default function Navbar() {
  const { user, logout, loading } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold text-brand-700">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">U</span>
          UrbanLinx
        </Link>

        <nav className="flex flex-wrap items-center gap-1 text-sm">
          <Link href="/browse" className="rounded-md px-3 py-1.5 hover:bg-slate-100">
            Browse
          </Link>
          {!loading && user && (
            <>
              <Link href="/orders" className="rounded-md px-3 py-1.5 hover:bg-slate-100">
                My Orders
              </Link>
              {user.role === "VENDOR" && (
                <Link href="/vendor" className="rounded-md px-3 py-1.5 hover:bg-slate-100">
                  Vendor Dashboard
                </Link>
              )}
              {user.role === "CUSTOMER" && (
                <Link href="/vendor/register" className="rounded-md px-3 py-1.5 hover:bg-slate-100">
                  Become a Vendor
                </Link>
              )}
              {user.role === "ADMIN" && (
                <Link href="/admin" className="rounded-md px-3 py-1.5 hover:bg-slate-100">
                  Admin
                </Link>
              )}
              <span className="ml-2 hidden text-slate-500 sm:inline">
                {user.name} <span className="text-xs uppercase text-brand-600">({user.role.toLowerCase()})</span>
              </span>
              <button
                onClick={handleLogout}
                className="ml-1 rounded-md border border-slate-300 px-3 py-1.5 hover:bg-slate-100"
              >
                Logout
              </button>
            </>
          )}
          {!loading && !user && (
            <>
              <Link href="/login" className="rounded-md px-3 py-1.5 hover:bg-slate-100">
                Login
              </Link>
              <Link
                href="/register"
                className="rounded-md bg-brand-600 px-3 py-1.5 font-medium text-white hover:bg-brand-700"
              >
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
