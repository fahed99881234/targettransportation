import Image from "next/image";
import Link from "next/link";
import { serviceHref, site, waLink, type ServiceLink } from "@/lib/site";
import { FacebookIcon, InstagramIcon, MailIcon, PhoneIcon, PinIcon, WhatsAppIcon } from "./Icons";

const popularSlugs = [
  "khobar-to-bahrain-taxi",
  "dammam-to-bahrain-taxi",
  "taxi-riyadh-to-bahrain",
  "dammam-to-riyadh-taxi",
  "khobar-to-dammam-airport-taxi",
  "taxi-qatar-to-riyadh",
  "madinah-taxi-service",
  "dammam-to-kuwait-taxi",
  "dammam-to-dubai-taxi",
  "gcc-taxi-service",
];

export default function Footer({ services }: { services: ServiceLink[] }) {
  const popular = services.filter((s) => popularSlugs.includes(s.slug));
  return (
    <footer className="bg-navy text-white/70">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="inline-block rounded-xl bg-white p-3">
            <Image src={site.logo} alt={site.name} width={150} height={50} className="h-10 w-auto" />
          </div>
          <p className="mt-5 text-sm leading-7">
            Comfortable, safe and reliable taxi service across Saudi Arabia, Bahrain, Qatar, Kuwait and the UAE, with premium GMC
            vehicles and professional drivers, 24/7.
          </p>
          <div className="mt-5 flex gap-3">
            <a href={site.facebook} target="_blank" rel="noopener" aria-label="Facebook" className="rounded-full bg-white/10 p-2.5 hover:bg-gold hover:text-navy">
              <FacebookIcon className="h-4 w-4" />
            </a>
            <a href={site.instagram} target="_blank" rel="noopener" aria-label="Instagram" className="rounded-full bg-white/10 p-2.5 hover:bg-gold hover:text-navy">
              <InstagramIcon className="h-4 w-4" />
            </a>
            <a href={waLink()} target="_blank" rel="noopener" aria-label="WhatsApp" className="rounded-full bg-white/10 p-2.5 hover:bg-gold hover:text-navy">
              <WhatsAppIcon className="h-4 w-4" />
            </a>
          </div>
        </div>

        <div>
          <h2 className="mb-5 text-base font-semibold !text-white">Company</h2>
          <ul className="space-y-3 text-sm">
            <li><Link href="/" className="hover:text-gold">Home</Link></li>
            <li><Link href="/about/" className="hover:text-gold">About Us</Link></li>
            <li><Link href="/services/" className="hover:text-gold">Services</Link></li>
            <li><Link href="/blog/" className="hover:text-gold">Blog &amp; News</Link></li>
            <li><Link href="/contact/" className="hover:text-gold">Contact Us</Link></li>
          </ul>
        </div>

        <div>
          <h2 className="mb-5 text-base font-semibold !text-white">Popular Routes</h2>
          <ul className="space-y-3 text-sm">
            {popular.map((s) => (
              <li key={s.slug}>
                <Link href={serviceHref(s.slug)} className="hover:text-gold">{s.name}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="mb-5 text-base font-semibold !text-white">Contact</h2>
          <ul className="space-y-4 text-sm">
            <li>
              <a href={`tel:${site.phone}`} className="flex gap-3 hover:text-gold">
                <PhoneIcon className="h-5 w-5 shrink-0 text-gold" /> {site.phoneDisplay}
              </a>
            </li>
            <li>
              <a href={`mailto:${site.email}`} className="flex gap-3 break-all hover:text-gold">
                <MailIcon className="h-5 w-5 shrink-0 text-gold" /> {site.email}
              </a>
            </li>
            <li className="flex gap-3">
              <PinIcon className="h-5 w-5 shrink-0 text-gold" /> {site.address}
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs sm:flex-row">
          <p>© 2026 {site.name}. All rights reserved.</p>
          <p>Taxi service in Saudi Arabia, Bahrain &amp; the GCC</p>
        </div>
      </div>
    </footer>
  );
}
