"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Category, User, Vendor } from "@/lib/types";
import { Alert, Badge, Spinner, btnPrimary, btnSecondary, inputCls, inr } from "@/components/ui";

interface Analytics {
  users: number;
  vendors: number;
  verifiedVendors: number;
  pendingVendors: number;
  offerings: number;
  orders: number;
  reviews: number;
  ordersByStatus: Record<string, number>;
  completedRevenue: number;
}

export default function AdminPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState<"overview" | "vendors" | "users" | "categories">("overview");
  const [stats, setStats] = useState<Analytics | null>(null);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [err, setErr] = useState("");
  const [newCat, setNewCat] = useState({ name: "", description: "" });

  const load = useCallback(async () => {
    try {
      const [a, v, u, c] = await Promise.all([
        api<Analytics>("/admin/analytics"),
        api<{ vendors: Vendor[] }>("/admin/vendors"),
        api<{ users: User[] }>("/admin/users"),
        api<{ categories: Category[] }>("/categories"),
      ]);
      setStats(a);
      setVendors(v.vendors);
      setUsers(u.users);
      setCategories(c.categories);
    } catch (e: any) {
      setErr(e.message);
    }
  }, []);

  useEffect(() => {
    if (loading) return;
    if (!user) return router.push("/login");
    if (user.role !== "ADMIN") return router.push("/");
    load();
  }, [user, loading, router, load]);

  const verify = async (id: number, isVerified: boolean) => {
    setErr("");
    try {
      await api(`/admin/vendors/${id}/verify`, { method: "PATCH", body: { isVerified } });
      load();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const removeUser = async (id: number) => {
    if (!confirm("Delete this user? This cannot be undone.")) return;
    try {
      await api(`/admin/users/${id}`, { method: "DELETE" });
      load();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const addCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api("/categories", { method: "POST", body: newCat });
      setNewCat({ name: "", description: "" });
      load();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  if (loading || (!stats && !err)) return <Spinner />;

  return (
    <div>
      <h1 className="text-2xl font-bold">Admin Dashboard</h1>

      <div className="mt-6 flex gap-1 border-b border-slate-200">
        {(["overview", "vendors", "users", "categories"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm capitalize ${tab === t ? "border-b-2 border-brand-600 font-medium text-brand-700" : "text-slate-500"}`}
          >
            {t}
            {t === "vendors" && stats && stats.pendingVendors > 0 && (
              <span className="ml-1 rounded-full bg-amber-100 px-1.5 text-xs text-amber-800">{stats.pendingVendors}</span>
            )}
          </button>
        ))}
      </div>

      {err && (
        <div className="mt-4">
          <Alert>{err}</Alert>
        </div>
      )}

      {tab === "overview" && stats && (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Users", stats.users],
              ["Vendors", `${stats.verifiedVendors} / ${stats.vendors} verified`],
              ["Offerings", stats.offerings],
              ["Orders", stats.orders],
              ["Reviews", stats.reviews],
              ["Completed revenue", inr(stats.completedRevenue)],
            ].map(([l, v]) => (
              <div key={l as string} className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs text-slate-500">{l}</p>
                <p className="mt-1 text-xl font-bold">{v}</p>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="font-semibold">Orders by status</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {["PENDING", "APPROVED", "COMPLETED", "REJECTED", "CANCELLED"].map((s) => (
                <div key={s} className="rounded-lg bg-slate-50 px-3 py-2 text-sm">
                  <span className="text-slate-500">{s}</span>{" "}
                  <span className="font-bold">{stats.ordersByStatus[s] || 0}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "vendors" && (
        <div className="mt-4 space-y-3">
          {vendors.map((v) => (
            <div key={v.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
              <div>
                <p className="font-semibold">
                  {v.businessName} {v.isVerified ? <Badge tone="green">Verified</Badge> : <Badge tone="amber">Pending</Badge>}
                </p>
                <p className="text-sm text-slate-500">
                  {v.category?.name} · {v.city} · {v.user?.name} ({v.user?.email})
                </p>
                {v.description && <p className="mt-1 text-sm text-slate-600">{v.description}</p>}
              </div>
              {v.isVerified ? (
                <button className={btnSecondary} onClick={() => verify(v.id, false)}>
                  Revoke
                </button>
              ) : (
                <button className={btnPrimary} onClick={() => verify(v.id, true)}>
                  Verify
                </button>
              )}
            </div>
          ))}
          {vendors.length === 0 && <p className="text-slate-500">No vendors registered.</p>}
        </div>
      )}

      {tab === "users" && (
        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2">Name</th>
                <th className="px-4 py-2">Email</th>
                <th className="px-4 py-2">Role</th>
                <th className="px-4 py-2">Phone</th>
                <th className="px-4 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-t border-slate-100">
                  <td className="px-4 py-2 font-medium">{u.name}</td>
                  <td className="px-4 py-2">{u.email}</td>
                  <td className="px-4 py-2">
                    <Badge tone={u.role === "ADMIN" ? "brand" : u.role === "VENDOR" ? "blue" : "slate"}>{u.role}</Badge>
                  </td>
                  <td className="px-4 py-2">{u.phone || "—"}</td>
                  <td className="px-4 py-2 text-right">
                    {u.id !== user?.id && (
                      <button className="text-xs text-red-600 hover:underline" onClick={() => removeUser(u.id)}>
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "categories" && (
        <div className="mt-4 grid gap-6 md:grid-cols-[1fr_320px]">
          <div className="space-y-2">
            {categories.map((c) => (
              <div key={c.id} className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="font-semibold">{c.name}</p>
                <p className="text-sm text-slate-500">{c.description}</p>
              </div>
            ))}
          </div>
          <form onSubmit={addCategory} className="h-fit space-y-3 rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="font-semibold">New category</h3>
            <input
              className={inputCls}
              placeholder="Name"
              value={newCat.name}
              onChange={(e) => setNewCat({ ...newCat, name: e.target.value })}
              required
            />
            <input
              className={inputCls}
              placeholder="Description"
              value={newCat.description}
              onChange={(e) => setNewCat({ ...newCat, description: e.target.value })}
            />
            <button className={btnPrimary}>Add category</button>
          </form>
        </div>
      )}
    </div>
  );
}
