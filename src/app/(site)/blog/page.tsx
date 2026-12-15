import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import CtaBand from "@/components/CtaBand";
import { ArrowIcon } from "@/components/Icons";
import { allPosts } from "@/lib/content";
import { canOptimize } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: "Travel Guides & Taxi Tips | Target Transportation Blog" },
  description:
    "Travel guides for Saudi Arabia, Bahrain and the GCC: border crossings, airport transfers, Umrah journeys, distances and tips for road trips by taxi.",
  alternates: { canonical: "/blog/" },
};

const FALLBACK = "/wp-content/uploads/2026/09/tar-1024x683.png";

export default async function BlogPage() {
  const posts = await allPosts();
  return (
    <>
      <section className="bg-navy">
        <div className="mx-auto max-w-7xl px-4 py-16 md:py-24">
          <p className="eyebrow !text-gold">Blog &amp; travel guides</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-bold !text-white md:text-5xl">Travel tips &amp; transportation guides</h1>
          <p className="mt-5 max-w-2xl text-lg text-white/70">
            Explore helpful travel tips, transportation guides and the latest updates from Target Transportation to make
            every journey easier and more comfortable.
          </p>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-16 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((p) => (
          <Link key={p.slug} href={`/${p.slug}/`} className="group overflow-hidden rounded-3xl border border-sand bg-white transition hover:-translate-y-1 hover:shadow-xl">
            <div className="relative aspect-[16/10] bg-cream">
              <Image src={p.heroImage ?? FALLBACK} unoptimized={!canOptimize(p.heroImage ?? FALLBACK)} alt={p.title} fill sizes="(min-width:1024px) 33vw, 100vw" className="object-cover" />
            </div>
            <div className="p-6">
              <time className="text-xs font-semibold uppercase tracking-wide text-gold-dark" dateTime={p.date}>
                {new Date(p.date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
              </time>
              <h2 className="mt-2 text-xl font-semibold">{p.title}</h2>
              <p className="mt-2 line-clamp-3 text-sm leading-6">{p.seo.description}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-gold-dark">
                Read more <ArrowIcon className="h-4 w-4 transition group-hover:translate-x-1" />
              </span>
            </div>
          </Link>
        ))}
      </div>

      <CtaBand />
    </>
  );
}
