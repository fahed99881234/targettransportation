import type { Metadata, Viewport } from "next";
import { Cairo, Inter, Poppins } from "next/font/google";
import { site } from "@/lib/site";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
// Arabic pages only (/ar/): not preloaded, so English pages never download it.
const cairo = Cairo({ variable: "--font-arabic", subsets: ["arabic"], weight: ["400", "600", "700"], preload: false });
const poppins = Poppins({ variable: "--font-poppins", subsets: ["latin"], weight: ["500", "600", "700", "800"] });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name} | Taxi Service Across Saudi Arabia`, template: `%s` },
  description:
    "Comfortable, safe and reliable taxi service across Saudi Arabia, Bahrain, Qatar, Kuwait and the UAE with premium GMC vehicles and professional drivers. Book 24/7 on WhatsApp.",
  openGraph: { siteName: "targettransportation.co", locale: "en_US", type: "website" },
  twitter: { card: "summary_large_image" },
  verification: {
    google: "pdk8ZfQ9MQBqnaLAFCn0Gb1wrO6QZWWjlll6zJPOPp4",
    other: { "msvalidate.01": "2CDE337BB99B8AB19B1BCE3BB61877B3" }, // Bing Webmaster Tools
  },
};

export const viewport: Viewport = { themeColor: "#0f172a" };

const businessJsonLd = {
  "@context": "https://schema.org",
  "@type": "TaxiService",
  name: site.name,
  url: site.url,
  logo: site.url + site.logo,
  image: site.url + site.logo,
  telephone: site.phone,
  email: site.email,
  areaServed: ["Saudi Arabia", "Bahrain", "Qatar", "Kuwait", "United Arab Emirates", "Oman"],
  address: {
    "@type": "PostalAddress",
    streetAddress: "22 St, Al Aqrabiyah",
    addressLocality: "Al Khobar",
    postalCode: "34445",
    addressCountry: "SA",
  },
  openingHours: "Mo-Su 00:00-23:59",
  sameAs: [site.facebook, site.instagram],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${poppins.variable} ${cairo.variable} antialiased`}>
      <body className="flex min-h-screen flex-col font-sans">
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(businessJsonLd) }} />
      </body>
    </html>
  );
}
