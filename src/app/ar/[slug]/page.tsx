import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import BookingForm from "@/components/BookingForm";
import CtaBand from "@/components/CtaBand";
import Faq from "@/components/Faq";
import { ArrowIcon, CheckIcon, PhoneIcon, WhatsAppIcon } from "@/components/Icons";
import { arPages, getArPage } from "@/lib/content-ar";
import { dict, localeHref } from "@/lib/i18n";
import { site, waLink } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return arPages().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = getArPage(slug);
  if (!page) return {};
  const en = localeHref("en", slug);
  return {
    title: { absolute: page.seo.title },
    description: page.seo.description,
    // The English Khobar to Bahrain page is the homepage, which pairs with /ar/, so this one has no English twin.
    alternates: {
      canonical: `/ar/${slug}/`,
      languages: slug === "khobar-to-bahrain-taxi" ? undefined : { en, ar: `/ar/${slug}/`, "x-default": en },
    },
    openGraph: {
      title: page.seo.title,
      description: page.seo.description,
      url: `/ar/${slug}/`,
      locale: "ar_SA",
      type: "website",
      images: [page.heroImage],
    },
  };
}

export default async function ArabicRoutePage({ params }: Props) {
  const { slug } = await params;
  const page = getArPage(slug);
  if (!page) notFound();
  const t = dict.ar;
  const related = arPages().filter((p) => p.slug !== slug).slice(0, 6);
  const crumbs = [
    { name: t.home, href: "/ar/" },
    { name: t.services, href: "/ar/services/" },
    { name: page.name, href: `/ar/${slug}/` },
  ];
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: site.url + c.href })),
  };
  const serviceLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: page.name,
    serviceType: "تاكسي خاص",
    url: `${site.url}/ar/${slug}/`,
    description: page.seo.description,
    inLanguage: "ar",
    areaServed: [page.from, page.to],
    provider: { "@type": "TaxiService", name: site.name, url: site.url, telephone: site.phone },
  };

  return (
    <>
      <section className="relative overflow-hidden bg-navy">
        <Image src={page.heroImage} alt="" fill priority sizes="100vw" className="object-cover opacity-25" />
        <div className="absolute inset-0 bg-gradient-to-l from-navy via-navy/90 to-navy/40" />
        <div className="relative mx-auto max-w-7xl px-4 py-16 md:py-24">
          <nav aria-label="مسار التنقل" className="mb-6 text-sm text-white/60">
            {crumbs.map((c, i) => (
              <span key={c.href}>
                {i > 0 && <span className="mx-2">/</span>}
                {i < crumbs.length - 1 ? <Link href={c.href} className="hover:text-gold">{c.name}</Link> : <span className="text-white/90">{c.name}</span>}
              </span>
            ))}
          </nav>
          <p className="eyebrow !text-gold">{page.heroTitle}</p>
          <h1 className="mt-3 max-w-4xl text-3xl font-bold leading-snug !text-white md:text-5xl md:leading-snug">{page.title}</h1>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={waLink(`السلام عليكم، أرغب في حجز ${page.name}`)} target="_blank" rel="noopener" className="btn-gold">
              <WhatsAppIcon className="h-5 w-5" /> {t.bookNow}
            </a>
            <a href={`tel:${site.phone}`} className="btn-outline">
              <PhoneIcon className="h-5 w-5" /> {t.callUs}
            </a>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/80">
            {t.heroPoints.map((p) => (
              <li key={p} className="flex items-center gap-2"><CheckIcon className="h-4 w-4 text-gold" /> {p}</li>
            ))}
          </ul>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-14 lg:grid-cols-[minmax(0,1fr)_380px]">
        <article>
          <div className="prose-content" dangerouslySetInnerHTML={{ __html: page.html }} />
          {page.faqs.length > 0 && (
            <div className="mt-14">
              <Faq items={page.faqs} title={t.faqTitle} />
            </div>
          )}
        </article>

        <aside className="space-y-8 lg:sticky lg:top-28 lg:self-start">
          <BookingForm locale="ar" defaultPickup={page.from} defaultDropoff={page.to} title={`احجز ${page.name}`} />
          {related.length > 0 && (
            <div className="rounded-3xl bg-cream p-6">
              <h2 className="mb-4 text-lg font-semibold">{t.relatedRoutes}</h2>
              <ul className="space-y-2">
                {related.map((s) => (
                  <li key={s.slug}>
                    <Link href={`/ar/${s.slug}/`} className="flex items-center justify-between rounded-xl bg-white px-4 py-3 text-sm font-medium text-navy hover:text-gold-dark">
                      {s.name} <ArrowIcon className="h-4 w-4 rotate-180 text-gold" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>

      <CtaBand locale="ar" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceLd) }} />
    </>
  );
}
