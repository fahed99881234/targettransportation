import type { Metadata } from "next";
import BookingForm from "@/components/BookingForm";
import { MailIcon, PhoneIcon, PinIcon, WhatsAppIcon } from "@/components/Icons";
import { dict } from "@/lib/i18n";
import { site, waLink } from "@/lib/site";

const title = "اتصل بنا | تارجت للنقل – احجز تاكسي على مدار الساعة";
const description = "تواصل مع تارجت للنقل عبر الهاتف أو واتساب على الرقم ‎+966 50 287 8792 أو البريد الإلكتروني لحجز تاكسي أو للاستفسار. نرد على مدار الساعة.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/ar/contact/", languages: { en: "/contact/", ar: "/ar/contact/", "x-default": "/contact/" } },
  openGraph: { title, description, url: "/ar/contact/", locale: "ar_SA", type: "website" },
};

export default function ArabicContact() {
  const t = dict.ar;
  const items = [
    { icon: WhatsAppIcon, label: "واتساب", value: site.phoneDisplay, href: waLink("السلام عليكم، أرغب في حجز تاكسي"), ltr: true },
    { icon: PhoneIcon, label: "الهاتف", value: site.phoneDisplay, href: `tel:${site.phone}`, ltr: true },
    { icon: MailIcon, label: "البريد الإلكتروني", value: site.email, href: `mailto:${site.email}`, ltr: true },
    { icon: PinIcon, label: "العنوان", value: t.address },
  ];
  return (
    <>
      <section className="bg-navy">
        <div className="mx-auto max-w-7xl px-4 py-16 md:py-20">
          <p className="eyebrow !text-gold">{t.contact}</p>
          <h1 className="mt-3 text-4xl font-bold !text-white md:text-5xl">نحن هنا لخدمتك على مدار الساعة</h1>
          <p className="mt-5 max-w-2xl text-lg text-white/70">
            للحجز أو الاستفسار عن الأسعار والرحلات، تواصل معنا بالطريقة التي تناسبك، أو أرسل طلب الحجز مباشرة.
          </p>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 lg:grid-cols-[1fr_440px]">
        <div className="grid gap-4 sm:grid-cols-2 sm:self-start">
          {items.map((i) => {
            const body = (
              <>
                <span className="inline-flex rounded-2xl bg-cream p-3 text-gold-dark"><i.icon className="h-6 w-6" /></span>
                <p className="mt-4 text-sm text-ink/60">{i.label}</p>
                <p className="mt-1 break-words font-semibold text-navy" dir={i.ltr ? "ltr" : undefined} style={i.ltr ? { textAlign: "right" } : undefined}>
                  {i.value}
                </p>
              </>
            );
            return i.href ? (
              <a key={i.label} href={i.href} target={i.href.startsWith("http") ? "_blank" : undefined} rel="noopener" className="rounded-3xl border border-sand bg-white p-6 transition hover:shadow-lg">
                {body}
              </a>
            ) : (
              <div key={i.label} className="rounded-3xl border border-sand bg-white p-6">{body}</div>
            );
          })}
        </div>
        <BookingForm locale="ar" />
      </div>
    </>
  );
}
