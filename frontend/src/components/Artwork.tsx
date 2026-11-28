import type { Offering, Category } from "@/lib/types";

interface Theme {
  emoji: string;
  from: string;
  to: string;
}

const CATEGORY_THEMES: Record<string, Theme> = {
  plumbing: { emoji: "🔧", from: "#0ea5e9", to: "#1e3a8a" },
  electrician: { emoji: "⚡", from: "#f59e0b", to: "#b45309" },
  groceries: { emoji: "🥬", from: "#22c55e", to: "#14532d" },
  bakery: { emoji: "🎂", from: "#f472b6", to: "#9d174d" },
  "home-cleaning": { emoji: "🧹", from: "#a78bfa", to: "#4c1d95" },
  tailoring: { emoji: "🧵", from: "#fb7185", to: "#881337" },
};

const KEYWORD_EMOJI: [RegExp, string][] = [
  [/tap|faucet/i, "🚰"],
  [/bathroom|shower|toilet/i, "🚿"],
  [/pipe/i, "🪠"],
  [/chocolate|truffle|cake/i, "🍰"],
  [/bread|loaf/i, "🍞"],
  [/pastry|croissant/i, "🥐"],
  [/fan/i, "🌀"],
  [/wiring|wire|inspection/i, "🔌"],
  [/bulb|led|light/i, "💡"],
  [/clean/i, "🧽"],
  [/stitch|tailor|alter/i, "✂️"],
  [/vegetable|fruit/i, "🥕"],
  [/milk|dairy/i, "🥛"],
  [/repair|fix/i, "🛠️"],
  [/install/i, "🔩"],
];

const DEFAULT: Theme = { emoji: "🏪", from: "#3a835c", to: "#193629" };

export function themeFor(category?: Category | null, name?: string, type?: string): Theme {
  const base = (category?.slug && CATEGORY_THEMES[category.slug]) || DEFAULT;
  let emoji = base.emoji;
  if (name) {
    const hit = KEYWORD_EMOJI.find(([re]) => re.test(name));
    if (hit) emoji = hit[1];
  } else if (type === "SERVICE") emoji = "🛠️";
  return { ...base, emoji };
}

export function categoryEmoji(c: Category) {
  if (c.icon && c.icon.length <= 4 && !/^[a-z-]+$/.test(c.icon)) return c.icon;
  return (CATEGORY_THEMES[c.slug] || DEFAULT).emoji;
}

export function OfferingArt({
  offering,
  size = "md",
  className = "",
}: {
  offering: Pick<Offering, "name" | "type" | "imageUrl"> & { category?: Category | null };
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  if (offering.imageUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={offering.imageUrl} alt={offering.name} className={`h-full w-full object-cover ${className}`} />;
  }
  const t = themeFor(offering.category, offering.name, offering.type);
  const glyph = { sm: "text-4xl", md: "text-6xl", lg: "text-8xl" }[size];
  return (
    <div
      className={`relative flex h-full w-full items-center justify-center overflow-hidden ${className}`}
      style={{ background: `linear-gradient(135deg, ${t.from} 0%, ${t.to} 100%)` }}
    >
      <div className="absolute -left-6 -top-6 h-32 w-32 rounded-full bg-white/10" />
      <div className="absolute -bottom-10 -right-8 h-40 w-40 rounded-full bg-white/10" />
      <div className="absolute right-6 top-8 h-10 w-10 rounded-full bg-white/15" />
      <span className={`${glyph} drop-shadow-lg`} style={{ lineHeight: 1 }}>
        {t.emoji}
      </span>
      <span className="absolute bottom-2 right-3 rounded-full bg-black/25 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
        {offering.type}
      </span>
    </div>
  );
}

export function CategoryTile({ category }: { category: Category }) {
  const t = CATEGORY_THEMES[category.slug] || DEFAULT;
  return (
    <div
      className="flex h-14 w-14 items-center justify-center rounded-2xl text-3xl shadow-sm"
      style={{ background: `linear-gradient(135deg, ${t.from}33, ${t.to}33)` }}
    >
      {categoryEmoji(category)}
    </div>
  );
}

export function VendorAvatar({ name, category }: { name: string; category?: Category | null }) {
  const t = (category?.slug && CATEGORY_THEMES[category.slug]) || DEFAULT;
  return (
    <div
      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-2xl text-white shadow"
      style={{ background: `linear-gradient(135deg, ${t.from}, ${t.to})` }}
      title={name}
    >
      {category ? categoryEmoji(category) : name.charAt(0).toUpperCase()}
    </div>
  );
}
