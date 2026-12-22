"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { DeleteButton } from "@/components/admin/DeleteButton";
import { ProductFeaturedToggle } from "@/components/admin/ProductFeaturedToggle";
import { formatPrice } from "@/lib/format-price";

export type AdminProductRow = {
  id: string;
  name: string;
  slug: string;
  sku: string;
  categoryName: string;
  price: number;
  discountPrice: number | null;
  totalStock: number;
  variantsCount: number;
  isPublished: boolean;
  showOnHomepage: boolean;
};

export function AdminProductsTable({ products }: { products: AdminProductRow[] }) {
  const [query, setQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function copyLink(product: AdminProductRow) {
    const url = `${window.location.origin}/product/${product.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(product.id);
      setTimeout(() => {
        setCopiedId((current) => (current === product.id ? null : current));
      }, 1500);
    } catch {
      // Буфер обміну недоступний: UI не ламаємо, просто нічого не міняємо
    }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter((product) => product.name.toLowerCase().includes(q));
  }, [products, query]);

  return (
    <div>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Пошук за назвою товару…"
        className="mt-6 w-full max-w-sm rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-500 focus:outline-none"
      />

      <div className="mt-4 rounded-lg border border-neutral-200 bg-white md:overflow-x-auto">
        <table className="block w-full text-left text-sm md:table">
          <thead className="hidden border-b border-neutral-200 bg-neutral-50 text-neutral-500 md:table-header-group">
            <tr>
              <th className="px-4 py-2 font-medium">Назва</th>
              <th className="px-4 py-2 font-medium">Категорія</th>
              <th className="px-4 py-2 font-medium">Ціна</th>
              <th className="px-4 py-2 font-medium">Залишок</th>
              <th className="px-4 py-2 font-medium">Статус</th>
              <th className="px-4 py-2 font-medium">На головній</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody className="block md:table-row-group">
            {filtered.map((product) => (
              <tr key={product.id} className="grid grid-cols-2 items-center gap-x-3 gap-y-1 border-b border-neutral-100 p-4 last:border-0 md:table-row md:p-0">
                <td className="col-span-2 min-w-0 break-words font-medium text-neutral-900 md:table-cell md:px-4 md:py-2">
                  {product.name}
                  <div className="text-xs font-normal text-neutral-400">{product.sku}</div>
                </td>
                <td className="col-span-2 min-w-0 break-words text-neutral-500 md:table-cell md:px-4 md:py-2">{product.categoryName}</td>
                <td className="min-w-0 text-neutral-500 md:table-cell md:px-4 md:py-2">
                  {product.discountPrice ? (
                    <>
                      <span className="text-neutral-900">{formatPrice(product.discountPrice)}</span>{" "}
                      <span className="text-xs line-through">{formatPrice(product.price)}</span>
                    </>
                  ) : (
                    formatPrice(product.price)
                  )}
                </td>
                <td className="min-w-0 justify-self-end text-neutral-500 md:table-cell md:px-4 md:py-2">
                  {product.totalStock === 0 ? (
                    <span className="text-red-600">0</span>
                  ) : (
                    product.totalStock
                  )}
                  <span className="text-xs text-neutral-400"> ({product.variantsCount} вар.)</span>
                </td>
                <td className="min-w-0 text-neutral-500 md:table-cell md:px-4 md:py-2">
                  {product.isPublished ? "Опубліковано" : "Приховано"}
                </td>
                <td className="flex items-center justify-end gap-2 text-neutral-500 md:table-cell md:px-4 md:py-2">
                  <span className="md:hidden">На головній</span>
                  <ProductFeaturedToggle
                    productId={product.id}
                    initialValue={product.showOnHomepage}
                  />
                </td>
                <td className="col-span-2 min-w-0 md:table-cell md:px-4 md:py-2">
                  <div className="flex flex-wrap items-center gap-x-4 md:flex-nowrap md:items-stretch md:justify-end [&_button]:min-h-10 md:[&_button]:min-h-0">
                    {product.isPublished && (
                      <button
                        type="button"
                        onClick={() => copyLink(product)}
                        className="text-sm text-neutral-600 hover:underline"
                      >
                        {copiedId === product.id ? "Скопійовано" : "Скопіювати посилання"}
                      </button>
                    )}
                    <Link
                      href={`/admin/products/${product.id}/edit`}
                      className="inline-flex min-h-10 items-center text-sm text-neutral-600 hover:underline md:inline md:min-h-0"
                    >
                      Редагувати
                    </Link>
                    <DeleteButton
                      url={`/api/admin/products/${product.id}`}
                      confirmMessage={`Видалити товар "${product.name}"?`}
                    />
                  </div>
                </td>
              </tr>
            ))}
            {products.length === 0 && (
              <tr className="block md:table-row">
                <td colSpan={7} className="block px-4 py-6 text-center text-neutral-400 md:table-cell">
                  Товарів ще немає.
                </td>
              </tr>
            )}
            {products.length > 0 && filtered.length === 0 && (
              <tr className="block md:table-row">
                <td colSpan={7} className="block px-4 py-6 text-center text-neutral-400 md:table-cell">
                  Товарів не знайдено за запитом «{query.trim()}».
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
