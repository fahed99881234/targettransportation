import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import BookingForm from "@/components/BookingForm";
import CtaBand from "@/components/CtaBand";
import Faq from "@/components/Faq";
import {
  ArrowIcon,
  BriefcaseIcon,
  CheckIcon,
  ClockIcon,
  PhoneIcon,
  PlaneIcon,
  RepeatIcon,
  RouteIcon,
  ShieldIcon,
  TagIcon,
  UsersIcon,
  WhatsAppIcon,
  XIcon,
} from "@/components/Icons";
import { serviceHref, site, waLink } from "@/lib/site";

// SEO title/description kept from the WordPress homepage (Yoast).
export const metadata: Metadata = {
  title: { absolute: "Khobar to Bahrain Taxi | Reliable 24/7 Airport & City Rides" },
  description:
    "Book your Khobar to Bahrain Taxi now! 24/7 service, fixed 300 SAR fare, air-conditioned cars & pro drivers. WhatsApp to reserve instantly.",
  alternates: { canonical: "/", languages: { en: "/", ar: "/ar/", "x-default": "/" } },
  openGraph: {
    title: "Khobar to Bahrain Taxi | Reliable 24/7 Airport & City Rides",
    description: "Book your Khobar to Bahrain Taxi now! 24/7 service, fixed 300 SAR fare, air-conditioned cars & pro drivers.",
    url: "/",
    images: ["/wp-content/uploads/2026/06/premium-gmc-airport-transfer-suv-.webp"],
  },
};

const U = "/wp-content/uploads";

const useCases = [
  { icon: PlaneIcon, title: "Airport Transfers", text: "On-time pickups and drop-offs at Dammam, Riyadh, Bahrain, Jeddah and Madinah airports." },
  { icon: RouteIcon, title: "Short Trips", text: "Quick, comfortable rides around Khobar, Dammam, Riyadh and other cities." },
  { icon: UsersIcon, title: "Family Travel", text: "Spacious SUVs and vans with room for children, elders and luggage." },
  { icon: UsersIcon, title: "Group Travel", text: "Vans and large SUVs for groups, events and pilgrim travel." },
  { icon: RepeatIcon, title: "Round Trips", text: "Book your return in advance and travel both ways with the same trusted service." },
  { icon: BriefcaseIcon, title: "Business Travel", text: "Scheduled pickups, executive vehicles and discreet professional drivers." },
];

const fleet = [
  { name: "Sedan", price: "SAR 150", bhd: "approx. BHD 40", note: "1–3 passengers", img: `${U}/2026/10/White-Toyota-Style-Sedan-Studio-Render-1-1024x487.png` },
  { name: "Van", price: "SAR 170", bhd: "approx. BHD 45", note: "Groups & families", img: `${U}/2026/10/Pristine-White-Passenger-Van-in-Studio-1024x512.png` },
  { name: "SUV", price: "SAR 200", bhd: "approx. BHD 54", note: "Extra comfort & luggage", img: `${U}/2026/10/Pearl-White-Luxury-SUV-Studio-Render-1024x551.png` },
  { name: "Luxury Sedan", price: "SAR 240", bhd: "approx. BHD 64", note: "Executive travel", img: `${U}/2026/10/Glossy-Black-Luxury-Sedan-on-White-2-1024x424.png` },
];

const fareIncludes = ["Vehicle & verified driver", "Fuel, tolls & highway charges", "Standard waiting time", "Border & permit guidance if needed"];

const beyond = [
  { city: "Riyadh", km: "~480 km", time: "5–5.5 hrs", href: "/taxi-riyadh-to-bahrain/" },
  { city: "Al Ahsa / Hofuf", km: "~260 km", time: "2.5–3 hrs" },
  { city: "Ras Tanura", km: "~220 km", time: "2–2.5 hrs" },
  { city: "Jubail", km: "~210 km", time: "2–2.5 hrs", href: "/taxi-jubail-to-riyadh/" },
  { city: "Abqaiq", km: "~190 km", time: "2–2.25 hrs" },
];

