import type { Metadata } from "next";
import BookingForm from "@/components/BookingForm";
import { ClockIcon, MailIcon, PhoneIcon, PinIcon, WhatsAppIcon } from "@/components/Icons";
import { site, waLink } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: "Contact Target Transportation | Book a Taxi 24/7" },
  description:
    "Call or WhatsApp +966 50 287 8792 or email info@targettransportation.co to book a taxi or ask a question. We answer 24/7.",
  alternates: { canonical: "/contact/", languages: { en: "/contact/", ar: "/ar/contact/", "x-default": "/contact/" } },
};

const cards = [
  { icon: WhatsAppIcon, title: "WhatsApp", value: site.phoneDisplay, href: waLink() },
  { icon: PhoneIcon, title: "Make a Call", value: site.phoneDisplay, href: `tel:${site.phone}` },
  { icon: MailIcon, title: "Send Email", value: site.email, href: `mailto:${site.email}` },
  { icon: PinIcon, title: "Visit our Office", value: site.address },
];

export default function ContactPage() {
  return (
    <>
      <section className="bg-navy">
        <div className="mx-auto max-w-7xl px-4 py-16 md:py-24">
          <p className="eyebrow !text-gold">Contact us</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-bold !text-white md:text-5xl">Get in touch with Target Transportation</h1>
          <p className="mt-5 max-w-2xl text-lg text-white/70">
            Have questions about our services or need a custom transport solution? Reach out anytime — we are available
            24/7 and will get back to you as soon as possible.
          </p>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 lg:grid-cols-[1fr_440px]">
        <div>
          <div className="grid gap-5 sm:grid-cols-2">
            {cards.map(({ icon: Icon, title, value, href }) => {
              const inner = (
                <>
                  <span className="inline-flex rounded-2xl bg-cream p-3 text-gold-dark"><Icon className="h-6 w-6" /></span>
                  <h2 className="mt-4 text-lg font-semibold">{title}</h2>
                  <p className="mt-1 break-words text-[15px]">{value}</p>
                </>
              );
              return href ? (
                <a key={title} href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noopener" className="rounded-3xl border border-sand p-6 transition hover:border-gold hover:shadow-lg">
                  {inner}
                </a>
              ) : (
                <div key={title} className="rounded-3xl border border-sand p-6">{inner}</div>
              );
            })}
          </div>
          <p className="mt-6 flex items-center gap-2 text-sm"><ClockIcon className="h-4 w-4 text-gold-dark" /> We are available 24/7 to serve you better.</p>

          <h2 className="mt-12 mb-4 text-2xl font-bold">Find us on Google</h2>
          <div className="overflow-hidden rounded-3xl border border-sand">
            <iframe
              title="Target Transportation location"
              src={`https://www.google.com/maps?q=${encodeURIComponent(site.address)}&output=embed`}
              className="h-[380px] w-full"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <BookingForm title="Submit a Request" />
        </aside>
      </div>
    </>
  );
}
