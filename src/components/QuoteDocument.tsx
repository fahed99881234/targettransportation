/* eslint-disable @next/next/no-img-element -- printable document: plain images print reliably */
// The customer-facing quotation (A4), laid out like a formal business document:
// letterhead, document details, customer and trip tables, itemised price table
// per vehicle option, totals, terms and signature block.
// Used for the live preview in the builder, the customer link (/q/…) and print / Save as PDF.
// Never shows internal cost, profit, internal notes, vehicle plates or driver details.

import {
  currencyDecimals,
  lineKinds,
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
  signature?: string;
  stamp?: string;
  signatoryName?: string;
  signatoryTitle?: string;
  bankDetails?: string;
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
  /** Customer acceptance signed on the quotation link. */
  customerSignature?: string | null;
  signedName?: string | null;
  signedAt?: string | null;
};

const L = {
  en: {
    quotation: "Quotation",
    number: "Quotation No.",
    date: "Date",
    valid: "Valid until",
    revision: "Revision",
    preparedFor: "Prepared for",
    tripDetails: "Trip details",
    route: "Route",
    service: "Service",
    pickup: "Pickup",
    returnTrip: "Return",
    passengers: "Passengers",
    luggage: "Luggage",
    pax: (n: number) => `${n} ${n === 1 ? "passenger" : "passengers"}`,
    bagsN: (n: number) => `${n} ${n === 1 ? "bag" : "bags"}`,
    flight: "Flight",
    childSeats: "Child seats",
    stops: "Stops",
    requests: "Special requests",
    border: "Cross-border arrangements",
    borderPoint: "Border crossing",
    arrangement: "Vehicle arrangement",
    meeting: "Meeting point",
    duration: "Estimated duration",
    borderCharges: "Border charges",
    included: "Included in the price",
    excluded: "Not included in the price",
    documents: "Documents required",
    borderNote:
      "Passengers are responsible for their own passports, visas and immigration clearance. Waiting time at the border depends on the authorities and traffic.",
    price: "Price",
    option: "Option",
    chooseOne: "Please choose one of the options below.",
    recommended: "Recommended",
    accepted: "Accepted",
    seats: (n: number) => `up to ${n} passengers`,
    bags: (l: number, s: number) => `${l} large + ${s} small bags`,
    no: "#",
    description: "Description",
    qty: "Qty",
    rate: "Unit price",
    amount: "Amount",
    subtotal: "Subtotal",
    discount: "Discount",
    vat: (p: number) => `VAT (${p}%)`,
    total: "Total",
    includes: "The price includes",
    excludes: "The price does not include",
    notes: "Notes",
    payment: "Payment",
    terms: "Terms and conditions",
    acceptance: "Customer acceptance",
    forCompany: (c: string) => `For ${c}`,
    name: "Name",
    signature: "Signature",
    signDate: "Date",
    authorised: "Authorised signature",
    vatNo: "VAT No.",
    crNo: "CR No.",
  },
  ar: {
    quotation: "عرض سعر",
    number: "رقم العرض",
    date: "التاريخ",
    valid: "صالح حتى",
    revision: "النسخة",
    preparedFor: "مقدم إلى",
    tripDetails: "تفاصيل الرحلة",
    route: "المسار",
    service: "الخدمة",
    pickup: "موعد الانطلاق",
    returnTrip: "العودة",
    passengers: "الركاب",
    luggage: "الأمتعة",
    pax: (n: number) => `${n} راكب`,
    bagsN: (n: number) => `${n} حقيبة`,
    flight: "الرحلة الجوية",
    childSeats: "مقاعد الأطفال",
    stops: "التوقفات",
    requests: "طلبات خاصة",
    border: "ترتيبات عبور الحدود",
    borderPoint: "المنفذ الحدودي",
    arrangement: "ترتيب السيارة",
    meeting: "نقطة الالتقاء",
    duration: "المدة المتوقعة",
    borderCharges: "رسوم الحدود",
    included: "مشمولة في السعر",
    excluded: "غير مشمولة في السعر",
    documents: "الوثائق المطلوبة",
    borderNote: "الركاب مسؤولون عن جوازات السفر والتأشيرات وإجراءات الجوازات. مدة الانتظار عند الحدود تعتمد على الجهات المختصة والازدحام.",
    price: "السعر",
    option: "الخيار",
    chooseOne: "يرجى اختيار أحد الخيارات التالية.",
    recommended: "موصى به",
    accepted: "مقبول",
    seats: (n: number) => `حتى ${n} ركاب`,
    bags: (l: number, s: number) => `${l} حقائب كبيرة و${s} صغيرة`,
    no: "#",
    description: "البيان",
    qty: "الكمية",
    rate: "سعر الوحدة",
    amount: "المبلغ",
    subtotal: "المجموع الفرعي",
    discount: "الخصم",
    vat: (p: number) => `ضريبة القيمة المضافة (${p}%)`,
    total: "الإجمالي",
    includes: "يشمل السعر",
    excludes: "لا يشمل السعر",
    notes: "ملاحظات",
    payment: "الدفع",
    terms: "الشروط والأحكام",
    acceptance: "موافقة العميل",
    forCompany: (c: string) => `عن ${c}`,
    name: "الاسم",
    signature: "التوقيع",
    signDate: "التاريخ",
    authorised: "التوقيع المعتمد",
    vatNo: "الرقم الضريبي",
    crNo: "السجل التجاري",
  },
};

