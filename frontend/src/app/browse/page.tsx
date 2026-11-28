"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import type { Category, Offering, Vendor } from "@/lib/types";
import { OfferingCard, VendorCard, Spinner, inputCls } from "@/components/ui";
import MapView from "@/components/MapView";
import { categoryEmoji } from "@/components/Artwork";

function BrowseInner() {
  const params = useSearchParams();
  const router = useRouter();
  const [tab, setTab] = useState<"offerings" | "vendors">("offerings");
  const [categories, setCategories] = useState<Category[]>([]);
  const [offerings, setOfferings] = useState<Offering[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [showMap, setShowMap] = useState(true);

  const categoryId = params.get("categoryId") || "";
  const type = params.get("type") || "";
  const q = params.get("q") || "";

  const setParam = (k: string, v: string) => {
    const p = new URLSearchParams(params.toString());
    v ? p.set(k, v) : p.delete(k);
    router.push(`/browse?${p.toString()}`);
  };

  useEffect(() => {
    api<{ categories: Category[] }>("/categories").then((d) => setCategories(d.categories)).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams();
    if (categoryId) qs.set("categoryId", categoryId);
    if (type) qs.set("type", type);
    if (q) qs.set("q", q);
    Promise.all([
      api<{ offerings: Offering[] }>(`/offerings?${qs}`),
      api<{ vendors: Vendor[] }>(`/vendors?${qs}`),
    ])
      .then(([o, v]) => {
        setOfferings(o.offerings);
        setVendors(v.vendors);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [categoryId, type, q]);

  const markers = vendors
    .filter((v) => v.latitude && v.longitude)
    .map((v) => ({
      id: v.id,
      lat: Number(v.latitude),
      lng: Number(v.longitude),
      label: v.businessName,
      href: `/vendors/${v.id}`,
      emoji: v.category ? categoryEmoji(v.category) : undefined,
    }));

  return (
    <div>
      <h1 className="text-2xl font-bold">Browse</h1>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <input
          placeholder="Search..."
          defaultValue={q}
          onKeyDown={(e) => e.key === "Enter" && setParam("q", (e.target as HTMLInputElement).value)}
          className={`${inputCls} max-w-xs`}
        />
        <select value={categoryId} onChange={(e) => setParam("categoryId", e.target.value)} className={`${inputCls} max-w-[200px]`}>
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {categoryEmoji(c)} {c.name}
            </option>
          ))}
        </select>
        <select value={type} onChange={(e) => setParam("type", e.target.value)} className={`${inputCls} max-w-[160px]`}>
          <option value="">Products & Services</option>
          <option value="PRODUCT">Products</option>
          <option value="SERVICE">Services</option>
        </select>
        <div className="ml-auto flex rounded-lg border border-slate-300 bg-white p-0.5 text-sm">
          {(["offerings", "vendors"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`rounded-md px-3 py-1 capitalize ${tab === t ? "bg-brand-600 text-white" : "text-slate-600"}`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {tab === "vendors" && (
        <button onClick={() => setShowMap(!showMap)} className="mt-4 text-sm text-brand-600 hover:underline">
          {showMap ? "Hide map" : "Show on map"}
        </button>
      )}
      {tab === "vendors" && showMap && (
        <div className="mt-3">
          <MapView markers={markers} height={360} />
          <p className="mt-1 text-xs text-slate-400">{markers.length} vendors on map · click a pin to open</p>
        </div>
      )}

      {loading ? (
        <Spinner />
      ) : tab === "offerings" ? (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {offerings.map((o) => (
            <OfferingCard key={o.id} offering={o} />
          ))}
          {offerings.length === 0 && <p className="col-span-full text-slate-500">No offerings match your filters.</p>}
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {vendors.map((v) => (
            <VendorCard key={v.id} vendor={v} />
          ))}
          {vendors.length === 0 && <p className="col-span-full text-slate-500">No vendors match your filters.</p>}
        </div>
      )}
    </div>
  );
}

export default function BrowsePage() {
  return (
    <Suspense fallback={<Spinner />}>
      <BrowseInner />
    </Suspense>
  );
}
