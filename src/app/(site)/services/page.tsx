import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import CtaBand from "@/components/CtaBand";
import { ArrowIcon } from "@/components/Icons";
import { allPages, getServices } from "@/lib/content";
import { canOptimize, regions, serviceHref } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: "Taxi Services in Saudi Arabia & the GCC | Target Transportation" },
  description:
    "All our taxi routes: Bahrain, Qatar, Kuwait and UAE cross-border trips, airport transfers and city rides in Dammam, Khobar, Riyadh, Jeddah and Madinah.",
  alternates: { canonical: "/services/", languages: { en: "/services/", ar: "/ar/services/", "x-default": "/services/" } },
};

const HOME_IMG = "/wp-content/uploads/2025/10/why-choose-us-khobar-to-bahrain-taxi-service-1024x683.webp";

export default async function ServicesPage() {
  const [services, pages] = await Promise.all([getServices(), allPages()]);
  const cards = services.map((s) => {
    const p = pages.find((x) => x.slug === s.slug);
    return { ...s, image: p?.heroImage ?? HOME_IMG, description: p?.seo.description ?? "Fixed SAR 300 fare, 45–60 minutes via the King Fahd Causeway. Available 24/7." };
  });

  return (
    <>
      <section className="bg-navy">
        <div className="mx-auto max-w-7xl px-4 py-16 md:py-24">
          <p className="eyebrow !text-gold">Our services</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-bold !text-white md:text-5xl">Taxi routes across Saudi Arabia &amp; the GCC</h1>
          <p className="mt-5 max-w-2xl text-lg text-white/70">
            From local city rides to long-distance journeys, Target Transportation provides convenient transportation
            across Saudi Arabia to help you reach your destination.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-16">
        {regions.map((r) => (
          <section key={r} className="mb-16">
            <h2 className="mb-6 text-2xl font-bold md:text-3xl">{r}</h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {cards
                .filter((c) => c.region === r)
                .map((c) => (
                  <Link key={c.slug} href={serviceHref(c.slug)} className="group overflow-hidden rounded-3xl border border-sand bg-white transition hover:-translate-y-1 hover:shadow-xl">
                    <div className="relative aspect-[16/9] bg-cream">
                      <Image src={c.image} unoptimized={!canOptimize(c.image)} alt={c.name} fill sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" className="object-cover" />
                    </div>
                    <div className="p-6">
                      <h3 className="text-lg font-semibold">{c.name}</h3>
                      <p className="mt-2 line-clamp-3 text-sm leading-6">{c.description}</p>
                      <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-gold-dark">
                        View details <ArrowIcon className="h-4 w-4 transition group-hover:translate-x-1" />
                      </span>
                    </div>
                  </Link>
                ))}
            </div>
          </section>
        ))}
      </div>

      <CtaBand title="Don't see your route?" text="We drive to 80+ cities across Saudi Arabia and the GCC. Send us your route and we'll quote a fixed fare." />
    </>
  );
}