const lineKindsAr: Record<string, string> = {
  base: "أجرة الرحلة",
  return: "أجرة العودة",
  upgrade: "ترقية السيارة",
  stop: "توقف إضافي",
  waiting: "رسوم الانتظار",
  hours: "ساعات إضافية",
  child_seat: "مقعد طفل",
  luggage: "أمتعة إضافية",
  night: "رسوم ليلية",
  weekend: "رسوم نهاية الأسبوع",
  holiday: "رسوم العطلات",
  border: "رسوم الحدود",
  tolls: "رسوم الطرق",
  adjustment: "تعديل",
  discount: "خصم",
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
  return date.toLocaleDateString(lang === "ar" ? "ar-SA-u-ca-gregory-nu-latn" : "en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Riyadh" });
}

function fmtTime(t: string, lang: "en" | "ar") {
  if (!/^\d{2}:\d{2}$/.test(t)) return t;
  const [h, m] = t.split(":").map(Number);
  const pm = h >= 12;
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${lang === "ar" ? (pm ? "م" : "ص") : pm ? "PM" : "AM"}`;
}

/** 1,725.00 — always with the currency's decimals, like an accounting document. */
function num(minor: number, cur: Currency) {
  const d = currencyDecimals[cur] ?? 2;
  return (minor / 10 ** d).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
}

export default function QuoteDocument({ data, settings }: { data: DocData; settings: DocSettings }) {
  const lang = data.language;
  const ar = lang === "ar";
  const t = L[lang];
  const brand = settings.brandColor || "#0f172a";
  const accent = settings.accentColor || "#dca54a";
  const j = data.journey;
  const cb = data.crossBorder;
  const cur = data.currency;
  const shown = data.options.filter((o) => o.showInPdf);
  const company = settings.legalName || settings.displayName;
  const web = settings.website.replace(/^https?:\/\//, "");
  const tagline = ar && settings.tagline === "Your Journey, Our Priority." ? "رحلتك، أولويتنا." : settings.tagline;
  const footerNote = ar && (!settings.footerNote || settings.footerNote === "Thank you for your trust.") ? "شكراً لثقتكم." : settings.footerNote;

  // Untouched default line names are shown in the document language.
  const lineLabel = (label: string, kind: string) => (ar && label === lineKinds[kind as keyof typeof lineKinds] ? lineKindsAr[kind] ?? label : label);
  const arrow = ar ? " ← " : " → ";
  const place = (city: string, address: string, country: string) => [address, city, country].filter(Boolean).join(", ");
  const from = place(j.pickupCity, j.pickupAddress, j.pickupCountry);
  const to = place(j.destCity, j.destAddress, j.destCountry);
  const when = (d: string, tm: string) => [fmtDay(d, lang), tm && fmtTime(tm, lang)].filter(Boolean).join(ar ? " – " : " at ");

  const tripRows: [string, React.ReactNode][] = (
    [
      [t.route, <span key="r"><bdi>{from || "—"}</bdi>{arrow}<bdi>{to || "—"}</bdi></span>],
      [t.service, [ar ? tripAr[data.tripType] : tripTypes[data.tripType], ar ? "" : data.journeyType].filter(Boolean).join(" · ")],
      [t.pickup, when(j.pickupDate, j.pickupTime)],
      [t.returnTrip, data.tripType !== "one_way" ? when(j.returnDate, j.returnTime) : ""],
      [t.stops, j.stops.length ? <bdi key="s">{j.stops.join(arrow)}</bdi> : ""],
      [t.passengers, j.passengers ? `${t.pax(j.passengers)}${j.luggage ? " · " + t.bagsN(j.luggage) : ""}` : ""],
      [t.flight, [j.flightNumber, j.flightArrival].filter(Boolean).join(" · ")],
      [t.childSeats, j.childSeats],
      [t.requests, j.specialRequests],
    ] as [string, React.ReactNode][]
  ).filter(([, v]) => v);

  const borderRows: [string, React.ReactNode][] = cb.enabled
    ? (
        [
          [t.borderPoint, cb.borderPoint],
          [t.arrangement, cb.arrangement ? (ar ? arrangementAr[cb.arrangement] : vehicleArrangements[cb.arrangement]) : ""],
          [t.meeting, cb.meetingPoint],
          [t.duration, cb.estimatedDuration],
          [t.borderCharges, cb.borderCharges ? (cb.borderCharges === "included" ? t.included : t.excluded) : ""],
          [t.documents, cb.documents.join(" · ")],
        ] as [string, React.ReactNode][]
      ).filter(([, v]) => v)
    : [];

  const th = "px-3 py-2 text-[10.5px] font-semibold uppercase tracking-wide text-slate-500";
  const kv = (rows: [string, React.ReactNode][]) => (
    <table className="w-full text-[12px]">
      <tbody>
        {rows.map(([k, v]) => (
          <tr key={k} className="border-b border-slate-100 last:border-0 align-top">
            <td className="w-[34%] py-1.5 pe-3 text-slate-500">{k}</td>
            <td className="py-1.5 font-medium text-slate-900">
              <bdi>{v}</bdi>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
  const heading = (text: string) => (
    <h2 className="mb-2 border-b pb-1 text-[12.5px] font-bold" style={{ color: brand, borderColor: brand }}>
      {text}
    </h2>
  );

  return (
    <article
      lang={lang}
      dir={ar ? "rtl" : "ltr"}
      className="quote-doc mx-auto w-full max-w-[210mm] bg-white px-[12mm] py-[11mm] text-[12px] leading-relaxed text-slate-800 shadow-sm print:p-0 print:shadow-none"
      style={ar ? { fontFamily: "var(--font-arabic), sans-serif" } : undefined}
    >
      {/* Letterhead */}
      <header className="flex items-start justify-between gap-6">
        {settings.logo ? <img src={settings.logo} alt={settings.displayName} className="h-14 w-auto max-w-[45%] object-contain" /> : <p className="text-xl font-bold" style={{ color: brand }}>{settings.displayName}</p>}
        <div className="text-end text-[11px] leading-snug text-slate-600">
          <p className="text-[13.5px] font-bold" style={{ color: brand }}>{company}</p>
          {settings.address && <p><bdi>{settings.address}</bdi></p>}
          <p>
            {[settings.phone, settings.email, web].filter(Boolean).map((x, i) => (
              <span key={x}>
                {i > 0 && "  ·  "}
                <bdi>{x}</bdi>
              </span>
            ))}
          </p>
          {(settings.crNumber || settings.taxNumber) && (
            <p>{[settings.crNumber && `${t.crNo} ${settings.crNumber}`, settings.taxNumber && `${t.vatNo} ${settings.taxNumber}`].filter(Boolean).join("  ·  ")}</p>
          )}
        </div>
      </header>
      <div className="mt-4 h-[3px]" style={{ background: brand }} />
      <div className="mt-[2px] h-px" style={{ background: accent }} />

      {/* Title + document details */}
      <section className="qd-section mt-6 flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="text-[26px] font-bold leading-none tracking-tight" style={{ color: brand }}>{t.quotation}</h1>
          {tagline && <p className="mt-1.5 text-[11.5px] text-slate-500"><bdi>{tagline}</bdi></p>}
        </div>
        <table className="text-[11.5px]">
          <tbody>
            {(
              [
                [t.number, <span key="n" dir="ltr" className="font-semibold">{data.number || "—"}</span>],
                [t.date, fmtDay(data.issued, lang)],
                [t.valid, fmtDay(data.validUntil, lang) || "—"],
                ...(data.revision > 0 ? [[t.revision, String(data.revision)]] : []),
              ] as [string, React.ReactNode][]
            ).map(([k, v]) => (
              <tr key={k}>
                <td className="py-0.5 pe-6 text-slate-500">{k}</td>
                <td className="py-0.5 text-end font-medium text-slate-900">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Customer + trip */}
      <section className="qd-section mt-6 grid gap-6 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div>
          {heading(t.preparedFor)}
          <p className="text-[13px] font-bold text-slate-900"><bdi>{data.customer.name || "—"}</bdi></p>
          {data.customer.company && <p className="text-slate-700"><bdi>{data.customer.company}</bdi></p>}
          {data.customer.phone && <p className="text-slate-600" dir="ltr" style={{ textAlign: ar ? "right" : "left" }}>{data.customer.phone}</p>}
          {data.customer.email && <p className="text-slate-600">{data.customer.email}</p>}
        </div>
        <div>
          {heading(t.tripDetails)}
          {kv(tripRows)}
        </div>
      </section>

      {borderRows.length > 0 && (
        <section className="qd-section mt-5">
          {heading(t.border)}
          {kv(borderRows)}
          {cb.disclaimer && <p className="mt-1.5 text-[10.5px] italic text-slate-500">{t.borderNote}</p>}
        </section>
      )}

      {/* Prices */}
      <section className="mt-6">
        {heading(t.price)}
        {shown.length > 1 && <p className="mb-3 text-[11.5px] text-slate-600">{t.chooseOne}</p>}
        <div className="space-y-5">
          {shown.map((o, i) => {
            const tot = optionTotals(o, data.vatPercent);
            const isAccepted = data.acceptedOption === o.id;
            const tag = isAccepted ? t.accepted : o.recommended && shown.length > 1 ? t.recommended : "";
            const specs = [o.category, o.passengers ? t.seats(o.passengers) : "", o.largeBags || o.smallBags ? t.bags(o.largeBags, o.smallBags) : "", o.features.join(", ")].filter(Boolean);
            const charges = tot.lines.filter((l) => l.signed >= 0);
            const discounts = tot.lines.filter((l) => l.signed < 0);
            return (
              <div key={o.id} className="qd-option overflow-hidden rounded-md border" style={{ borderColor: tag ? accent : "#cbd5e1" }}>
                {/* Vehicle */}
                <div className="flex items-center gap-4 border-b border-slate-200 bg-slate-50 px-3 py-2.5">
                  {o.image && <img src={o.image} alt="" className="h-14 w-24 shrink-0 rounded bg-white object-contain" />}
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-bold text-slate-900">
                      {shown.length > 1 && <span style={{ color: brand }}>{t.option} {i + 1} · </span>}
                      <bdi>{o.vehicleName || o.title}</bdi>
                      {o.vehicleName && o.title && <span className="font-normal text-slate-500"> — <bdi>{o.title}</bdi></span>}
                    </p>
                    {specs.length > 0 && <p className="text-[11px] text-slate-600"><bdi>{specs.join(" · ")}</bdi></p>}
                    {o.description && <p className="text-[11px] text-slate-600"><bdi>{o.description}</bdi></p>}
                    {o.inclusions.length > 0 && <p className="text-[11px] text-slate-600"><bdi>{o.inclusions.join(" · ")}</bdi></p>}
                  </div>
                  {tag && (
                    <span className="shrink-0 rounded-sm px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide" style={{ background: accent, color: brand }}>
                      {tag}
                    </span>
                  )}
                </div>

                {/* Items */}
                <table className="w-full text-[11.5px]">
                  <thead className="border-b border-slate-200">
                    <tr>
                      <th className={`${th} w-8 text-start`}>{t.no}</th>
                      <th className={`${th} text-start`}>{t.description}</th>
                      <th className={`${th} w-12 text-center`}>{t.qty}</th>
                      <th className={`${th} w-28 text-end`}>{t.rate}</th>
                      <th className={`${th} w-28 text-end`}>{t.amount} ({cur})</th>
                    </tr>
                  </thead>
                  <tbody>
                    {charges.map((l, n) => {
                      const src = o.lines.find((x) => x.id === l.id);
                      const pct = src?.percent;
                      return (
                        <tr key={l.id} className="border-b border-slate-100">
                          <td className="px-3 py-1.5 text-slate-400">{n + 1}</td>
                          <td className="px-3 py-1.5 text-slate-800"><bdi>{lineLabel(l.label, l.kind)}</bdi>{pct ? ` (${pct}%)` : ""}</td>
                          <td className="px-3 py-1.5 text-center">{l.qty}</td>
                          <td className="px-3 py-1.5 text-end tabular-nums" dir="ltr">{num(l.qty > 1 ? Math.round(l.amount / l.qty) : l.amount, cur)}</td>
                          <td className="px-3 py-1.5 text-end tabular-nums" dir="ltr">{num(l.amount, cur)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {/* Totals */}
                <div className="flex justify-end px-3 py-2">
                  <table className="w-full max-w-[280px] text-[11.5px]">
                    <tbody>
                      {(discounts.length > 0 || data.vatPercent > 0) && (
                        <tr>
                          <td className="py-0.5 text-slate-500">{t.subtotal}</td>
                          <td className="py-0.5 text-end tabular-nums" dir="ltr">{num(tot.charges, cur)}</td>
                        </tr>
                      )}
                      {discounts.map((l) => {
                        const pct = o.lines.find((x) => x.id === l.id)?.percent;
                        return (
                          <tr key={l.id}>
                            <td className="py-0.5 text-slate-500"><bdi>{lineLabel(l.label, l.kind) || t.discount}</bdi>{pct ? ` (${pct}%)` : ""}</td>
                            <td className="py-0.5 text-end tabular-nums" dir="ltr">−{num(l.amount, cur)}</td>
                          </tr>
                        );
                      })}
                      {data.vatPercent > 0 && (
                        <tr>
                          <td className="py-0.5 text-slate-500">{t.vat(data.vatPercent)}</td>
                          <td className="py-0.5 text-end tabular-nums" dir="ltr">{num(tot.vat, cur)}</td>
                        </tr>
                      )}
                      <tr className="text-[13px] font-bold text-white" style={{ background: brand }}>
                        <td className="px-2 py-1.5">{t.total} ({cur})</td>
                        <td className="px-2 py-1.5 text-end tabular-nums" dir="ltr">{num(tot.total, cur)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Inclusions / exclusions */}
      {(data.inclusions.length > 0 || data.exclusions.length > 0) && (
        <section className="qd-section mt-6 grid gap-6 sm:grid-cols-2">
          {data.inclusions.length > 0 && (
            <div>
              {heading(t.includes)}
              <ul className="list-disc space-y-0.5 ps-4 text-[11.5px] text-slate-700">
                {data.inclusions.map((x) => <li key={x}><bdi>{x}</bdi></li>)}
              </ul>
            </div>
          )}
          {data.exclusions.length > 0 && (
            <div>
              {heading(t.excludes)}
              <ul className="list-disc space-y-0.5 ps-4 text-[11.5px] text-slate-700">
                {data.exclusions.map((x) => <li key={x}><bdi>{x}</bdi></li>)}
              </ul>
            </div>
          )}
        </section>
      )}

      {data.customerNotes && (
        <section className="qd-section mt-5">
          {heading(t.notes)}
          <p className="whitespace-pre-line text-[11.5px] text-slate-700"><bdi>{data.customerNotes}</bdi></p>
        </section>
      )}

      {(data.terms.length > 0 || settings.paymentTerms) && (
        <section className="qd-section mt-5">
          {heading(t.terms)}
          <ol className="list-decimal space-y-0.5 ps-4 text-[10.5px] text-slate-600">
            {settings.paymentTerms && <li><b>{t.payment}:</b> <bdi>{settings.paymentTerms}</bdi></li>}
            {data.terms.map((x) => <li key={x}><bdi>{x}</bdi></li>)}
          </ol>
        </section>
      )}

      {/* Signatures */}
      <section className="qd-section mt-8 grid grid-cols-2 gap-10 text-[11px]">
        <div>
          <p className="font-semibold text-slate-800">{t.acceptance}</p>
          {data.customerSignature ? (
            <>
              <div className="mt-2 flex h-16 items-end border-b border-slate-400">
                <img src={data.customerSignature} alt={t.signature} className="max-h-16 max-w-[70%] object-contain" />
              </div>
              <p className="mt-1 text-slate-700"><bdi>{data.signedName}</bdi></p>
              {data.signedAt && <p className="text-slate-500">{t.signDate}: {fmtDay(data.signedAt, lang)}</p>}
            </>
          ) : (
            [t.name, t.signature, t.signDate].map((k) => (
              <div key={k} className="mt-5 flex items-end gap-2">
                <span className="w-16 shrink-0 text-slate-500">{k}</span>
                <span className="flex-1 border-b border-slate-400" />
              </div>
            ))
          )}
        </div>
        <div>
          <p className="font-semibold text-slate-800"><bdi>{t.forCompany(company)}</bdi></p>
          <div className="relative mt-2 flex h-16 items-end border-b border-slate-400">
            {settings.stamp && <img src={settings.stamp} alt="" className="absolute end-0 bottom-[-14px] max-h-24 max-w-[45%] rotate-[-6deg] object-contain opacity-85" />}
            {settings.signature && <img src={settings.signature} alt={t.authorised} className="relative max-h-16 max-w-[65%] object-contain" />}
          </div>
          {settings.signatoryName ? (
            <p className="mt-1 text-slate-700"><bdi>{settings.signatoryName}</bdi>{settings.signatoryTitle && <span className="text-slate-500"> · <bdi>{settings.signatoryTitle}</bdi></span>}</p>
          ) : (
            <p className="mt-1 text-slate-500">{t.authorised}</p>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="qd-section mt-8 border-t border-slate-200 pt-2 text-center text-[10px] text-slate-500">
        {footerNote && <p className="font-medium text-slate-600"><bdi>{footerNote}</bdi></p>}
        <p dir="ltr">
          {[company, settings.whatsapp && `WhatsApp ${settings.whatsapp}`, settings.email, web].filter(Boolean).join("  |  ")}
        </p>
        <p dir="ltr">{data.number}{data.revision > 0 ? ` rev. ${data.revision}` : ""}</p>
      </footer>
    </article>
  );
}