const steps = [
  { n: "01", title: "Tell Us Your Route", text: "Send your pickup point, destination, date, time and passengers on WhatsApp or by phone." },
  { n: "02", title: "Get Your Ride Details", text: "We confirm the fixed fare, vehicle and your driver's details." },
  { n: "03", title: "Confirm & Travel", text: "Your driver arrives on time and takes you door to door in comfort." },
];

const popularRoutes = [
  { from: "Khobar", to: "Bahrain", info: "45–60 min · fixed SAR 300", slug: "khobar-to-bahrain-taxi" },
  { from: "Dammam", to: "Bahrain", info: "Cross-border via King Fahd Causeway", slug: "dammam-to-bahrain-taxi" },
  { from: "Riyadh", to: "Bahrain", info: "~480 km · 5–5.5 hrs", slug: "taxi-riyadh-to-bahrain" },
  { from: "Dammam", to: "Riyadh", info: "~410 km direct private ride", slug: "dammam-to-riyadh-taxi" },
  { from: "Khobar", to: "Dammam Airport", info: "24/7 airport transfer", slug: "khobar-to-dammam-airport-taxi" },
  { from: "Qatar", to: "Riyadh", info: "Cross-border via Salwa", slug: "taxi-qatar-to-riyadh" },
  { from: "Jubail", to: "Dammam Airport", info: "Private airport transfer", slug: "jubail-to-dammam-airport-taxi" },
  { from: "Makkah", to: "Jeddah Airport", info: "Easy airport transfers", slug: "taxi-from-makkah-to-jeddah-airport" },
];

const umrahRoutes = [
  { route: "Jeddah to Makkah", info: "60–80 min · 85–95 km", price: "From 300 SAR" },
  { route: "Jeddah Airport to Makkah", info: "Meet & greet pickup", price: "From 300 SAR" },
  { route: "Makkah to Madinah", info: "4–5 hrs · 450 km", price: "From 550 SAR" },
  { route: "Madinah to Makkah", info: "4–5 hrs · 450 km", price: "Get quote" },
  { route: "Madinah to Jeddah", info: "4–5 hrs", price: "Get quote" },
  { route: "Jeddah to Taif", info: "Day trip or transfer", price: "Get quote" },
  { route: "Riyadh to Jeddah", info: "~950 km", price: "Get quote" },
  { route: "Riyadh to Makkah", info: "~870 km", price: "Get quote" },
];

const weProvide = ["Comfortable Vehicles", "Professional Drivers", "Multiple Route Options", "Transparent Fares", "Airport Transfers"];
const weDont = ["Visa Approvals", "Border Permits", "Immigration Processing", "Exact Arrival Times", "Government Clearance"];

const features = [
  { icon: ShieldIcon, title: "Safe & Reliable", text: "Professional drivers and well-maintained vehicles for a comfortable journey." },
  { icon: ClockIcon, title: "On-Time Service", text: "Our drivers arrive on time and take the best routes to reach your destination on schedule." },
  { icon: PhoneIcon, title: "24/7 Customer Support", text: "Our team is available around the clock for bookings and questions." },
  { icon: TagIcon, title: "Transparent Pricing", text: "No hidden charges. Competitive, fixed fares for all routes." },
];

