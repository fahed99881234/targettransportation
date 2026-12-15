import Footer from "./Footer";
import Header from "./Header";
import WhatsAppFloat from "./WhatsAppFloat";
import { getServices } from "@/lib/content";

/** Public website frame: header with Services menu, footer, WhatsApp button. */
export default async function SiteChrome({ children }: { children: React.ReactNode }) {
  const services = await getServices();
  return (
    <>
      <Header services={services} />
      <main className="flex-1">{children}</main>
      <Footer services={services} />
      <WhatsAppFloat />
    </>
  );
}
