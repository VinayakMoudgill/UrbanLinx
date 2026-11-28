import Link from "next/link";
import type { Offering, Vendor, OrderStatus } from "@/lib/types";
import { OfferingArt, VendorAvatar } from "./Artwork";

export const inr = (n: number | string) => `₹${Number(n).toLocaleString("en-IN")}`;

export function Badge({ children, tone = "slate" }: { children: React.ReactNode; tone?: string }) {
  const tones: Record<string, string> = {
    slate: "bg-slate-100 text-slate-700",
    green: "bg-emerald-100 text-emerald-800",
    amber: "bg-amber-100 text-amber-800",
    red: "bg-red-100 text-red-800",
    blue: "bg-sky-100 text-sky-800",
    brand: "bg-brand-100 text-brand-800",
  };
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${tones[tone] || tones.slate}`}>
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  const map: Record<OrderStatus, string> = {
    PENDING: "amber",
    APPROVED: "blue",
    COMPLETED: "green",
    REJECTED: "red",
    CANCELLED: "slate",
  };
  return <Badge tone={map[status]}>{status}</Badge>;
}

export function Stars({ value }: { value: number }) {
  return (
    <span className="text-amber-500" aria-label={`${value} out of 5`}>
      {"★".repeat(Math.round(value))}
      <span className="text-slate-300">{"★".repeat(5 - Math.round(value))}</span>
    </span>
  );
}

export function VendorCard({ vendor }: { vendor: Vendor }) {
  return (
    <Link
      href={`/vendors/${vendor.id}`}
      className="block rounded-xl border border-slate-200 bg-white p-4 transition hover:border-brand-400 hover:shadow-md"
    >
      <div className="flex items-start gap-3">
        <VendorAvatar name={vendor.businessName} category={vendor.category} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="truncate font-semibold text-slate-900">{vendor.businessName}</h3>
            {vendor.isVerified && <Badge tone="green">Verified</Badge>}
          </div>
          <p className="mt-0.5 text-sm text-slate-500">
            {vendor.category?.name} · {vendor.city}
          </p>
        </div>
      </div>
      {vendor.description && <p className="mt-2 line-clamp-2 text-sm text-slate-600">{vendor.description}</p>}
      <div className="mt-3 text-sm">
        {vendor.avgRating ? (
          <>
            <Stars value={Number(vendor.avgRating)} />{" "}
            <span className="text-slate-500">
              {vendor.avgRating} ({vendor.reviewCount})
            </span>
          </>
        ) : (
          <span className="text-slate-400">No reviews yet</span>
        )}
      </div>
    </Link>
  );
}

export function OfferingCard({ offering }: { offering: Offering }) {
  return (
    <Link
      href={`/offerings/${offering.id}`}
      className="block overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-brand-400 hover:shadow-md"
    >
      <div className="aspect-[4/3]">
        <OfferingArt offering={offering} />
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-slate-900">{offering.name}</h3>
          <Badge tone={offering.type === "SERVICE" ? "blue" : "brand"}>{offering.type}</Badge>
        </div>
        {offering.vendor && <p className="mt-1 text-sm text-slate-500">{offering.vendor.businessName}</p>}
        <p className="mt-2 text-lg font-bold text-brand-700">{inr(offering.price)}</p>
      </div>
    </Link>
  );
}

export function Spinner() {
  return (
    <div className="flex justify-center py-12">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-brand-600" />
    </div>
  );
}

export function Alert({ children, tone = "red" }: { children: React.ReactNode; tone?: "red" | "green" | "amber" }) {
  const t = {
    red: "border-red-200 bg-red-50 text-red-700",
    green: "border-emerald-200 bg-emerald-50 text-emerald-700",
    amber: "border-amber-200 bg-amber-50 text-amber-800",
  }[tone];
  return <div className={`rounded-lg border px-4 py-3 text-sm ${t}`}>{children}</div>;
}

export const inputCls =
  "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100";
export const btnPrimary =
  "inline-flex items-center justify-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50";
export const btnSecondary =
  "inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50";
