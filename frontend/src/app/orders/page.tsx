"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { payForOrder } from "@/lib/razorpay";
import type { Order } from "@/lib/types";
import { Alert, Badge, Spinner, StatusBadge, btnPrimary, btnSecondary, inputCls, inr } from "@/components/ui";
import { OfferingArt } from "@/components/Artwork";

function ReviewForm({ order, onDone }: { order: Order; onDone: () => void }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      await api("/reviews", { method: "POST", body: { orderId: order.id, rating, comment } });
      onDone();
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-3 space-y-2 rounded-lg bg-slate-50 p-3">
      {err && <Alert>{err}</Alert>}
      <div className="flex items-center gap-2 text-sm">
        <span>Rating:</span>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            type="button"
            key={n}
            onClick={() => setRating(n)}
            className={`text-xl ${n <= rating ? "text-amber-500" : "text-slate-300"}`}
          >
            ★
          </button>
        ))}
      </div>
      <textarea
        placeholder="Share your experience (optional)"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        className={inputCls}
        rows={2}
      />
      <button className={btnPrimary} disabled={busy}>
        Submit review
      </button>
    </form>
  );
}

function OrdersInner() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const [orders, setOrders] = useState<Order[]>([]);
  const [fetching, setFetching] = useState(true);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [reviewing, setReviewing] = useState<number | null>(null);

  const load = useCallback(() => {
    setFetching(true);
    api<{ orders: Order[] }>("/orders/mine")
      .then((d) => setOrders(d.orders))
      .catch((e) => setErr(e.message))
      .finally(() => setFetching(false));
  }, []);

  useEffect(() => {
    if (!loading && !user) router.push("/login");
    if (user) load();
  }, [user, loading, router, load]);

  useEffect(() => {
    if (params.get("placed")) setMsg("Order placed! The vendor will review it shortly.");
  }, [params]);

  const cancel = async (id: number) => {
    setErr("");
    try {
      await api(`/orders/${id}/status`, { method: "PATCH", body: { status: "CANCELLED" } });
      load();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const pay = async (order: Order) => {
    if (!user) return;
    setErr("");
    try {
      await payForOrder(order.id, user);
      setMsg("Payment successful.");
      load();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  if (loading || (user && fetching && orders.length === 0)) return <Spinner />;

  return (
    <div>
      <h1 className="text-2xl font-bold">My Orders</h1>
      <div className="mt-4 space-y-3">
        {msg && <Alert tone="green">{msg}</Alert>}
        {err && <Alert>{err}</Alert>}
      </div>

      <div className="mt-6 space-y-4">
        {orders.map((o) => (
          <div key={o.id} className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex gap-3">
                {o.offering && (
                  <div className="h-16 w-20 shrink-0 overflow-hidden rounded-lg">
                    <OfferingArt offering={{ ...o.offering, category: o.vendor?.category }} size="sm" />
                  </div>
                )}
                <div>
                <p className="text-xs text-slate-400">
                  Order #{o.id} · {new Date(o.createdAt).toLocaleString()}
                </p>
                <h3 className="mt-1 font-semibold">
                  {o.offering?.name} {o.quantity > 1 && `× ${o.quantity}`}
                </h3>
                <p className="text-sm text-slate-500">
                  {o.vendor && (
                    <Link href={`/vendors/${o.vendor.id}`} className="text-brand-600 hover:underline">
                      {o.vendor.businessName}
                    </Link>
                  )}
                  {o.scheduledAt && <> · Scheduled: {new Date(o.scheduledAt).toLocaleString()}</>}
                </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold">{inr(o.totalAmount)}</p>
                <div className="mt-1 flex justify-end gap-1">
                  <StatusBadge status={o.status} />
                  <Badge tone={o.paymentStatus === "PAID" ? "green" : "slate"}>{o.paymentStatus}</Badge>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {o.status === "PENDING" && (
                <button onClick={() => cancel(o.id)} className={btnSecondary}>
                  Cancel order
                </button>
              )}
              {(o.status === "APPROVED" || o.status === "COMPLETED") && o.paymentStatus !== "PAID" && (
                <button onClick={() => pay(o)} className={btnPrimary}>
                  Pay {inr(o.totalAmount)}
                </button>
              )}
              {o.status === "COMPLETED" && !o.review && reviewing !== o.id && (
                <button onClick={() => setReviewing(o.id)} className={btnSecondary}>
                  Leave a review
                </button>
              )}
              {o.review && (
                <span className="text-sm text-slate-500">
                  You rated this {"★".repeat(o.review.rating)}
                </span>
              )}
            </div>
            {reviewing === o.id && (
              <ReviewForm
                order={o}
                onDone={() => {
                  setReviewing(null);
                  load();
                }}
              />
            )}
          </div>
        ))}
        {!fetching && orders.length === 0 && (
          <p className="text-slate-500">
            You have no orders yet.{" "}
            <Link href="/browse" className="text-brand-600 hover:underline">
              Browse offerings
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}

export default function OrdersPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <OrdersInner />
    </Suspense>
  );
}
