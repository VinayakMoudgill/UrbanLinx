"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Category, Offering } from "@/lib/types";
import { OfferingCard } from "@/components/ui";
import { CategoryTile } from "@/components/Artwork";

export default function Home() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [offerings, setOfferings] = useState<Offering[]>([]);

  useEffect(() => {
    api<{ categories: Category[] }>("/categories").then((d) => setCategories(d.categories)).catch(() => {});
    api<{ offerings: Offering[] }>("/offerings").then((d) => setOfferings(d.offerings.slice(0, 8))).catch(() => {});
  }, []);

  return (
    <div className="space-y-14">
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-700 to-brand-500 px-6 py-14 text-white sm:px-12">
        <div className="pointer-events-none absolute -right-10 -top-10 hidden select-none gap-3 opacity-90 md:grid md:grid-cols-3">
          {["🔧", "⚡", "🎂", "🧹", "🥬", "🧵", "🛠️", "💡", "🍞"].map((e, i) => (
            <span
              key={i}
              className="flex h-20 w-20 items-center justify-center rounded-2xl bg-white/10 text-4xl backdrop-blur-sm"
              style={{ transform: `rotate(${(i % 3) * 6 - 6}deg)` }}
            >
              {e}
            </span>
          ))}
        </div>
        <p className="text-sm font-medium uppercase tracking-wide text-brand-100">Local commerce, unified</p>
        <h1 className="mt-2 max-w-2xl text-3xl font-bold leading-tight sm:text-5xl">
          Find trusted local vendors and services near you.
        </h1>
        <p className="mt-4 max-w-xl text-brand-50">
          Discover neighborhood businesses, order products, book services, and leave reviews — all in one place.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/browse"
            className="inline-flex items-center justify-center rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-brand-700 shadow hover:bg-brand-50"
          >
            Browse vendors
          </Link>
          <Link
            href="/register"
            className="inline-flex items-center justify-center rounded-lg border-2 border-white/70 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/15"
          >
            List your business
          </Link>
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold">Categories</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`/browse?categoryId=${c.id}`}
              className="flex flex-col items-center rounded-xl border border-slate-200 bg-white p-4 text-center transition hover:border-brand-400 hover:shadow-sm"
            >
              <CategoryTile category={c} />
              <div className="mt-2 font-medium">{c.name}</div>
              <div className="mt-1 line-clamp-2 text-xs text-slate-500">{c.description}</div>
            </Link>
          ))}
          {categories.length === 0 && <p className="col-span-full text-sm text-slate-500">No categories yet.</p>}
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold">Latest offerings</h2>
          <Link href="/browse" className="text-sm text-brand-600 hover:underline">
            View all →
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {offerings.map((o) => (
            <OfferingCard key={o.id} offering={o} />
          ))}
          {offerings.length === 0 && <p className="col-span-full text-sm text-slate-500">No offerings yet.</p>}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {[
          ["Customers", "Browse categories, discover vendors, place orders and service requests, track status and review."],
          ["Vendors", "Register your business, manage offerings, approve and complete orders from local customers."],
          ["Admins", "Verify vendors, oversee users and view platform analytics to keep the marketplace trustworthy."],
        ].map(([t, d]) => (
          <div key={t} className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="font-semibold text-brand-700">{t}</h3>
            <p className="mt-2 text-sm text-slate-600">{d}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
