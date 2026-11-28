"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Offering, Order, Vendor } from "@/lib/types";
import { Alert, Badge, Spinner, StatusBadge, btnPrimary, btnSecondary, inputCls, inr } from "@/components/ui";
import { OfferingArt } from "@/components/Artwork";
import MapView from "@/components/MapView";

const emptyOffering = { name: "", description: "", type: "PRODUCT", price: "", imageUrl: "" };

export default function VendorDashboard() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [tab, setTab] = useState<"orders" | "offerings" | "profile">("orders");
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [form, setForm] = useState<any>(emptyOffering);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [profile, setProfile] = useState<any>(null);

  const load = useCallback(async () => {
    try {
      const [v, o] = await Promise.all([
        api<{ vendor: Vendor }>("/vendors/me"),
        api<{ orders: Order[] }>("/orders/vendor"),
      ]);
      setVendor(v.vendor);
      setOrders(o.orders);
      setProfile({
        businessName: v.vendor.businessName,
        description: v.vendor.description || "",
        address: v.vendor.address,
        city: v.vendor.city,
        phone: v.vendor.phone || "",
        latitude: v.vendor.latitude || "",
        longitude: v.vendor.longitude || "",
      });
    } catch (e: any) {
      setErr(e.message);
    }
  }, []);

  useEffect(() => {
    if (loading) return;
    if (!user) return router.push("/login");
    if (user.role !== "VENDOR") return router.push("/vendor/register");
    load();
  }, [user, loading, router, load]);

  const flash = (m: string) => {
    setMsg(m);
    setTimeout(() => setMsg(""), 3000);
  };

  const setStatus = async (id: number, status: string) => {
    setErr("");
    try {
      await api(`/orders/${id}/status`, { method: "PATCH", body: { status } });
      flash(`Order #${id} marked ${status}`);
      load();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const saveOffering = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    try {
      if (editingId) await api(`/offerings/${editingId}`, { method: "PUT", body: form });
      else await api("/offerings", { method: "POST", body: form });
      setForm(emptyOffering);
      setEditingId(null);
      flash("Offering saved");
      load();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const toggleAvail = async (o: Offering) => {
    setErr("");
    try {
      await api(`/offerings/${o.id}`, { method: "PUT", body: { isAvailable: !o.isAvailable } });
      load();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    try {
      await api("/vendors/me", {
        method: "PUT",
        body: {
          ...profile,
          latitude: profile.latitude ? Number(profile.latitude) : null,
          longitude: profile.longitude ? Number(profile.longitude) : null,
        },
      });
      flash("Profile updated");
      load();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  if (loading || (!vendor && !err)) return <Spinner />;
  if (!vendor) return <Alert>{err}</Alert>;

  const pending = orders.filter((o) => o.status === "PENDING").length;
  const revenue = orders.filter((o) => o.status === "COMPLETED").reduce((s, o) => s + Number(o.totalAmount), 0);

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{vendor.businessName}</h1>
          <p className="text-sm text-slate-500">
            {vendor.category?.name} · {vendor.city}
          </p>
        </div>
        {vendor.isVerified ? (
          <Badge tone="green">Verified</Badge>
        ) : (
          <Badge tone="amber">Awaiting admin verification — offerings hidden from customers</Badge>
        )}
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Total orders", orders.length],
          ["Pending", pending],
          ["Completed revenue", inr(revenue)],
          ["Offerings", vendor.offerings?.length || 0],
        ].map(([l, v]) => (
          <div key={l as string} className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">{l}</p>
            <p className="mt-1 text-xl font-bold">{v}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 flex gap-1 border-b border-slate-200">
        {(["orders", "offerings", "profile"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm capitalize ${tab === t ? "border-b-2 border-brand-600 font-medium text-brand-700" : "text-slate-500"}`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-3">
        {msg && <Alert tone="green">{msg}</Alert>}
        {err && <Alert>{err}</Alert>}
      </div>

      {tab === "orders" && (
        <div className="mt-4 space-y-3">
          {orders.map((o) => (
            <div key={o.id} className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-slate-400">
                    #{o.id} · {new Date(o.createdAt).toLocaleString()}
                  </p>
                  <p className="font-semibold">
                    {o.offering?.name} {o.quantity > 1 && `× ${o.quantity}`}
                  </p>
                  <p className="text-sm text-slate-500">
                    {o.customer?.name} · {o.customer?.phone || o.customer?.email}
                  </p>
                  {o.deliveryAddress && <p className="text-sm text-slate-500">📍 {o.deliveryAddress}</p>}
                  {o.scheduledAt && <p className="text-sm text-slate-500">🗓 {new Date(o.scheduledAt).toLocaleString()}</p>}
                  {o.notes && <p className="mt-1 text-sm italic text-slate-500">“{o.notes}”</p>}
                </div>
                <div className="text-right">
                  <p className="font-bold">{inr(o.totalAmount)}</p>
                  <div className="mt-1 flex justify-end gap-1">
                    <StatusBadge status={o.status} />
                    <Badge tone={o.paymentStatus === "PAID" ? "green" : "slate"}>{o.paymentStatus}</Badge>
                  </div>
                </div>
              </div>
              <div className="mt-3 flex gap-2">
                {o.status === "PENDING" && (
                  <>
                    <button className={btnPrimary} onClick={() => setStatus(o.id, "APPROVED")}>
                      Approve
                    </button>
                    <button className={btnSecondary} onClick={() => setStatus(o.id, "REJECTED")}>
                      Reject
                    </button>
                  </>
                )}
                {o.status === "APPROVED" && (
                  <button className={btnPrimary} onClick={() => setStatus(o.id, "COMPLETED")}>
                    Mark completed
                  </button>
                )}
              </div>
            </div>
          ))}
          {orders.length === 0 && <p className="text-slate-500">No orders yet.</p>}
        </div>
      )}

      {tab === "offerings" && (
        <div className="mt-4 grid gap-6 md:grid-cols-[1fr_320px]">
          <div className="space-y-3">
            {(vendor.offerings || []).map((o) => (
              <div key={o.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3">
                <div className="h-16 w-20 shrink-0 overflow-hidden rounded-lg">
                  <OfferingArt offering={{ ...o, category: vendor.category }} size="sm" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {o.name} <Badge tone={o.type === "SERVICE" ? "blue" : "brand"}>{o.type}</Badge>{" "}
                    {!o.isAvailable && <Badge tone="red">Hidden</Badge>}
                  </p>
                  <p className="text-sm text-slate-500">{inr(o.price)}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    className={btnSecondary}
                    onClick={() => {
                      setEditingId(o.id);
                      setForm({
                        name: o.name,
                        description: o.description || "",
                        type: o.type,
                        price: String(o.price),
                        imageUrl: o.imageUrl || "",
                      });
                    }}
                  >
                    Edit
                  </button>
                  <button className={btnSecondary} onClick={() => toggleAvail(o)}>
                    {o.isAvailable ? "Hide" : "Show"}
                  </button>
                </div>
              </div>
            ))}
            {(vendor.offerings || []).length === 0 && <p className="text-slate-500">Add your first offering →</p>}
          </div>

          <form onSubmit={saveOffering} className="h-fit space-y-3 rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="font-semibold">{editingId ? "Edit offering" : "New offering"}</h3>
            <input
              className={inputCls}
              placeholder="Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
            <select className={inputCls} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="PRODUCT">Product</option>
              <option value="SERVICE">Service</option>
            </select>
            <input
              className={inputCls}
              type="number"
              min={0}
              step="0.01"
              placeholder="Price (₹)"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              required
            />
            <textarea
              className={inputCls}
              placeholder="Description"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
            <input
              className={inputCls}
              placeholder="Image URL (optional)"
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
            />
            <div className="flex gap-2">
              <button className={btnPrimary}>{editingId ? "Save" : "Add"}</button>
              {editingId && (
                <button
                  type="button"
                  className={btnSecondary}
                  onClick={() => {
                    setEditingId(null);
                    setForm(emptyOffering);
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {tab === "profile" && profile && (
        <form onSubmit={saveProfile} className="mt-4 max-w-lg space-y-3 rounded-xl border border-slate-200 bg-white p-5">
          {(["businessName", "address", "city", "phone"] as const).map((k) => (
            <div key={k}>
              <label className="mb-1 block text-sm font-medium capitalize">{k.replace(/([A-Z])/g, " $1")}</label>
              <input className={inputCls} value={profile[k]} onChange={(e) => setProfile({ ...profile, [k]: e.target.value })} />
            </div>
          ))}
          <div>
            <label className="mb-1 block text-sm font-medium">Description</label>
            <textarea
              className={inputCls}
              rows={3}
              value={profile.description}
              onChange={(e) => setProfile({ ...profile, description: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Shop location</label>
            <MapView
              markers={[]}
              height={260}
              picked={profile.latitude && profile.longitude ? [Number(profile.latitude), Number(profile.longitude)] : null}
              onPick={(lat, lng) => setProfile((p: any) => ({ ...p, latitude: lat.toFixed(6), longitude: lng.toFixed(6) }))}
            />
            <p className="mt-1 text-xs text-slate-500">Click to move the pin, or drag it.</p>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <input className={inputCls} placeholder="Latitude" value={profile.latitude} onChange={(e) => setProfile({ ...profile, latitude: e.target.value })} />
              <input className={inputCls} placeholder="Longitude" value={profile.longitude} onChange={(e) => setProfile({ ...profile, longitude: e.target.value })} />
            </div>
          </div>
          <button className={btnPrimary}>Save profile</button>
        </form>
      )}
    </div>
  );
}
