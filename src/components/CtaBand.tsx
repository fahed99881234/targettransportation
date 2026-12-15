import { site, waLink } from "@/lib/site";
import { PhoneIcon, WhatsAppIcon } from "./Icons";

export default function CtaBand({ title = "Ready to book your ride?", text }: { title?: string; text?: string }) {
  return (
    <section className="px-4 py-16">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-6 rounded-3xl bg-gradient-to-br from-navy to-navy-light px-6 py-14 text-center md:px-16">
        <h2 className="max-w-2xl text-3xl font-bold !text-white md:text-4xl">{title}</h2>
        <p className="max-w-2xl text-white/70">
          {text ?? "Share your pickup, destination, date and passengers. We confirm your fare and driver details quickly, day or night."}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <a href={waLink()} target="_blank" rel="noopener" className="btn-gold">
            <WhatsAppIcon className="h-5 w-5" /> Book on WhatsApp
          </a>
          <a href={`tel:${site.phone}`} className="btn-outline">
            <PhoneIcon className="h-5 w-5" /> Call {site.phoneDisplay}
          </a>
        </div>
      </div>
    </section>
  );
}
