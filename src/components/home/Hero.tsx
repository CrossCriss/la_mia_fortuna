import Link from "next/link";
import Image from "next/image";
import { PlaceholderImage } from "@/components/ui/PlaceholderImage";
import { isOptimizableImage } from "@/lib/image";
import { SITE } from "@/lib/site-config";

const STATS = [
  { value: "15 років", label: "досвіду в продажах" },
  { value: "40 000", label: "підписників в Instagram" },
  { value: "36 до 41", label: "розмірний ряд" },
];

export function Hero({
  image,
  imageAlt = "Головне фото колекції",
  seasonalLabel,
  collectionHref,
}: {
  image?: string | null;
  imageAlt?: string;
  // Підпис і посилання на сезонну колекцію — керується в адмінці
  // (/admin/homepage), collectionHref відсутній, якщо категорію ще не
  // обрали: тоді картка-посилання на фото просто не показується.
  seasonalLabel?: string;
  collectionHref?: string | null;
}) {
  return (
    <section>
      <div className="mx-auto max-w-6xl gap-12 px-4 py-6 md:flex md:items-center md:gap-12 md:px-10 md:py-12">
        <div className="flex-1">
          <span className="text-[13px] font-bold uppercase tracking-[0.18em] text-accent">
            {seasonalLabel ? `Нова колекція · ${seasonalLabel}` : "Нова колекція"}
          </span>
          <h1 className="mt-5 font-display text-[44px] font-semibold leading-[1.02] text-ink md:text-[64px] lg:text-[76px]">
            Взуття високої якості, підібране з любов&apos;ю
          </h1>
          <p className="mt-5 max-w-[520px] text-lg text-ink-soft">
            15 років досвіду і широкий асортимент на кожен сезон. Особисто приміряємо моделі та
            допомагаємо підібрати розмір.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/catalog"
              className="inline-flex min-h-[52px] items-center bg-accent px-8 text-[15px] font-semibold tracking-wide text-white hover:bg-accent-dark"
            >
              Дивитись колекцію
            </Link>
            <a
              href={SITE.telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[52px] items-center border border-ink px-8 text-[15px] font-semibold tracking-wide text-ink hover:bg-ink hover:text-background"
            >
              Написати в Telegram
            </a>
          </div>
          <div className="mt-6 flex flex-wrap gap-x-10 gap-y-3 border-t border-border pt-4">
            {STATS.map((stat) => (
              <div key={stat.label}>
                <div className="font-display text-[32px] font-semibold leading-none text-ink">
                  {stat.value}
                </div>
                <div className="text-[13px] text-ink-soft">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative mt-8 flex-1 md:mt-0">
          <div className="relative h-[420px] overflow-hidden bg-surface-dark md:h-[600px]">
            {image ? (
              <Image
                src={image}
                alt={imageAlt}
                fill
                priority
                sizes="(max-width: 768px) 100vw, 50vw"
                unoptimized={!isOptimizableImage(image)}
                className="object-cover"
              />
            ) : (
              <PlaceholderImage className="text-background/70" />
            )}
          </div>
          {collectionHref && (
            <Link
              href={collectionHref}
              className="absolute bottom-6 left-6 flex max-w-[260px] flex-col gap-1 bg-background px-5 py-4 transition hover:bg-surface"
            >
              <span className="text-[12px] font-bold uppercase tracking-[0.14em] text-accent">
                {seasonalLabel}
              </span>
              <span className="font-display text-xl font-semibold text-ink">
                Переглянути колекцію
              </span>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
