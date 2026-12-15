import { ChevronIcon } from "./Icons";

export type FaqItem = { q: string; a: string };

/** FAQ accordion (native <details>, no JS) plus FAQPage structured data. */
export default function Faq({ items, title = "Frequently Asked Questions" }: { items: FaqItem[]; title?: string }) {
  if (!items.length) return null;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a.replace(/<[^>]+>/g, "") },
    })),
  };
  return (
    <section>
      <h2 className="mb-6 text-2xl font-bold md:text-3xl">{title}</h2>
      <div className="space-y-3">
        {items.map((f) => (
          <details key={f.q} className="group rounded-2xl border border-sand bg-white open:shadow-md">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 font-semibold text-navy [&::-webkit-details-marker]:hidden">
              {f.q}
              <ChevronIcon className="h-5 w-5 shrink-0 text-gold transition group-open:rotate-180" />
            </summary>
            <div className="prose-content px-5 pb-5 !text-base" dangerouslySetInnerHTML={{ __html: f.a }} />
          </details>
        ))}
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </section>
  );
}
