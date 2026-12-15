import { requireAdmin } from "@/lib/auth";
import { currencies } from "@/lib/quote";
import { getSettings } from "@/lib/tbms";
import { saveSettings } from "../tbms-actions";
import { btnPrimary, Card, inputCls, labelCls, Notice, PageHeader } from "../ui";
import ImageField from "../vehicles/[id]/ImageField";
import SignatureField from "./SignatureField";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireAdmin("settings");
  const sp = await searchParams;
  const s = await getSettings();
  const f = (name: keyof typeof s, label: string, opts: { type?: string; placeholder?: string; wide?: boolean; hint?: string } = {}) => (
    <label className={`${labelCls} ${opts.wide ? "sm:col-span-2" : ""}`}>
      {label}
      <input name={name} type={opts.type ?? "text"} step={opts.type === "number" ? "0.01" : undefined} defaultValue={String(s[name] ?? "")} placeholder={opts.placeholder} className={inputCls} />
      {opts.hint && <span className="mt-1 block font-normal text-ink/50">{opts.hint}</span>}
    </label>
  );

  return (
    <div className="max-w-4xl">
      <PageHeader title="Settings" subtitle="Company details and defaults used on every new quotation. Each quotation can still change them." />
      <div className="mb-4 space-y-3">
        {sp.saved && <Notice kind="success">Settings saved.</Notice>}
        {sp.error && <Notice kind="error">{sp.error}</Notice>}
      </div>
      <form action={saveSettings} className="space-y-6">
        <Card title="Company profile">
          <div className="grid gap-4 sm:grid-cols-2">
            {f("displayName", "Display name")}
            {f("legalName", "Legal name (if different)", { hint: "Only enter verified registration details." })}
            {f("tagline", "Tagline on documents")}
            {f("website", "Website")}
            {f("email", "Email", { type: "email" })}
            {f("whatsapp", "WhatsApp (with country code)")}
            {f("phone", "Phone")}
            {f("address", "Business address", { wide: true })}
            {f("crNumber", "Commercial registration no. (optional)")}
            {f("taxNumber", "VAT registration no. (optional)")}
          </div>
        </Card>

        <Card title="Branding">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <ImageField name="logo" defaultValue={s.logo} label="Logo" />
            </div>
            <label className={labelCls}>
              Main colour
              <input type="color" name="brandColor" defaultValue={s.brandColor} className="mt-1 block h-10 w-24 rounded-lg border border-black/10" />
            </label>
            <label className={labelCls}>
              Accent colour
              <input type="color" name="accentColor" defaultValue={s.accentColor} className="mt-1 block h-10 w-24 rounded-lg border border-black/10" />
            </label>
            {f("footerNote", "Footer message", { wide: true })}
          </div>
        </Card>

        <Card title="Signature & stamp on quotations">
          <p className="mb-4 text-sm text-ink/60">Shown under “For ${s.displayName}” on every quotation. Draw it by hand with the mouse or your finger, or upload a scan (PNG with transparent background looks best).</p>
          <div className="grid gap-6 sm:grid-cols-2">
            <SignatureField name="signature" label="Authorised signature" defaultValue={s.signature} />
            <SignatureField name="stamp" label="Company stamp (optional)" defaultValue={s.stamp} allowDraw={false} />
            {f("signatoryName", "Signed by (name)", { placeholder: "e.g. Fahad Irshad" })}
            {f("signatoryTitle", "Title", { placeholder: "e.g. Operations Manager" })}
          </div>
        </Card>

        <Card title="Quotation defaults">
          <div className="grid gap-4 sm:grid-cols-3">
            <label className={labelCls}>
              Default currency
              <select name="defaultCurrency" defaultValue={s.defaultCurrency} className={inputCls}>
                {currencies.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label className={labelCls}>
              Default language
              <select name="defaultLanguage" defaultValue={s.defaultLanguage} className={inputCls}>
                <option value="en">English</option>
                <option value="ar">Arabic</option>
              </select>
            </label>
            {f("validityDays", "Valid for (days)", { type: "number" })}
            {f("vatPercent", "VAT %", { type: "number", hint: "0 = no VAT line. Set 15 only if the company is VAT registered." })}
            {f("minMarginPercent", "Warn below profit margin %", { type: "number" })}
          </div>
          <label className="mt-4 flex items-start gap-3 rounded-xl bg-slate-50 p-3 text-sm text-navy">
            <input type="checkbox" name="autoDraft" defaultChecked={s.autoDraft} className="mt-1" />
            <span>
              <b>Automatic draft quotations.</b> Every booking request from the website becomes a draft quotation, filled with the customer, route, date and vehicle. The price is taken from the Pricing rate list when the route is there. Drafts are never sent to the customer until you approve and send them.
            </span>
          </label>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className={labelCls}>
              Included services (one per line)
              <textarea name="inclusions" rows={5} defaultValue={s.inclusions.join("\n")} className={inputCls} />
            </label>
            <label className={labelCls}>
              Not included (one per line)
              <textarea name="exclusions" rows={5} defaultValue={s.exclusions.join("\n")} className={inputCls} />
            </label>
            <label className={`${labelCls} sm:col-span-2`}>
              Terms &amp; conditions (one per line)
              <textarea name="terms" rows={5} defaultValue={s.terms.join("\n")} className={inputCls} />
            </label>
            <label className={labelCls}>
              Included services — Arabic quotations
              <textarea name="inclusionsAr" rows={5} dir="rtl" defaultValue={s.inclusionsAr.join("\n")} className={inputCls} />
            </label>
            <label className={labelCls}>
              Not included — Arabic quotations
              <textarea name="exclusionsAr" rows={5} dir="rtl" defaultValue={s.exclusionsAr.join("\n")} className={inputCls} />
            </label>
            <label className={`${labelCls} sm:col-span-2`}>
              Terms &amp; conditions — Arabic quotations
              <textarea name="termsAr" rows={5} dir="rtl" defaultValue={s.termsAr.join("\n")} className={inputCls} />
            </label>
            <label className={`${labelCls} sm:col-span-2`}>
              Payment terms (optional)
              <input name="paymentTerms" defaultValue={s.paymentTerms} className={inputCls} placeholder="e.g. Payment in cash or bank transfer to the driver on the day of travel." />
            </label>
          </div>
        </Card>

        <Card title="Invoices">
          <div className="grid gap-4 sm:grid-cols-2">
            {f("invoiceDueDays", "Payment due after (days)", { type: "number", hint: "Due date on a new invoice = issue date + these days. 0 = due on receipt." })}
            <label className={`${labelCls} sm:col-span-2`}>
              Bank / payment details (shown on every invoice)
              <textarea name="bankDetails" rows={4} defaultValue={s.bankDetails} className={inputCls} placeholder={"Bank: …\nAccount name: …\nIBAN: SA…"} />
            </label>
          </div>
        </Card>

        <div className="sticky bottom-0 -mx-4 bg-slate-50/95 px-4 py-3 backdrop-blur sm:mx-0">
          <button className={btnPrimary}>Save settings</button>
        </div>
      </form>
    </div>
  );
}
