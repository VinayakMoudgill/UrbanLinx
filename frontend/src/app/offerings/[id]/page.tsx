"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Offering } from "@/lib/types";
import { Alert, Badge, Spinner, btnPrimary, inputCls, inr } from "@/components/ui";
import { OfferingArt, categoryEmoji } from "@/components/Artwork";
import MapView from "@/components/MapView";

export default function OfferingPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [offering, setOffering] = useState<Offering | null>(null);
  const [error, setError] = useState("");
  const [qty, setQty] = useState(1);
  const [scheduledAt, setScheduledAt] = useState("");
  const [notes, setNotes] = useState("");
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ offering: Offering }>(`/offerings/${id}`)
      .then((d) => setOffering(d.offering))
      .catch((e) => setError(e.message));
  }, [id]);

  useEffect(() => {
    if (user?.address && !address) setAddress(user.address);
  }, [user, address]);

  if (error) return <p className="text-red-600">{error}</p>;
  if (!offering) return <Spinner />;

  const isService = offering.type === "SERVICE";
  const total = Number(offering.price) * qty;

  const placeOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return router.push("/login");
    setError("");
    setBusy(true);
    try {
      await api("/orders", {
        method: "POST",
        body: {
          offeringId: offering.id,
          quantity: qty,
          scheduledAt: isService ? scheduledAt : undefined,
          notes,
          deliveryAddress: address,
        },
      });
      router.push("/orders?placed=1");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <div>
        <div className="aspect-[4/3] overflow-hidden rounded-2xl shadow-md">
          <OfferingArt offering={offering} size="lg" />
        </div>
        {offering.vendor?.latitude && offering.vendor?.longitude && (
          <div className="mt-4">
            <p className="mb-2 text-sm font-medium text-slate-600">Vendor location</p>
            <MapView
              markers={[
                {
                  id: offering.vendor.id,
                  lat: Number(offering.vendor.latitude),
                  lng: Number(offering.vendor.longitude),
                  label: offering.vendor.businessName,
                  href: `/vendors/${offering.vendor.id}`,
                  emoji: offering.category ? categoryEmoji(offering.category) : undefined,
                },
              ]}
              zoom={14}
              height={220}
            />
          </div>
        )}
      </div>

      <div>
        <Badge tone={isService ? "blue" : "brand"}>{offering.type}</Badge>
        <h1 className="mt-2 text-2xl font-bold">{offering.name}</h1>
        {offering.vendor && (
          <p className="mt-1 text-sm text-slate-500">
            by{" "}
            <Link href={`/vendors/${offering.vendor.id}`} className="text-brand-600 hover:underline">
              {offering.vendor.businessName}
            </Link>{" "}
            · {offering.vendor.city}
          </p>
        )}
        <p className="mt-4 text-3xl font-bold text-brand-700">{inr(offering.price)}</p>
        {offering.description && <p className="mt-4 text-slate-700">{offering.description}</p>}

        <form onSubmit={placeOrder} className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold">{isService ? "Request this service" : "Order this product"}</h2>
          {error && <Alert>{error}</Alert>}
          {user?.role === "ADMIN" && <Alert tone="amber">Admins cannot place orders.</Alert>}

          {!isService && (
            <div>
              <label className="mb-1 block text-sm font-medium">Quantity</label>
              <input
                type="number"
                min={1}
                value={qty}
                onChange={(e) => setQty(Math.max(1, Number(e.target.value)))}
                className={`${inputCls} max-w-[120px]`}
              />
            </div>
          )}
          {isService && (
            <div>
              <label className="mb-1 block text-sm font-medium">Preferred date & time</label>
              <input
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className={inputCls}
                required
              />
            </div>
          )}
          <div>
            <label className="mb-1 block text-sm font-medium">{isService ? "Service address" : "Delivery address"}</label>
            <input value={address} onChange={(e) => setAddress(e.target.value)} className={inputCls} required />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Notes (optional)</label>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} className={inputCls} rows={2} />
          </div>
          <div className="flex items-center justify-between border-t border-slate-100 pt-4">
            <span className="text-sm text-slate-500">Total</span>
            <span className="text-xl font-bold">{inr(total)}</span>
          </div>
          <button className={`${btnPrimary} w-full`} disabled={busy || user?.role === "ADMIN"}>
            {!user ? "Log in to order" : busy ? "Placing..." : isService ? "Send request" : "Place order"}
          </button>
        </form>
      </div>
    </div>
  );
}
