/* eslint-disable @next/next/no-img-element -- printable document: plain images print reliably */
// The customer-facing quotation (A4). Used for the live preview in the builder,
// the customer link (/q/…) and printing / saving as PDF.
// Never shows internal cost, profit, internal notes, vehicle plates or driver details.

import {
  money,
  optionTotals,
  tripTypes,
  vehicleArrangements,
  type CrossBorder,
  type Currency,
  type Journey,
  type TripType,
  type VehicleOption,
} from "@/lib/quote";

export type DocSettings = {
  displayName: string;
  legalName: string;
  tagline: string;
  logo: string;
  address: string;
  website: string;
  email: string;
  whatsapp: string;
  phone: string;
  taxNumber: string;
  crNumber: string;
  brandColor: string;
  accentColor: string;
  paymentTerms: string;
  footerNote: string;
};

export type DocData = {
  number: string;
  revision: number;
  issued: string; // YYYY-MM-DD or ISO
  validUntil: string;
  language: "en" | "ar";
  currency: Currency;
  tripType: TripType;
  journeyType: string;
  customer: { name: string; company: string; email: string; phone: string };
  journey: Journey;
  crossBorder: CrossBorder;
  options: VehicleOption[];
  vatPercent: number;
  inclusions: string[];
  exclusions: string[];
  terms: string[];
  customerNotes: string;
  acceptedOption?: string | null;
};

const L = {
  en: {
    quotation: "Quotation",
    services: "Private Transportation & Chauffeur Services",
    number: "Quotation no.",
    date: "Date",
    valid: "Valid until",
    revision: "Revision",
    customer: "Customer information",
    name: "Customer name",
    company: "Company",
    whatsapp: "WhatsApp",
    email: "Email",
    journey: "Journey information",
    pickup: "Pickup",
    destination: "Destination",
    pickupDate: "Pickup date",
    pickupTime: "Pickup time",
    returnDate: "Return",
    tripType: "Trip type",
    service: "Service",
    passengers: "Passengers",
    luggage: "Luggage",
    flight: "Flight",
    childSeats: "Child seats",
    stops: "Stops",
    requests: "Special requests",
    border: "Cross-border journey",
    borderPoint: "Border crossing",
    arrangement: "Vehicle arrangement",
    meeting: "Border meeting point",
    duration: "Estimated duration",
    borderCharges: "Border charges",
    included: "Included",
    excluded: "Not included",
    documents: "Travel documents required",
    borderNote:
      "Passengers are responsible for their own passports, visas and immigration clearance. Waiting time at the border depends on the authorities and traffic and is outside our control.",
    vehicle: "Recommended vehicle",
    vehicles: "Vehicle options",
    recommended: "Recommended",
    accepted: "Accepted",
    upTo: (n: number) => `Up to ${n} passengers`,
    bags: (l: number, s: number) => `${l} large + ${s} small bags`,
    price: "Price summary",
    subtotal: "Subtotal",
    vat: (p: number) => `VAT ${p}%`,
    total: "Total quoted price",
    perTrip: "per trip",
    includedSvc: "Included services",
    excludedSvc: "Not included",
    notes: "Notes",
    payment: "Payment terms",
    terms: "Terms & conditions",
    thanks: "Thank you for your trust",
    vatNo: "VAT no.",
    crNo: "CR no.",
  },
  ar: {
    quotation: "عرض سعر",
    services: "خدمات النقل الخاص والسائق",
    number: "رقم العرض",
    date: "التاريخ",
    valid: "صالح حتى",
    revision: "النسخة",
    customer: "بيانات العميل",
    name: "اسم العميل",
    company: "الشركة",
    whatsapp: "واتساب",
    email: "البريد الإلكتروني",
    journey: "تفاصيل الرحلة",
    pickup: "مكان الانطلاق",
    destination: "الوجهة",
    pickupDate: "تاريخ الانطلاق",
    pickupTime: "وقت الانطلاق",
    returnDate: "العودة",
    tripType: "نوع الرحلة",
    service: "الخدمة",
    passengers: "عدد الركاب",
    luggage: "الأمتعة",
    flight: "رقم الرحلة الجوية",
    childSeats: "مقاعد الأطفال",
    stops: "التوقفات",
    requests: "طلبات خاصة",
    border: "رحلة عبر الحدود",
    borderPoint: "المنفذ الحدودي",
    arrangement: "ترتيب السيارة",
    meeting: "نقطة الالتقاء عند الحدود",
    duration: "المدة المتوقعة",
    borderCharges: "رسوم الحدود",
    included: "مشمولة",
    excluded: "غير مشمولة",
    documents: "وثائق السفر المطلوبة",
    borderNote: "الركاب مسؤولون عن جوازات السفر والتأشيرات وإجراءات الجوازات. مدة الانتظار عند الحدود تعتمد على الجهات المختصة والازدحام وهي خارج سيطرتنا.",
    vehicle: "السيارة المقترحة",
    vehicles: "خيارات السيارات",
    recommended: "موصى به",
    accepted: "مقبول",
    upTo: (n: number) => `حتى ${n} ركاب`,
    bags: (l: number, s: number) => `${l} حقائب كبيرة + ${s} صغيرة`,
    price: "ملخص السعر",
    subtotal: "المجموع الفرعي",
    vat: (p: number) => `ضريبة القيمة المضافة ${p}%`,
    total: "السعر الإجمالي",
    perTrip: "للرحلة",
    includedSvc: "الخدمات المشمولة",
    excludedSvc: "غير مشمول",
    notes: "ملاحظات",
    payment: "شروط الدفع",
    terms: "الشروط والأحكام",
    thanks: "شكراً لثقتكم",
    vatNo: "الرقم الضريبي",
    crNo: "السجل التجاري",
  },
};

