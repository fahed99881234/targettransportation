import type { Metadata, Viewport } from "next";
import { Inter, Poppins } from "next/font/google";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import WhatsAppFloat from "@/components/WhatsAppFloat";
import { site } from "@/lib/site";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const poppins = Poppins({ variable: "--font-poppins", subsets: ["latin"], weight: ["500", "600", "700", "800"] });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name} | Taxi Service Across Saudi Arabia`, template: `%s` },
  description:
    "Comfortable, safe and reliable taxi service across Saudi Arabia, Bahrain and Qatar with premium GMC vehicles and professional drivers. Book 24/7 on WhatsApp.",
  openGraph: { siteName: "targettransportation.co", locale: "en_US", type: "website" },
  twitter: { card: "summary_large_image" },
  verification: { google: "pdk8ZfQ9MQBqnaLAFCn0Gb1wrO6QZWWjlll6zJPOPp4" },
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
  areaServed: ["Saudi Arabia", "Bahrain", "Qatar"],
  address: {
    "@type": "PostalAddress",
    streetAddress: "22 St, Al Aqrabiyah",
    addressLocality: "Al Khobar",
    postalCode: "34445",
    addressCountry: "SA",
  },
  sameAs: [site.facebook, site.instagram],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${poppins.variable} antialiased`}>
      <body className="flex min-h-screen flex-col font-sans">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        <WhatsAppFloat />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(businessJsonLd) }} />
      </body>
    </html>
  );
}
