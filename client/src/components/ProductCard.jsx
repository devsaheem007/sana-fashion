import { Link, useNavigate } from "react-router-dom";
import { useWishlist } from "../context/Providers.jsx";
import { finalPrice, discountPct, img, money } from "../lib/api.js";
import { Icon } from "./ui.jsx";

const TEMP_PRODUCT_IMAGES = {
  dress:
    "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=900&q=85",
  top: "https://images.unsplash.com/photo-1551163943-3f6a855d1153?auto=format&fit=crop&w=900&q=85",
  shirt:
    "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=900&q=85",
  trouser:
    "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=900&q=85",
  shoe: "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?auto=format&fit=crop&w=900&q=85",
  bag: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=85",
  accessory:
    "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=900&q=85",
  default:
    "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=85",
};

export function productImage(product) {
  const original = product.images?.[0]?.url;
  if (original && !original.startsWith("/products/")) return img(original);
  const name =
    `${product.name || ""} ${product.category?.name || ""}`.toLowerCase();
  if (/dress|gown/.test(name)) return TEMP_PRODUCT_IMAGES.dress;
  if (/shirt|blouse/.test(name)) return TEMP_PRODUCT_IMAGES.shirt;
  if (/top|knit|cami/.test(name)) return TEMP_PRODUCT_IMAGES.top;
  if (/trouser|pant|jean/.test(name)) return TEMP_PRODUCT_IMAGES.trouser;
  if (/shoe|sneaker|flat|derby/.test(name)) return TEMP_PRODUCT_IMAGES.shoe;
  if (/bag|tote|crossbody/.test(name)) return TEMP_PRODUCT_IMAGES.bag;
  if (/glass|belt|scarf|accessor/.test(name))
    return TEMP_PRODUCT_IMAGES.accessory;
  return TEMP_PRODUCT_IMAGES.default;
}

export default function ProductCard({ product: p }) {
  const nav = useNavigate();
  const wish = useWishlist();
  const total = (p.variants || []).reduce((s, v) => s + v.stock, 0);
  const pct = discountPct(p);
  const colors = [
    ...new Map((p.variants || []).map((v) => [v.color, v.colorHex])).entries(),
  ];
  const cover = productImage(p);

  return (
    <article className="group relative min-w-0">
      <Link to={`/product/${p.slug}`} className="block min-w-0">
        <div className="relative aspect-[4/5] overflow-hidden bg-beige">
          <img
            src={cover}
            alt={p.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
          />
          <div className="absolute left-3 top-3 flex flex-col gap-1.5">
            {pct > 0 && (
              <span className="bg-ink px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.15em] text-ivory">
                −{pct}%
              </span>
            )}
            {total === 0 && (
              <span className="border border-ink bg-ivory px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.15em]">
                Sold out
              </span>
            )}
          </div>
        </div>
        <div className="min-w-0 pt-4">
          <h3 className="break-words text-[15px] font-medium leading-snug text-ink">
            {p.name}
          </h3>
          <p className="mt-1.5 flex items-baseline gap-2 text-[14px]">
            <span className="font-semibold text-ink">
              {money(finalPrice(p))}
            </span>
            {pct > 0 && (
              <span className="text-taupe line-through">{money(p.price)}</span>
            )}
          </p>
          {colors.length > 1 && (
            <div
              className="mt-2.5 flex items-center gap-1.5"
              aria-label="Available colors"
            >
              {colors.slice(0, 5).map(([name, hex]) => (
                <span
                  key={name}
                  title={name}
                  className="h-3.5 w-3.5 rounded-full border border-beige"
                  style={{ background: hex }}
                />
              ))}
              {colors.length > 5 && (
                <span className="text-xs text-taupe">+{colors.length - 5}</span>
              )}
            </div>
          )}
        </div>
      </Link>
      <button
        onClick={() => wish.toggle(p._id, nav)}
        aria-label={
          wish.has(p._id) ? "Remove from wishlist" : "Add to wishlist"
        }
        className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-ivory text-ink transition-colors hover:bg-ink hover:text-ivory"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill={wish.has(p._id) ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        >
          <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
        </svg>
      </button>
    </article>
  );
}
