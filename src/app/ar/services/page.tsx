import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import CtaBand from "@/components/CtaBand";
import { ArrowIcon } from "@/components/Icons";
import { arPages } from "@/lib/content-ar";
import { regionNames } from "@/lib/i18n";
import { regions } from "@/lib/site";

const title = "خدمات التاكسي في السعودية ودول الخليج | تارجت للنقل";
const description =
  "جميع رحلاتنا: البحرين وقطر والكويت والإمارات، وتوصيل المطارات، ورحلات بين المدن، ورحلات العمرة بين جدة ومكة والمدينة المنورة.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/ar/services/", languages: { en: "/services/", ar: "/ar/services/", "x-default": "/services/" } },
  openGraph: { title, description, url: "/ar/services/", locale: "ar_SA", type: "website" },
};

export default function ArabicServices() {
  const pages = arPages();
  return (
    <>
      <section className="bg-navy">
        <div className="mx-auto max-w-7xl px-4 py-16 md:py-20">
          <p className="eyebrow !text-gold">خدماتنا</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-bold leading-snug !text-white md:text-5xl md:leading-snug">رحلات التاكسي في السعودية ودول الخليج</h1>
          <p className="mt-5 max-w-2xl text-lg text-white/70">
            من الرحلات داخل المدن إلى الرحلات الطويلة عبر الحدود، توفر تارجت للنقل تنقلاً مريحاً وآمناً لتصل إلى وجهتك.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-16">
        {regions.map((r) => {
          const list = pages.filter((p) => p.region === r);
          if (!list.length) return null;
          return (
            <section key={r} className="mb-16">
              <h2 className="mb-6 text-2xl font-bold md:text-3xl">{regionNames.ar[r]}</h2>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((p) => (
                  <Link key={p.slug} href={`/ar/${p.slug}/`} className="group overflow-hidden rounded-3xl border border-sand bg-white transition hover:-translate-y-1 hover:shadow-xl">
                    <div className="relative aspect-[16/9] bg-cream">
                      <Image src={p.heroImage} alt={p.name} fill sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" className="object-cover" />
                    </div>
                    <div className="p-6">
                      <h3 className="text-lg font-semibold">{p.name}</h3>
                      <p className="mt-2 line-clamp-3 text-sm leading-7">{p.seo.description}</p>
                      <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-gold-dark">
                        التفاصيل <ArrowIcon className="h-4 w-4 rotate-180 transition group-hover:-translate-x-1" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
        <p className="text-center">
          لا تجد رحلتك؟ <Link href="/services/" hrefLang="en" className="font-semibold text-gold-dark underline">اطلع على جميع الرحلات (بالإنجليزية)</Link> أو تواصل معنا عبر واتساب.
        </p>
      </div>

      <CtaBand locale="ar" />
    </>
  );
}
