import { dict, type Locale } from "@/lib/i18n";
import { waLink } from "@/lib/site";
import { WhatsAppIcon } from "./Icons";

export default function WhatsAppFloat({ locale = "en" }: { locale?: Locale }) {
  return (
    <a
      href={waLink()}
      target="_blank"
      rel="noopener"
      aria-label={dict[locale].whatsappChat}
      className="fixed bottom-5 end-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-xl transition hover:scale-110"
    >
      <WhatsAppIcon className="h-7 w-7" />
    </a>
  );
}