const tripAr: Record<TripType, string> = { one_way: "ذهاب فقط", round_trip: "ذهاب وعودة", multi_city: "عدة مدن" };
const arrangementAr: Record<string, string> = {
  same: "نفس السيارة طوال الرحلة",
  switch: "تبديل السيارة عند الحدود",
  separate: "سيارة منفصلة في كل جانب من الحدود",
};

function fmtDay(d: string, lang: "en" | "ar") {
  if (!d) return "";
  const date = new Date(d.length === 10 ? d + "T12:00:00Z" : d);
  if (Number.isNaN(date.getTime())) return d;
  return date.toLocaleDateString(lang === "ar" ? "ar-SA-u-ca-gregory-nu-latn" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Riyadh" });
}

function fmtTime(t: string, lang: "en" | "ar") {
  if (!/^\d{2}:\d{2}$/.test(t)) return t;
  const [h, m] = t.split(":").map(Number);
  const pm = h >= 12;
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, "0")} ${lang === "ar" ? (pm ? "م" : "ص") : pm ? "PM" : "AM"}`;
}

export default function QuoteDocument({ data, settings }: { data: DocData; settings: DocSettings }) {
  const lang = data.language;
  const t = L[lang];
  const brand = settings.brandColor || "#0f172a";
  const accent = settings.accentColor || "#dca54a";
  const j = data.journey;
  const shown = data.options.filter((o) => o.showInPdf);
  const single = shown.length === 1;
  const place = (city: string, address: string, country: string) => [address, city, country].filter(Boolean).join(", ");
  let sec = 0;
  const num = () => String(++sec).padStart(2, "0");
  const wa = settings.whatsapp.replace(/[^\d]/g, "");
  const web = settings.website.replace(/^https?:\/\//, "");
  // Default English texts get their Arabic version on Arabic documents.
  const tagline = lang === "ar" && settings.tagline === "Your Journey, Our Priority." ? "رحلتك، أولويتنا." : settings.tagline;
  const footerNote = lang === "ar" && (!settings.footerNote || settings.footerNote === "Thank you for your trust.") ? t.thanks : settings.footerNote || t.thanks;

  const section = (title: string, children: React.ReactNode) => (
    <section className="qd-section mt-7">
      <h2 className="mb-3 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.18em]" style={{ color: brand }}>
        <span style={{ color: accent }}>{num()}</span>
        <span>{title}</span>
        <span className="h-px flex-1" style={{ background: accent, opacity: 0.4 }} />
      </h2>
      {children}
    </section>
  );

  const field = (label: string, value: React.ReactNode, wide?: boolean) =>
    value ? (
      <div key={label} className={wide ? "col-span-2" : ""}>
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
        <p className="mt-0.5 text-[13px] font-medium text-slate-900"><bdi>{value}</bdi></p>
      </div>
    ) : null;

  return (
    <article
      lang={lang}
      dir={lang === "ar" ? "rtl" : "ltr"}
      className="quote-doc mx-auto w-full max-w-[210mm] bg-white text-slate-800 shadow-sm print:shadow-none"
      style={lang === "ar" ? { fontFamily: "var(--font-arabic), sans-serif" } : undefined}
    >
      {/* Header */}
      <header className="px-8 pt-8 pb-6 text-white sm:px-10" style={{ background: brand }}>
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div>
            {settings.logo && (
              <div className="inline-block rounded-lg bg-white px-3 py-2">
                <img src={settings.logo} alt={settings.displayName} className="h-10 w-auto" />
              </div>
            )}
            <p className="mt-3 text-[11px] uppercase tracking-[0.2em] opacity-70">{t.services}</p>
          </div>
          <div className="text-end">
            <p className="text-3xl font-bold uppercase tracking-[0.12em]" style={{ color: accent }}>{t.quotation}</p>
            {tagline && <p className="mt-1 text-sm italic opacity-80"><bdi>{tagline}</bdi></p>}
          </div>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-4 border-t border-white/15 pt-4 text-sm sm:grid-cols-4">
          <div>
            <p className="text-[10px] uppercase tracking-wider opacity-60">{t.number}</p>
            <p className="font-mono font-semibold" dir="ltr">{data.number || "—"}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider opacity-60">{t.date}</p>
            <p className="font-semibold">{fmtDay(data.issued, lang)}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider opacity-60">{t.valid}</p>
            <p className="font-semibold">{fmtDay(data.validUntil, lang) || "—"}</p>
          </div>
          {data.revision > 0 && (
            <div>
              <p className="text-[10px] uppercase tracking-wider opacity-60">{t.revision}</p>
              <p className="font-semibold">{data.revision}</p>
            </div>
          )}
        </div>
      </header>

      <div className="px-8 pb-8 sm:px-10">
        {section(t.customer, <>
          <div className="grid grid-cols-2 gap-x-6 gap-y-3">
            {field(t.name, data.customer.name)}
            {field(t.company, data.customer.company)}
            {field(t.whatsapp, data.customer.phone && <span dir="ltr">{data.customer.phone}</span>)}
            {field(t.email, data.customer.email)}
          </div>
        </>)}

        {section(t.journey, <>
          <div className="grid grid-cols-2 gap-x-6 gap-y-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-3">
            {field(t.pickup, place(j.pickupCity, j.pickupAddress, j.pickupCountry))}
            {field(t.destination, place(j.destCity, j.destAddress, j.destCountry))}
            {field(t.tripType, lang === "ar" ? tripAr[data.tripType] : tripTypes[data.tripType])}
            {field(t.pickupDate, fmtDay(j.pickupDate, lang))}
            {field(t.pickupTime, j.pickupTime && fmtTime(j.pickupTime, lang))}
            {field(t.returnDate, [fmtDay(j.returnDate, lang), j.returnTime && fmtTime(j.returnTime, lang)].filter(Boolean).join(" · "))}
            {field(t.passengers, j.passengers ? String(j.passengers) : "")}
            {field(t.luggage, j.luggage ? String(j.luggage) : "")}
            {field(t.service, lang === "en" ? data.journeyType : "")}
            {field(t.flight, [j.flightNumber, j.flightArrival].filter(Boolean).join(" · "))}
            {field(t.childSeats, j.childSeats)}
            {field(t.stops, j.stops.join(" → "), true)}
            {field(t.requests, j.specialRequests, true)}
          </div>
        </>)}

        {data.crossBorder.enabled && section(t.border, <>
            <div className="grid grid-cols-2 gap-x-6 gap-y-3">
              {field(t.borderPoint, data.crossBorder.borderPoint)}
              {field(t.arrangement, data.crossBorder.arrangement && (lang === "ar" ? arrangementAr[data.crossBorder.arrangement] : vehicleArrangements[data.crossBorder.arrangement]))}
              {field(t.meeting, data.crossBorder.meetingPoint)}
              {field(t.duration, data.crossBorder.estimatedDuration)}
              {field(t.borderCharges, data.crossBorder.borderCharges && (data.crossBorder.borderCharges === "included" ? t.included : t.excluded))}
            </div>
            {data.crossBorder.documents.length > 0 && (
              <div className="mt-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{t.documents}</p>
                <ul className="mt-1 list-disc ps-5 text-[13px]">
                  {data.crossBorder.documents.map((d) => <li key={d}><bdi>{d}</bdi></li>)}
                </ul>
              </div>
            )}
            {data.crossBorder.disclaimer && <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-[11px] text-amber-900">{t.borderNote}</p>}
          </>)}

        {section(single ? t.vehicle : t.vehicles, <>
          <div className={single ? "" : "grid gap-4 sm:grid-cols-2"}>
            {shown.map((o) => {
              const tot = optionTotals(o, data.vatPercent);
              const isAccepted = data.acceptedOption === o.id;
              return (
                <div
                  key={o.id}
                  className="qd-option relative flex flex-col overflow-hidden rounded-xl border"
                  style={{ borderColor: o.recommended || isAccepted ? accent : "#e2e8f0", borderWidth: o.recommended || isAccepted ? 2 : 1 }}
                >
                  {(o.recommended || isAccepted) && (
                    <span className="absolute end-3 top-3 z-10 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider" style={{ background: accent, color: brand }}>
                      {isAccepted ? t.accepted : t.recommended}
                    </span>
                  )}
                  <div className={single ? "grid gap-0 sm:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]" : ""}>
                    {o.image ? (
                      <div className="flex items-center justify-center bg-slate-50 p-3">
                        <img src={o.image} alt={o.vehicleName} className="max-h-40 w-full object-contain" />
                      </div>
                    ) : null}
                    <div className="p-4">
                      <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: accent }}>{o.title}</p>
                      <p className="text-lg font-bold" style={{ color: brand }}>{o.vehicleName || o.category}</p>
                      {o.vehicleName && o.category && <p className="text-xs text-slate-500">{o.category}</p>}
                      <ul className="mt-2 space-y-0.5 text-[12px] text-slate-600">
                        {o.passengers > 0 && <li>• {t.upTo(o.passengers)}</li>}
                        {(o.largeBags > 0 || o.smallBags > 0) && <li>• {t.bags(o.largeBags, o.smallBags)}</li>}
                        {o.features.length > 0 && <li>• {o.features.join(" · ")}</li>}
                      </ul>
                      {o.description && <p className="mt-2 text-[12px] text-slate-600">{o.description}</p>}
                      {o.inclusions.length > 0 && (
                        <ul className="mt-2 space-y-0.5 text-[12px] text-slate-700">
                          {o.inclusions.map((x) => <li key={x}>✓ <bdi>{x}</bdi></li>)}
                        </ul>
                      )}
                    </div>
                  </div>
                  <div className="mt-auto border-t border-slate-100 bg-slate-50/70 p-4 text-[13px]">
                    {tot.lines.map((l) => (
                      <div key={l.id} className="flex justify-between gap-3 py-0.5">
                        <span className="text-slate-600">{l.label}{l.qty > 1 ? ` × ${l.qty}` : ""}</span>
                        <span className={l.signed < 0 ? "text-green-700" : ""} dir="ltr">{l.signed < 0 ? "− " : ""}{money(l.amount, data.currency, lang)}</span>
                      </div>
                    ))}
                    {(data.vatPercent > 0 || tot.lines.length > 1) && (
                      <div className="mt-1 flex justify-between gap-3 border-t border-slate-200 pt-1">
                        <span className="text-slate-600">{t.subtotal}</span>
                        <span dir="ltr">{money(tot.subtotal, data.currency, lang)}</span>
                      </div>
                    )}
                    {data.vatPercent > 0 && (
                      <div className="flex justify-between gap-3 py-0.5">
                        <span className="text-slate-600">{t.vat(data.vatPercent)}</span>
                        <span dir="ltr">{money(tot.vat, data.currency, lang)}</span>
                      </div>
                    )}
                    <div className="mt-2 flex items-end justify-between gap-3 rounded-lg px-3 py-2 text-white" style={{ background: brand }}>
                      <span className="text-[10px] font-semibold uppercase tracking-wider opacity-75">{t.total}</span>
                      <span className="text-xl font-bold" style={{ color: accent }} dir="ltr">{money(tot.total, data.currency, lang)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>)}

        {(data.inclusions.length > 0 || data.exclusions.length > 0) && section(t.includedSvc, <>
            <div className="grid gap-4 sm:grid-cols-2">
              {data.inclusions.length > 0 && (
                <ul className="space-y-1 text-[13px]">
                  {data.inclusions.map((x) => <li key={x}><span style={{ color: accent }}>✓</span> <bdi>{x}</bdi></li>)}
                </ul>
              )}
              {data.exclusions.length > 0 && (
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{t.excludedSvc}</p>
                  <ul className="mt-1 space-y-1 text-[13px] text-slate-600">
                    {data.exclusions.map((x) => <li key={x}>✕ <bdi>{x}</bdi></li>)}
                  </ul>
                </div>
              )}
            </div>
          </>)}

        {data.customerNotes && section(t.notes, <>
            <p className="text-[13px] whitespace-pre-line">{data.customerNotes}</p>
          </>)}

        {(data.terms.length > 0 || settings.paymentTerms) && section(t.terms, <>
            {settings.paymentTerms && <p className="mb-2 text-[12px]"><b>{t.payment}:</b> {settings.paymentTerms}</p>}
            <ol className="list-decimal space-y-1 ps-5 text-[12px] text-slate-600">
              {data.terms.map((x) => <li key={x}><bdi>{x}</bdi></li>)}
            </ol>
          </>)}

        <footer className="qd-section mt-8 rounded-xl px-6 py-5 text-center text-white" style={{ background: brand }}>
          <p className="text-sm font-bold uppercase tracking-[0.18em]" style={{ color: accent }}>{footerNote}</p>
          <p className="mt-2 text-[12px] opacity-85">
            {wa && <a href={`https://wa.me/${wa}`} className="underline-offset-2 hover:underline" dir="ltr">WhatsApp {settings.whatsapp}</a>}
            {settings.email && <> &nbsp;|&nbsp; <a href={`mailto:${settings.email}`}>{settings.email}</a></>}
            {web && <> &nbsp;|&nbsp; <a href={`https://${web}`}>{web}</a></>}
          </p>
          <p className="mt-1 text-[11px] opacity-60">
            {[settings.legalName || settings.displayName, settings.address, settings.crNumber && `${t.crNo} ${settings.crNumber}`, settings.taxNumber && `${t.vatNo} ${settings.taxNumber}`]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </footer>
      </div>
    </article>
  );
}