const faqs = [
  { q: "Do you provide transportation services across Saudi Arabia?", a: "<p>Yes. Target Transportation provides reliable taxi and transportation services across major cities and destinations throughout Saudi Arabia. You can book local trips, airport transfers, intercity journeys and other transportation services.</p>" },
  { q: "How much is a taxi from Khobar to Bahrain?", a: "<p>The standard fare from Khobar to Bahrain is SAR 300 per one-way trip, fixed per car. The journey takes about 45–60 minutes depending on border traffic at the King Fahd Causeway.</p>" },
  { q: "Can I book an airport transfer in Saudi Arabia?", a: "<p>Yes. You can arrange airport pickup and drop-off services for major airports across Saudi Arabia. Share your flight details, pickup location and destination when making your booking.</p>" },
  { q: "Can I book a taxi for an intercity trip?", a: "<p>Yes. Target Transportation offers convenient intercity transportation for passengers travelling between cities in Saudi Arabia. Advance booking is recommended for longer journeys.</p>" },
  { q: "How can I get a transportation fare?", a: "<p>Contact Target Transportation with your pickup point, destination, travel date and vehicle requirements. Our team can provide the applicable fare based on your journey.</p>" },
  { q: "Can I book transportation for an early morning or late-night trip?", a: "<p>Yes. Transportation can be arranged for different travel times depending on availability. For early morning, late-night or scheduled airport journeys, advance booking is recommended.</p>" },
  { q: "Do you provide transportation for families and groups?", a: "<p>Yes. Vehicle options can be arranged according to passenger numbers and luggage requirements. Let us know the group size when booking so we can help select a suitable vehicle.</p>" },
  { q: "Will my driver wait if my flight is delayed?", a: "<p>Yes, flight details can be provided with your booking so the driver can track your arrival and coordinate the pickup accordingly.</p>" },
  { q: "Can I cancel or modify my booking?", a: "<p>Yes, booking changes or cancellations may be possible depending on the timing and booking conditions. Contact the support team as soon as possible for assistance.</p>" },
  { q: "How can I book a ride with Target Transportation?", a: "<p>You can contact our team directly by phone or WhatsApp. Simply provide your pickup location, destination, date, time and passenger requirements to start your booking.</p>" },
];

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-navy">
        <Image src={`${U}/2026/06/premium-gmc-airport-transfer-suv-.webp`} alt="Premium GMC SUV taxi" fill priority sizes="100vw" className="object-cover opacity-30" />
        <div className="absolute inset-0 bg-gradient-to-r from-navy via-navy/85 to-navy/50" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 md:py-24 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="eyebrow !text-gold">Taxi service across Saudi Arabia</p>
            <h1 className="mt-4 text-4xl font-extrabold leading-tight !text-white md:text-6xl">
              Across Saudi Arabia. <span className="text-gold">Your Journey,</span> Our Priority.
            </h1>
            <p className="mt-6 max-w-xl text-lg text-white/75">
              Comfortable, safe and reliable taxis with premium GMC vehicles and professional drivers — for airport
              transfers, city rides and cross-border trips to Bahrain, Qatar, Kuwait and the UAE.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href={waLink()} target="_blank" rel="noopener" className="btn-gold">
                <WhatsAppIcon className="h-5 w-5" /> Book on WhatsApp
              </a>
              <a href={`tel:${site.phone}`} className="btn-outline">
                <PhoneIcon className="h-5 w-5" /> {site.phoneDisplay}
              </a>
            </div>
            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-6 border-t border-white/10 pt-8">
              {[
                ["24/7", "Availability"],
                ["80+", "Cities served"],
                ["SAR 300", "Khobar → Bahrain"],
              ].map(([v, l]) => (
                <div key={l}>
                  <dt className="sr-only">{l}</dt>
                  <dd className="text-2xl font-bold text-gold">{v}</dd>
                  <dd className="text-sm text-white/60">{l}</dd>
                </div>
              ))}
            </dl>
          </div>
          <BookingForm />
        </div>
      </section>

      {/* Use cases */}
      <section className="mx-auto max-w-7xl px-4 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">Why choose us</p>
          <h2 className="mt-3 text-3xl font-bold md:text-4xl">What brings you across Saudi Arabia?</h2>
        </div>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {useCases.map(({ icon: Icon, title, text }) => (
            <Link key={title} href="/contact/" className="group rounded-3xl border border-sand bg-white p-7 transition hover:-translate-y-1 hover:shadow-xl">
              <span className="inline-flex rounded-2xl bg-cream p-3 text-gold-dark"><Icon className="h-6 w-6" /></span>
              <h3 className="mt-5 text-xl font-semibold">{title}</h3>
              <p className="mt-2 text-[15px] leading-7">{text}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-gold-dark">
                Book this <ArrowIcon className="h-4 w-4 transition group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Fleet & fares */}
      <section className="bg-cream py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="eyebrow">Fleet &amp; fares</p>
              <h2 className="mt-3 text-3xl font-bold md:text-4xl">Find the right ride for your journey</h2>
              <p className="mt-4">Fixed starting fares for Khobar / Dammam to Bahrain. Every fare includes:</p>
            </div>
            <ul className="grid gap-2 text-sm sm:grid-cols-2">
              {fareIncludes.map((t) => (
                <li key={t} className="flex items-center gap-2"><CheckIcon className="h-4 w-4 text-gold-dark" /> {t}</li>
              ))}
            </ul>
          </div>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {fleet.map((v) => (
              <div key={v.name} className="flex flex-col rounded-3xl bg-white p-6 shadow-sm">
                <div className="relative h-32">
                  <Image src={v.img} alt={`${v.name} taxi`} fill sizes="(min-width:1024px) 25vw, 50vw" className="object-contain" />
                </div>
                <h3 className="mt-4 text-xl font-semibold">{v.name}</h3>
                <p className="text-sm text-ink/70">{v.note}</p>
                <p className="mt-4 text-sm text-ink/70">from</p>
                <p className="text-3xl font-bold text-navy">{v.price}</p>
                <p className="text-sm text-ink/60">{v.bhd}</p>
                <a href={waLink(`Hello, I want to book a ${v.name}`)} target="_blank" rel="noopener" className="btn-navy mt-6">
                  Book {v.name}
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Popular routes */}
      <section className="mx-auto max-w-7xl px-4 py-20">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="eyebrow">Popular routes</p>
            <h2 className="mt-3 text-3xl font-bold md:text-4xl">Explore 80+ cities across Saudi Arabia &amp; the GCC</h2>
          </div>
          <Link href="/services/" className="btn-navy self-start">All services <ArrowIcon className="h-4 w-4" /></Link>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {popularRoutes.map((r) => (
            <Link key={r.slug} href={serviceHref(r.slug)} className="group rounded-2xl border border-sand p-5 transition hover:border-gold hover:shadow-lg">
              <p className="text-lg font-semibold text-navy">
                {r.from} <span className="text-gold">→</span> {r.to}
              </p>
              <p className="mt-1 text-sm text-ink/70">{r.info}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-gold-dark">
                View route <ArrowIcon className="h-4 w-4 transition group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>

        <h3 className="mt-16 text-2xl font-bold">Umrah &amp; long-distance routes</h3>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {umrahRoutes.map((r) => (
            <a key={r.route} href={waLink(`Hello, I want a quote for ${r.route}`)} target="_blank" rel="noopener" className="rounded-2xl bg-cream p-5 transition hover:shadow-lg">
              <p className="font-semibold text-navy">{r.route}</p>
              <p className="mt-1 text-sm text-ink/70">{r.info}</p>
              <p className="mt-3 text-sm font-bold text-gold-dark">{r.price}</p>
            </a>
          ))}
        </div>
      </section>

      {/* Beyond the causeway */}
      <section className="bg-navy py-20 text-white">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="eyebrow !text-gold">Beyond the causeway</p>
            <h2 className="mt-3 text-3xl font-bold !text-white md:text-4xl">Your journey goes beyond Khobar</h2>
            <p className="mt-4 text-white/70">
              From the Eastern Province we drive you anywhere in the Kingdom — with hourly and full-day hire for staff
              transport, business travel, shift rotations and project teams.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href={waLink("Hello, I want to book hourly / full-day taxi service")} target="_blank" rel="noopener" className="btn-gold">Hourly Taxi Service</a>
              <Link href="/contact/" className="btn-outline">Plan Your Trip</Link>
            </div>
          </div>
          <ul className="divide-y divide-white/10 rounded-3xl bg-white/5 p-2 ring-1 ring-white/10">
            {beyond.map((b) => {
              const row = (
                <>
                  <span className="font-semibold text-white">{b.city}</span>
                  <span className="text-sm text-white/60">{b.km}</span>
                  <span className="text-sm text-gold">{b.time}</span>
                </>
              );
              return (
                <li key={b.city}>
                  {b.href ? (
                    <Link href={b.href} className="grid grid-cols-3 items-center rounded-2xl px-5 py-4 hover:bg-white/5">{row}</Link>
                  ) : (
                    <div className="grid grid-cols-3 items-center px-5 py-4">{row}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Khobar to Bahrain (SEO content kept from the WordPress homepage) */}
      <section className="mx-auto grid max-w-7xl gap-12 px-4 py-20 lg:grid-cols-2 lg:items-center">
        <div className="relative aspect-[4/3] overflow-hidden rounded-3xl">
          <Image src={`${U}/2025/10/why-choose-us-khobar-to-bahrain-taxi-service-1024x683.webp`} alt="Khobar to Bahrain taxi service" fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
        </div>
        <div className="prose-content">
          <p className="eyebrow">Khobar to Bahrain Taxi Service</p>
          <h2 className="!mt-3">Comfortable and trustworthy cross-border travel</h2>
          <p>
            Our Khobar to Bahrain cab service is designed for customers who value punctuality, safety and affordability.
            We have built our reputation by delivering consistent, high-quality transport for daily commuters and
            international visitors alike.
          </p>
          <ul>
            <li><b>Fixed fare:</b> no hidden charges or last-minute surprises.</li>
            <li><b>Comfortable cars:</b> clean, air-conditioned vehicles.</li>
            <li><b>Professional drivers:</b> licensed and experienced in cross-border travel.</li>
            <li><b>24/7 availability:</b> book anytime, day or night.</li>
            <li><b>Fast border crossing:</b> our drivers know the King Fahd Causeway checkpoints well.</li>
          </ul>
          <h3>Transparent fare from Khobar to Bahrain</h3>
          <p>
            The fare is fixed per car: <b>SAR 300 per one-way trip</b>, average duration 45–60 minutes depending on
            border traffic. No extra charges for luggage, border delays or waiting time within a reasonable limit —
            whether you are going to Manama, Bahrain International Airport or the Diplomatic Area.
          </p>
        </div>
      </section>

      {/* We provide / we don't */}
      <section className="bg-cream py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">Why choose Target Transportation</p>
            <h2 className="mt-3 text-3xl font-bold md:text-4xl">Your journey, our responsibility</h2>
            <p className="mt-4">We are clear about what we do — so there are no surprises at the border.</p>
          </div>
          <div className="mx-auto mt-12 grid max-w-4xl gap-6 md:grid-cols-2">
            <div className="rounded-3xl bg-white p-8">
              <h3 className="text-xl font-semibold">We provide</h3>
              <ul className="mt-5 space-y-3">
                {weProvide.map((t) => (
                  <li key={t} className="flex items-center gap-3"><span className="rounded-full bg-green-100 p-1 text-green-700"><CheckIcon className="h-4 w-4" /></span>{t}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-3xl bg-white p-8">
              <h3 className="text-xl font-semibold">We don&apos;t handle</h3>
              <ul className="mt-5 space-y-3">
                {weDont.map((t) => (
                  <li key={t} className="flex items-center gap-3"><span className="rounded-full bg-red-100 p-1 text-red-600"><XIcon className="h-4 w-4" /></span>{t}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="mt-10 text-center">
            <Link href="/about/" className="btn-navy">About Us <ArrowIcon className="h-4 w-4" /></Link>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-7xl px-4 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">Book on WhatsApp</p>
          <h2 className="mt-3 text-3xl font-bold md:text-4xl">Booking takes less than a minute</h2>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {steps.map((s) => (
            <div key={s.n} className="rounded-3xl border border-sand p-8">
              <span className="text-4xl font-extrabold text-gold">{s.n}</span>
              <h3 className="mt-4 text-xl font-semibold">{s.title}</h3>
              <p className="mt-2">{s.text}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 text-center">
          <a href={waLink()} target="_blank" rel="noopener" className="btn-gold">
            <WhatsAppIcon className="h-5 w-5" /> Start Your Booking
          </a>
        </div>
      </section>

      {/* Features */}
      <section className="bg-navy py-16">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: Icon, title, text }) => (
            <div key={title}>
              <span className="inline-flex rounded-2xl bg-gold/15 p-3 text-gold"><Icon className="h-6 w-6" /></span>
              <h3 className="mt-4 text-lg font-semibold !text-white">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-white/65">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-4xl px-4 py-20">
        <Faq items={faqs} />
      </section>

      <CtaBand />
    </>
  );
}
