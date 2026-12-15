import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import BookingForm from "@/components/BookingForm";
import CtaBand from "@/components/CtaBand";
import Faq from "@/components/Faq";
import { ArrowIcon, CheckIcon, ClockIcon, PhoneIcon, PlaneIcon, RouteIcon, ShieldIcon, TagIcon, UsersIcon, WhatsAppIcon } from "@/components/Icons";
import { arPages } from "@/lib/content-ar";
import { dict, regionNames } from "@/lib/i18n";
import { regions, site, waLink } from "@/lib/site";

const title = "تارجت للنقل | تاكسي خاص في السعودية والبحرين ودول الخليج";
const description =
  "خدمة تاكسي خاص على مدار الساعة من الخبر والدمام والرياض إلى البحرين وقطر والكويت والإمارات، وتوصيل المطارات ورحلات العمرة. سيارات جي إم سي وأسعار ثابتة.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/ar/", languages: { en: "/", ar: "/ar/", "x-default": "/" } },
  openGraph: { title, description, url: "/ar/", locale: "ar_SA", type: "website", images: ["/wp-content/uploads/2026/06/premium-gmc-airport-transfer-suv-.webp"] },
};

const U = "/wp-content/uploads";

const useCases = [
  { icon: PlaneIcon, title: "توصيل المطارات", text: "استقبال وتوصيل في مطارات الدمام والرياض والبحرين وجدة والمدينة المنورة." },
  { icon: RouteIcon, title: "رحلات بين المدن والدول", text: "من المنطقة الشرقية إلى الرياض والبحرين وقطر والكويت والإمارات." },
  { icon: UsersIcon, title: "رحلات العائلات", text: "سيارات واسعة تتسع للأطفال وكبار السن والأمتعة." },
  { icon: CheckIcon, title: "رحلات العمرة", text: "من مطار جدة إلى مكة، ومن مكة إلى المدينة المنورة." },
];

const features = [
  { icon: ShieldIcon, title: "أمان وموثوقية", text: "سائقون محترفون وسيارات بحالة ممتازة لرحلة مريحة." },
  { icon: ClockIcon, title: "الالتزام بالمواعيد", text: "يصل السائق في الموعد ويختار أفضل طريق لوجهتك." },
  { icon: PhoneIcon, title: "دعم على مدار الساعة", text: "فريقنا متاح ليلاً ونهاراً للحجز والاستفسارات." },
  { icon: TagIcon, title: "أسعار واضحة", text: "سعر ثابت يُتفق عليه قبل الرحلة دون رسوم مخفية." },
];

const steps = [
  { n: "01", title: "أرسل تفاصيل رحلتك", text: "موقع الانطلاق والوجهة والتاريخ والوقت وعدد الركاب، عبر واتساب أو الهاتف أو النموذج." },
  { n: "02", title: "استلم السعر والتفاصيل", text: "نؤكد لك السعر الثابت ونوع السيارة وبيانات السائق." },
  { n: "03", title: "انطلق براحة", text: "يصل السائق في الموعد ويوصلك من الباب إلى الباب." },
];

const faqs = [
  { q: "هل تقدمون خدمة التاكسي بين السعودية ودول الخليج؟", a: "<p>نعم، ننظم رحلات خاصة من السعودية إلى البحرين وقطر والكويت والإمارات، ومن البحرين إلى قطر والكويت عبر السعودية.</p>" },
  { q: "كم سعر التاكسي من الخبر إلى البحرين؟", a: "<p>السعر القياسي من الخبر إلى البحرين 300 ريال للسيارة في الاتجاه الواحد. تواصل معنا لتأكيد السعر حسب عنوانك ونوع السيارة.</p>" },
  { q: "هل يمكن حجز توصيل من المطار أو إليه؟", a: "<p>نعم، نوفر الاستقبال والتوصيل في المطارات الرئيسية في السعودية والبحرين مع متابعة موعد رحلتك.</p>" },
  { q: "هل تتوفر سيارات للعائلات والمجموعات؟", a: "<p>نعم، تتسع سيارة جي إم سي يوكن لما يصل إلى 7 ركاب، وتتوفر سيارات فان للمجموعات الأكبر.</p>" },
  { q: "كيف أحجز رحلة؟", a: "<p>املأ نموذج الحجز أو تواصل معنا عبر واتساب أو الهاتف، وأرسل موقع الانطلاق والوجهة والتاريخ وعدد الركاب.</p>" },
];

