import SiteChrome from "@/components/SiteChrome";

/** Arabic website (/ar/): right-to-left, Arabic font, Arabic header and footer. */
export default function ArabicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div lang="ar" dir="rtl" className="flex flex-1 flex-col">
      <SiteChrome locale="ar">{children}</SiteChrome>
    </div>
  );
}
