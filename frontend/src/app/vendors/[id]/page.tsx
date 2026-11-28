"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import type { Vendor } from "@/lib/types";
import { Badge, OfferingCard, Spinner, Stars } from "@/components/ui";
import MapView from "@/components/MapView";
import { VendorAvatar, categoryEmoji } from "@/components/Artwork";

export default function VendorPage() {
  const { id } = useParams<{ id: string }>();
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ vendor: Vendor }>(`/vendors/${id}`)
      .then((d) => setVendor(d.vendor))
      .catch((e) => setError(e.message));
  }, [id]);

  if (error) return <p className="text-red-600">{error}</p>;
  if (!vendor) return <Spinner />;

  const reviews = vendor.reviews || [];
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-4">
            <VendorAvatar name={vendor.businessName} category={vendor.category} />
            <div>
            <h1 className="text-2xl font-bold">{vendor.businessName}</h1>
            <p className="mt-1 text-sm text-slate-500">
              {vendor.category?.name} · {vendor.address}, {vendor.city}
            </p>
            {vendor.phone && <p className="mt-1 text-sm text-slate-500">📞 {vendor.phone}</p>}
            </div>
          </div>
          {vendor.isVerified ? <Badge tone="green">Verified vendor</Badge> : <Badge tone="amber">Pending verification</Badge>}
        </div>
        {vendor.description && <p className="mt-4 text-slate-700">{vendor.description}</p>}
        <div className="mt-3 text-sm">
          {reviews.length ? (
            <>
              <Stars value={avg} /> <span className="text-slate-500">{avg.toFixed(1)} · {reviews.length} reviews</span>
            </>
          ) : (
            <span className="text-slate-400">No reviews yet</span>
          )}
        </div>
      </div>

      {vendor.latitude && vendor.longitude && (
        <section>
          <h2 className="mb-3 text-lg font-semibold">Location</h2>
        <MapView
          markers={[{ id: vendor.id, lat: Number(vendor.latitude), lng: Number(vendor.longitude), label: vendor.businessName, emoji: vendor.category ? categoryEmoji(vendor.category) : undefined }]}
          zoom={15}
          height={280}
        />
          <p className="mt-2 text-sm text-slate-500">📍 {vendor.address}, {vendor.city}</p>
        </section>
      )}

      <section>
        <h2 className="mb-3 text-lg font-semibold">Offerings</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(vendor.offerings || []).map((o) => (
            <OfferingCard key={o.id} offering={{ ...o, vendor, category: vendor.category }} />
          ))}
          {(vendor.offerings || []).length === 0 && <p className="text-sm text-slate-500">No offerings listed.</p>}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Reviews</h2>
        <div className="space-y-3">
          {reviews.map((r) => (
            <div key={r.id} className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="font-medium">{r.customer?.name || "Customer"}</span>
                <Stars value={r.rating} />
              </div>
              {r.comment && <p className="mt-2 text-sm text-slate-600">{r.comment}</p>}
            </div>
          ))}
          {reviews.length === 0 && <p className="text-sm text-slate-500">Be the first to review after a completed order.</p>}
        </div>
      </section>
    </div>
  );
}
