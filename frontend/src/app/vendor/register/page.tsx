"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Category } from "@/lib/types";
import { Alert, btnPrimary, inputCls } from "@/components/ui";
import MapView from "@/components/MapView";

export default function VendorRegisterPage() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState({
    businessName: "",
    categoryId: "",
    description: "",
    address: "",
    city: "",
    phone: "",
    latitude: "",
    longitude: "",
  });
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.push("/login");
    if (user?.role === "VENDOR") router.push("/vendor");
  }, [user, loading, router]);

  useEffect(() => {
    api<{ categories: Category[] }>("/categories").then((d) => setCategories(d.categories)).catch(() => {});
  }, []);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const locate = () => {
    navigator.geolocation?.getCurrentPosition((p) =>
      setForm((f) => ({ ...f, latitude: String(p.coords.latitude), longitude: String(p.coords.longitude) }))
    );
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api("/vendors/register", {
        method: "POST",
        body: {
          ...form,
          categoryId: Number(form.categoryId),
          latitude: form.latitude ? Number(form.latitude) : undefined,
          longitude: form.longitude ? Number(form.longitude) : undefined,
        },
      });
      setDone(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <h1 className="text-2xl font-bold">Business registered!</h1>
        <p className="mt-2 text-slate-600">
          Your vendor profile is awaiting admin verification. Please log in again to access your vendor dashboard.
        </p>
        <button
          className={`${btnPrimary} mt-6`}
          onClick={async () => {
            await logout();
            router.push("/login");
          }}
        >
          Log in again
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8">
      <h1 className="text-2xl font-bold">Register your business</h1>
      <p className="mt-1 text-sm text-slate-500">Your listing goes live once an admin verifies it.</p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        {error && <Alert>{error}</Alert>}
        <div>
          <label className="mb-1 block text-sm font-medium">Business name</label>
          <input className={inputCls} value={form.businessName} onChange={set("businessName")} required />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Category</label>
          <select className={inputCls} value={form.categoryId} onChange={set("categoryId")} required>
            <option value="">Select...</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Description</label>
          <textarea className={inputCls} rows={3} value={form.description} onChange={set("description")} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Address</label>
          <input className={inputCls} value={form.address} onChange={set("address")} required />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-sm font-medium">City</label>
            <input className={inputCls} value={form.city} onChange={set("city")} required />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Business phone</label>
            <input className={inputCls} value={form.phone} onChange={set("phone")} />
          </div>
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="text-sm font-medium">Location (for map)</label>
            <button type="button" onClick={locate} className="text-xs text-brand-600 hover:underline">
              Use my current location
            </button>
          </div>
          <MapView
            markers={[]}
            height={260}
            picked={form.latitude && form.longitude ? [Number(form.latitude), Number(form.longitude)] : null}
            onPick={(lat, lng) => setForm((f) => ({ ...f, latitude: lat.toFixed(6), longitude: lng.toFixed(6) }))}
          />
          <p className="mt-1 text-xs text-slate-500">Click on the map to drop your shop pin, or drag it to adjust.</p>
          <div className="mt-2 grid grid-cols-2 gap-3">
            <input className={inputCls} placeholder="Latitude" value={form.latitude} onChange={set("latitude")} />
            <input className={inputCls} placeholder="Longitude" value={form.longitude} onChange={set("longitude")} />
          </div>
        </div>
        <button className={`${btnPrimary} w-full`} disabled={busy}>
          {busy ? "Submitting..." : "Register business"}
        </button>
      </form>
    </div>
  );
}
