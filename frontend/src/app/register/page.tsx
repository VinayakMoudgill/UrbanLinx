"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { Alert, btnPrimary, inputCls } from "@/components/ui";

export default function RegisterPage() {
  const { register, user, loading } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "", address: "" });
  const [asVendor, setAsVendor] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submitted = useRef(false);

  useEffect(() => {
    if (!loading && user && !submitted.current) router.replace(user.role === "ADMIN" ? "/admin" : user.role === "VENDOR" ? "/vendor" : "/browse");
  }, [user, loading, router]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      submitted.current = true;
      await register({ ...form, role: "CUSTOMER" });
      router.push(asVendor ? "/vendor/register" : "/browse");
    } catch (err: any) {
      submitted.current = false;
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8">
      <h1 className="text-2xl font-bold">Create your account</h1>
      <p className="mt-1 text-sm text-slate-500">Join UrbanLinx as a customer or list your business.</p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        {error && <Alert>{error}</Alert>}
        <div>
          <label className="mb-1 block text-sm font-medium">Full name</label>
          <input className={inputCls} value={form.name} onChange={set("name")} required />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Email</label>
          <input type="email" className={inputCls} value={form.email} onChange={set("email")} required />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Password</label>
          <input
            type="password"
            className={inputCls}
            value={form.password}
            onChange={set("password")}
            minLength={6}
            required
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-sm font-medium">Phone</label>
            <input className={inputCls} value={form.phone} onChange={set("phone")} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Address</label>
            <input className={inputCls} value={form.address} onChange={set("address")} />
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={asVendor} onChange={(e) => setAsVendor(e.target.checked)} />
          I want to register my business as a vendor
        </label>
        <button className={`${btnPrimary} w-full`} disabled={busy}>
          {busy ? "Creating..." : "Sign up"}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-500">
        Already have an account?{" "}
        <Link href="/login" className="text-brand-600 hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
