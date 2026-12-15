"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { mainNav, regions, serviceHref, site, waLink, type ServiceLink } from "@/lib/site";
import { ChevronIcon, FacebookIcon, InstagramIcon, MailIcon, MenuIcon, WhatsAppIcon, XIcon } from "./Icons";

export default function Header({ services }: { services: ServiceLink[] }) {
  const pathname = usePathname();
  // Menu state is keyed by the path, so it closes on navigation.
  const [openAt, setOpenAt] = useState<string | null>(null);
  const [svcOpen, setSvcOpen] = useState(false);
  const open = openAt === pathname;

  return (
    <header className="sticky top-0 z-50">
      {/* Top bar */}
      <div className="hidden bg-navy text-sm text-white/80 md:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2">
          <div className="flex items-center gap-6">
            <a href={waLink()} className="flex items-center gap-2 hover:text-gold" target="_blank" rel="noopener">
              <WhatsAppIcon className="h-4 w-4" /> {site.phoneDisplay}
            </a>
            <a href={`mailto:${site.email}`} className="flex items-center gap-2 hover:text-gold">
              <MailIcon className="h-4 w-4" /> {site.email}
            </a>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-white/60">24/7 taxi service across Saudi Arabia &amp; the GCC</span>
            <a href={site.facebook} aria-label="Facebook" target="_blank" rel="noopener" className="hover:text-gold">
              <FacebookIcon className="h-4 w-4" />
            </a>
            <a href={site.instagram} aria-label="Instagram" target="_blank" rel="noopener" className="hover:text-gold">
              <InstagramIcon className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>

      {/* Main bar */}
      <div className="border-b border-black/5 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <Link href="/" className="flex items-center" aria-label={`${site.name} home`}>
            <Image src={site.logo} alt={site.name} width={170} height={56} className="h-12 w-auto" priority />
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
            {mainNav.map((item) =>
              item.label === "Services" ? (
                <div key={item.href} className="group relative">
                  <Link
                    href={item.href}
                    className="flex items-center gap-1 rounded-full px-4 py-2 text-[15px] font-medium text-navy hover:text-gold-dark"
                  >
                    Services <ChevronIcon className="h-4 w-4 transition group-hover:rotate-180" />
                  </Link>
                  <div className="invisible absolute left-1/2 top-full w-[min(1100px,calc(100vw-2rem))] -translate-x-1/2 pt-3 opacity-0 transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                    <div className="grid grid-cols-5 gap-6 rounded-2xl border border-black/5 bg-white p-6 shadow-2xl">
                      {regions.map((r) => (
                        <div key={r}>
                          <p className="eyebrow mb-3">{r}</p>
                          <ul className="space-y-1.5">
                            {services
                              .filter((s) => s.region === r)
                              .map((s) => (
                                <li key={s.slug}>
                                  <Link href={serviceHref(s.slug)} className="text-sm text-ink hover:text-gold-dark">
                                    {s.name}
                                  </Link>
                                </li>
                              ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-full px-4 py-2 text-[15px] font-medium hover:text-gold-dark ${
                    pathname === item.href ? "text-gold-dark" : "text-navy"
                  }`}
                >
                  {item.label}
                </Link>
              )
            )}
          </nav>

          <div className="flex items-center gap-2">
            <a href={waLink()} target="_blank" rel="noopener" className="btn-gold hidden sm:inline-flex">
              <WhatsAppIcon className="h-4 w-4" /> Book Now
            </a>
            <button
              type="button"
              className="rounded-lg p-2 text-navy lg:hidden"
              onClick={() => setOpenAt(open ? null : pathname)}
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
            >
              {open ? <XIcon className="h-6 w-6" /> : <MenuIcon className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {open && (
          <nav className="max-h-[75vh] overflow-y-auto border-t border-black/5 px-4 pb-6 lg:hidden" aria-label="Mobile">
            {mainNav.map((item) =>
              item.label === "Services" ? (
                <div key={item.href} className="border-b border-black/5">
                  <button
                    type="button"
                    className="flex w-full items-center justify-between py-3 font-medium text-navy"
                    onClick={() => setSvcOpen((v) => !v)}
                    aria-expanded={svcOpen}
                  >
                    Services <ChevronIcon className={`h-4 w-4 transition ${svcOpen ? "rotate-180" : ""}`} />
                  </button>
                  {svcOpen && (
                    <ul className="space-y-2 pb-4 pl-3">
                      <li>
                        <Link href="/services/" className="text-sm font-semibold text-gold-dark">
                          All services
                        </Link>
                      </li>
                      {services.map((s) => (
                        <li key={s.slug}>
                          <Link href={serviceHref(s.slug)} className="text-sm text-ink">
                            {s.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : (
                <Link key={item.href} href={item.href} className="block border-b border-black/5 py-3 font-medium text-navy">
                  {item.label}
                </Link>
              )
            )}
            <a href={waLink()} target="_blank" rel="noopener" className="btn-gold mt-5 w-full">
              <WhatsAppIcon className="h-4 w-4" /> Book on WhatsApp
            </a>
          </nav>
        )}
      </div>
    </header>
  );
}
