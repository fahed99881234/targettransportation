import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import BookingForm from "@/components/BookingForm";
import CtaBand from "@/components/CtaBand";
import Faq from "@/components/Faq";
import { ArrowIcon, CheckIcon, PhoneIcon, WhatsAppIcon } from "@/components/Icons";
import { allPages, getPage, getServices, reservedSlugs } from "@/lib/content";
import { arSlugs } from "@/lib/content-ar";
import { canOptimize, serviceHref, site, waLink } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

// Pages added later in the admin panel are rendered on first visit, then cached.
export const dynamicParams = true;

export async function generateStaticParams() {
  return (await allPages())
    .filter((p) => !reservedSlugs.has(p.slug))
    .map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPage(slug);
  if (!page) return {};
  const images = page.seo.ogImage ? [page.seo.ogImage] : undefined;
  return {
    title: { absolute: page.seo.title },
    description: page.seo.description,
    alternates: {
      canonical: `/${slug}/`,
      languages: arSlugs().includes(slug) ? { en: `/${slug}/`, ar: `/ar/${slug}/`, "x-default": `/${slug}/` } : undefined,
    },
    openGraph: {
      title: page.seo.title,
      description: page.seo.description,
      url: `/${slug}/`,
      type: page.type === "post" ? "article" : "website",
      images,
    },
  };
}

/** "Dammam to Riyadh Taxi" -> ["Dammam", "Riyadh"] for prefilling the booking form. */
function routeOf(name?: string): [string, string] {
  const m = name?.match(/^(?:Taxi\s+(?:from\s+)?)?(.+?)\s+to\s+(.+?)(?:\s+(?:Private\s+)?Taxi)?$/i);
  return m ? [m[1], m[2]] : ["", ""];
}

export default async function ContentPage({ params }: Props) {
  const { slug } = await params;
  const page = await getPage(slug);
  if (!page || reservedSlugs.has(slug)) notFound();

  const services = await getServices();
  const service = services.find((s) => s.slug === slug);
  const [from, to] = routeOf(service?.name);
  const related = services.filter((s) => s.slug !== slug && (!service || s.region === service.region)).slice(0, 6);
  const isPost = page.type === "post";
  const crumbs = [
    { name: "Home", href: "/" },
    isPost ? { name: "Blog", href: "/blog/" } : service ? { name: "Services", href: "/services/" } : null,
    { name: page.navTitle || page.title, href: `/${slug}/` },
  ].filter(Boolean) as { name: string; href: string }[];

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: site.url + c.href })),
  };

  const serviceLd = service && {
    "@context": "https://schema.org",
    "@type": "Service",
    name: service.name,
    serviceType: "Private taxi",
    url: site.url + "/" + slug + "/",
    description: page.seo.description,
    areaServed: from && to ? [from, to] : undefined,
    provider: { "@type": "TaxiService", name: site.name, url: site.url, telephone: site.phone },
  };

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-navy">
        {page.heroImage && (
          <Image src={page.heroImage} unoptimized={!canOptimize(page.heroImage)} alt="" fill priority sizes="100vw" className="object-cover opacity-25" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-navy via-navy/90 to-navy/40" />
        <div className="relative mx-auto max-w-7xl px-4 py-16 md:py-24">
          <nav aria-label="Breadcrumb" className="mb-6 text-sm text-white/60">
            {crumbs.map((c, i) => (
              <span key={c.href}>
                {i > 0 && <span className="mx-2">/</span>}
                {i < crumbs.length - 1 ? <Link href={c.href} className="hover:text-gold">{c.name}</Link> : <span className="text-white/90">{c.name}</span>}
              </span>
            ))}
          </nav>
          {page.heroTitle && page.heroTitle !== page.title && <p className="eyebrow !text-gold">{page.heroTitle}</p>}
          <h1 className="mt-3 max-w-4xl text-3xl font-bold leading-tight !text-white md:text-5xl">{page.title}</h1>
          {isPost ? (
            <p className="mt-5 text-white/60">
              Published {new Date(page.date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
            </p>
          ) : (
            <div className="mt-8 flex flex-wrap gap-3">
              <a href={waLink(service ? `Hello, I want to book a ${service.name}` : undefined)} target="_blank" rel="noopener" className="btn-gold">
                <WhatsAppIcon className="h-5 w-5" /> Book Now
              </a>
              <a href={`tel:${site.phone}`} className="btn-outline">
                <PhoneIcon className="h-5 w-5" /> Call Us
              </a>
            </div>
          )}
          {service && (
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/80">
              {["Fixed fares", "Professional drivers", "Premium GMC vehicles", "Available 24/7"].map((t) => (
                <li key={t} className="flex items-center gap-2"><CheckIcon className="h-4 w-4 text-gold" /> {t}</li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Body */}
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-14 lg:grid-cols-[minmax(0,1fr)_380px]">
        <article>
          <div className="prose-content" dangerouslySetInnerHTML={{ __html: page.html }} />
          {page.faqs.length > 0 && (
            <div className="mt-14">
              <Faq items={page.faqs} />
            </div>
          )}
        </article>

        <aside className="space-y-8 lg:sticky lg:top-28 lg:self-start">
          <BookingForm defaultPickup={from} defaultDropoff={to} title={service ? `Book ${service.name}` : "Book Your Ride"} />
          {related.length > 0 && (
            <div className="rounded-3xl bg-cream p-6">
              <h2 className="mb-4 text-lg font-semibold">{service ? "Related routes" : "Our popular routes"}</h2>
              <ul className="space-y-2">
                {related.map((s) => (
                  <li key={s.slug}>
                    <Link href={serviceHref(s.slug)} className="flex items-center justify-between rounded-xl bg-white px-4 py-3 text-sm font-medium text-navy hover:text-gold-dark">
                      {s.name} <ArrowIcon className="h-4 w-4 text-gold" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>

      <CtaBand title={service ? `Book your ${service.name} today` : undefined} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
      {serviceLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceLd) }} />}
    </>
  );
}