export default function ArabicHome() {
  const t = dict.ar;
  const pages = arPages();

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-navy">
        <Image src={`${U}/2026/06/premium-gmc-airport-transfer-suv-.webp`} alt="سيارة جي إم سي فاخرة" fill priority sizes="100vw" className="object-cover opacity-30" />
        <div className="absolute inset-0 bg-gradient-to-l from-navy via-navy/85 to-navy/50" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 md:py-24 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="eyebrow !text-gold">تاكسي خاص في السعودية ودول الخليج</p>
            <h1 className="mt-4 text-4xl font-bold leading-snug !text-white md:text-6xl md:leading-snug">
              رحلتك <span className="text-gold">أولويتنا</span> في كل مكان بالخليج
            </h1>
            <p className="mt-6 max-w-xl text-lg text-white/75">
              من الخبر والدمام والرياض إلى البحرين وقطر والكويت والإمارات، ومن مطار جدة إلى مكة والمدينة. سيارات جي إم سي فاخرة،
              سائقون محترفون وأسعار ثابتة على مدار الساعة.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href={waLink("السلام عليكم، أرغب في حجز تاكسي")} target="_blank" rel="noopener" className="btn-gold">
                <WhatsAppIcon className="h-5 w-5" /> {t.bookOnWhatsApp}
              </a>
              <a href={`tel:${site.phone}`} className="btn-outline">
                <PhoneIcon className="h-5 w-5" /> <span dir="ltr">{site.phoneDisplay}</span>
              </a>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/80">
              {t.heroPoints.map((p) => (
                <li key={p} className="flex items-center gap-2"><CheckIcon className="h-4 w-4 text-gold" /> {p}</li>
              ))}
            </ul>
          </div>
          <BookingForm locale="ar" dark />
        </div>
      </section>

      {/* Services */}
      <section className="mx-auto max-w-7xl px-4 py-20">
        <p className="eyebrow">خدماتنا</p>
        <h2 className="mt-3 text-3xl font-bold md:text-4xl">تنقل مريح لكل رحلة</h2>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {useCases.map((u) => (
            <div key={u.title} className="rounded-3xl border border-sand bg-white p-6">
              <span className="inline-flex rounded-2xl bg-cream p-3 text-gold-dark"><u.icon className="h-6 w-6" /></span>
              <h3 className="mt-4 text-lg font-semibold">{u.title}</h3>
              <p className="mt-2 text-sm leading-7">{u.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Routes */}
      <section className="bg-cream py-20">
        <div className="mx-auto max-w-7xl px-4">
          <p className="eyebrow">أشهر الرحلات</p>
          <h2 className="mt-3 text-3xl font-bold md:text-4xl">رحلات داخل السعودية وإلى دول الخليج</h2>
          {regions.map((r) => {
            const list = pages.filter((p) => p.region === r);
            if (!list.length) return null;
            return (
              <div key={r} className="mt-10">
                <h3 className="text-xl font-semibold">{regionNames.ar[r]}</h3>
                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {list.map((p) => (
                    <Link key={p.slug} href={`/ar/${p.slug}/`} className="group flex items-center justify-between rounded-2xl bg-white p-5 font-medium text-navy shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                      {p.name}
                      <ArrowIcon className="h-4 w-4 rotate-180 text-gold transition group-hover:-translate-x-1" />
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
          <Link href="/ar/services/" className="btn-navy mt-10">
            {t.allServices}
          </Link>
        </div>
      </section>

      {/* Why us */}
      <section className="mx-auto max-w-7xl px-4 py-20">
        <p className="eyebrow">لماذا تارجت للنقل</p>
        <h2 className="mt-3 text-3xl font-bold md:text-4xl">خدمة يمكنك الاعتماد عليها</h2>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <div key={f.title} className="rounded-3xl bg-navy p-6 text-white/75">
              <span className="inline-flex rounded-2xl bg-white/10 p-3 text-gold"><f.icon className="h-6 w-6" /></span>
              <h3 className="mt-4 text-lg font-semibold !text-white">{f.title}</h3>
              <p className="mt-2 text-sm leading-7">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Steps */}
      <section className="bg-cream py-20">
        <div className="mx-auto max-w-7xl px-4">
          <p className="eyebrow">طريقة الحجز</p>
          <h2 className="mt-3 text-3xl font-bold md:text-4xl">احجز في ثلاث خطوات</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {steps.map((s) => (
              <div key={s.n} className="rounded-3xl bg-white p-6">
                <span className="text-3xl font-bold text-gold">{s.n}</span>
                <h3 className="mt-3 text-lg font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm leading-7">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-20">
        <Faq items={faqs} title={t.faqTitle} />
      </section>

      <CtaBand locale="ar" />
    </>
  );
}
