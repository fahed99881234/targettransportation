import Footer from "./Footer";
import Header from "./Header";
import WhatsAppFloat from "./WhatsAppFloat";
import { getServices } from "@/lib/content";
import { arServices, arSlugs } from "@/lib/content-ar";
import type { Locale } from "@/lib/i18n";

/** Public website frame: header with Services menu, footer, WhatsApp button. */
export default async function SiteChrome({ children, locale = "en" }: { children: React.ReactNode; locale?: Locale }) {
  const services = locale === "ar" ? arServices() : await getServices();
  return (
    <>
      <Header services={services} locale={locale} arSlugs={arSlugs()} />
      <main className="flex-1">{children}</main>
      <Footer services={services} locale={locale} />
      <WhatsAppFloat locale={locale} />
    </>
  );
}
