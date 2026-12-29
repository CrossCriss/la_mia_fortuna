import type { Metadata } from "next";
import { SITE } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Контакти",
  alternates: { canonical: "/contacts" },
};

export default function ContactsPage() {
  const sellerFields = [
    { label: "Найменування", value: SITE.seller.legalName },
    { label: "Податковий номер", value: SITE.seller.taxId },
    { label: "Адреса", value: SITE.seller.address },
    { label: "Email", value: SITE.seller.email },
  ].filter((field) => field.value);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="font-display text-[36px] font-semibold text-ink">Контакти</h1>
      <dl className="space-y-3 text-sm text-ink-soft">
        <div>
          <dt className="font-medium text-ink">Viber, телефон</dt>
          <dd>
            <a href={SITE.phoneHref} className="underline">
              {SITE.phoneDisplay}
            </a>
          </dd>
          <dd>
            <a href={SITE.phoneAltHref} className="underline">
              {SITE.phoneAltDisplay}
            </a>
          </dd>
        </div>
        <div>
          <dt className="font-medium text-ink">Telegram</dt>
          <dd>
            <a href={SITE.telegramUrl} target="_blank" rel="noopener noreferrer" className="underline">
              {SITE.telegramHandle}
            </a>
          </dd>
        </div>
        <div>
          <dt className="font-medium text-ink">Instagram</dt>
          <dd>{SITE.instagramHandle}</dd>
        </div>
        <div>
          <dt className="font-medium text-ink">Місто</dt>
          <dd>Харків</dd>
        </div>
      </dl>

      {sellerFields.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 font-semibold text-ink">Продавець</h2>
          <dl className="space-y-3 text-sm text-ink-soft">
            {sellerFields.map((field) => (
              <div key={field.label}>
                <dt className="font-medium text-ink">{field.label}</dt>
                <dd>{field.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </div>
  );
}
