import type { Metadata } from "next";
import Image from "next/image";
import CtaBand from "@/components/CtaBand";
import { CheckIcon, ClockIcon, TagIcon } from "@/components/Icons";

export const metadata: Metadata = {
  title: { absolute: "About - targettransportation.co" },
  description:
    "Target Transportation is a professional taxi service in Saudi Arabia providing safe, comfortable and on-time transportation: city rides, airport transfers and long-distance trips.",
  alternates: { canonical: "/about/" },
};

const U = "/wp-content/uploads";

const fleet = [
  { name: "Sedan", img: `${U}/2026/08/saddan-1024x576.png` },
  { name: "SUV", img: `${U}/2026/08/suv-1024x683.png` },
  { name: "Van", img: `${U}/2026/08/van-1024x683.png` },
];

const values = [
  { icon: ClockIcon, title: "Always On Time", text: "We respect your time and ensure punctual pickups, every ride." },
  { icon: TagIcon, title: "Affordable Prices", text: "Fair, transparent rates with no hidden charges — ever." },
  { icon: CheckIcon, title: "Available 24/7", text: "Day or night, we're always ready to take you wherever you need." },
];

const drivers = [
  { name: "Imran Sheikh", img: `${U}/2025/10/first-driver.png` },
  { name: "Salman Khan", img: `${U}/2025/10/second-driver.png` },
  { name: "Ayaan Mirza", img: `${U}/2025/10/therd-driver.png` },
];

export default function AboutPage() {
  return (
    <>
      <section className="bg-navy">
        <div className="mx-auto max-w-7xl px-4 py-16 md:py-24">
          <p className="eyebrow !text-gold">About us</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-bold !text-white md:text-5xl">A professional taxi service you can rely on</h1>
          <p className="mt-5 max-w-2xl text-lg text-white/70">
            Safe, comfortable and on-time transportation across Saudi Arabia, Bahrain, Qatar, Kuwait and the UAE.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-12 px-4 py-20 lg:grid-cols-2 lg:items-center">
        <div className="prose-content">
          <p className="eyebrow">Our story</p>
          <h2 className="!mt-3">About our taxi service</h2>
          <p>
            We are a professional taxi service dedicated to providing safe, comfortable and on-time transportation for
            all our customers.
          </p>
          <p>
            Whether you need a quick city ride, an airport transfer or a long-distance trip, our experienced drivers and
            well-maintained vehicles ensure a smooth journey every time. We pride ourselves on honesty, professionalism
            and customer satisfaction.
          </p>
          <ul>
            <li>Affordable and transparent pricing</li>
            <li>24/7 customer support</li>
            <li>Easy booking and flexible options</li>
          </ul>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-3xl">
          <Image src={`${U}/2026/08/gmc-denali-suv-taxi-dammam-riyadh-1024x576.webp`} alt="GMC Denali SUV taxi" fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
        </div>
      </section>

      <section className="bg-cream py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="grid gap-6 md:grid-cols-3">
            {values.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-3xl bg-white p-8">
                <span className="inline-flex rounded-2xl bg-cream p-3 text-gold-dark"><Icon className="h-6 w-6" /></span>
                <h3 className="mt-4 text-xl font-semibold">{title}</h3>
                <p className="mt-2">{text}</p>
              </div>
            ))}
          </div>

          <div className="mt-16 grid gap-6 md:grid-cols-2">
            <div className="rounded-3xl bg-navy p-8 text-white/75">
              <p className="eyebrow !text-gold">The goal</p>
              <h2 className="mt-2 text-2xl font-bold !text-white">Our Mission</h2>
              <p className="mt-3">
                To make every journey smooth, reliable and stress-free by maintaining high service standards, fair
                pricing and complete customer satisfaction.
              </p>
            </div>
            <div className="rounded-3xl bg-navy p-8 text-white/75">
              <p className="eyebrow !text-gold">The outlook</p>
              <h2 className="mt-2 text-2xl font-bold !text-white">Our Vision</h2>
              <p className="mt-3">
                To be the most trusted private transportation service across Saudi Arabia and the GCC, connecting
                cities, airports and borders with comfort and safety.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">Our fleet</p>
          <h2 className="mt-3 text-3xl font-bold">Clean, modern and well-maintained vehicles</h2>
        </div>
        <div className="mt-10 grid gap-6 sm:grid-cols-3">
          {fleet.map((v) => (
            <figure key={v.name} className="rounded-3xl border border-sand p-6 text-center">
              <div className="relative aspect-[16/10]">
                <Image src={v.img} alt={`${v.name} taxi`} fill sizes="(min-width:640px) 33vw, 100vw" className="object-contain" />
              </div>
              <figcaption className="mt-4 text-lg font-semibold text-navy">{v.name}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="bg-cream py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">The team</p>
            <h2 className="mt-3 text-3xl font-bold">Meet our drivers</h2>
          </div>
          <div className="mx-auto mt-10 grid max-w-4xl gap-6 sm:grid-cols-3">
            {drivers.map((d) => (
              <figure key={d.name} className="overflow-hidden rounded-3xl bg-white">
                <div className="relative aspect-square">
                  <Image src={d.img} alt={d.name} fill sizes="(min-width:640px) 33vw, 100vw" className="object-cover" />
                </div>
                <figcaption className="p-5 text-center">
                  <p className="text-lg font-semibold text-navy">{d.name}</p>
                  <p className="text-sm">Driver</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
