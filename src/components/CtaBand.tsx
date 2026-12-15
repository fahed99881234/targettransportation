import { dict, type Locale } from "@/lib/i18n";
import { site, waLink } from "@/lib/site";
import { PhoneIcon, WhatsAppIcon } from "./Icons";

export default function CtaBand({ title, text, locale = "en" }: { title?: string; text?: string; locale?: Locale }) {
  const t = dict[locale];
  return (
    <section className="px-4 py-16">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-6 rounded-3xl bg-gradient-to-br from-navy to-navy-light px-6 py-14 text-center md:px-16">
        <h2 className="max-w-2xl text-3xl font-bold !text-white md:text-4xl">{title ?? t.ctaTitle}</h2>
        <p className="max-w-2xl text-white/70">
          {text ?? t.ctaText}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <a href={waLink()} target="_blank" rel="noopener" className="btn-gold">
            <WhatsAppIcon className="h-5 w-5" /> {t.bookOnWhatsApp}
          </a>
          <a href={`tel:${site.phone}`} className="btn-outline">
            <PhoneIcon className="h-5 w-5" /> {t.call} <span dir="ltr">{site.phoneDisplay}</span>
          </a>
        </div>
      </div>
    </section>
  );
}
