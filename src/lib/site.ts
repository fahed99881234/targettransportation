export const site = {
  name: "Target Transportation",
  url: "https://targettransportation.co",
  logo: "/wp-content/uploads/2025/10/log-T-3.png",
  phone: "+966502878792",
  phoneDisplay: "+966 50 287 8792",
  whatsapp: "966502878792",
  email: "info@targettransportation.co",
  address: "22 St, Al Aqrabiyah, Al Khobar 34445, Saudi Arabia",
  facebook: "https://www.facebook.com/targettransportationofficial/",
  instagram: "https://www.instagram.com/targettransportation.co/",
};

export const waLink = (text = "Hello, I want to book a taxi") =>
  `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`;

export type Region = "Bahrain & Qatar" | "Dammam & Khobar" | "Riyadh & Jubail" | "Jeddah, Makkah & Madinah";
export type ServiceLink = { slug: string; name: string; region: Region };

export const regions: Region[] = ["Bahrain & Qatar", "Dammam & Khobar", "Riyadh & Jubail", "Jeddah, Makkah & Madinah"];

/** URL of a service page. The Khobar to Bahrain page is the homepage, as on WordPress. */
export const serviceHref = (slug: string) => (slug === "khobar-to-bahrain-taxi" ? "/" : `/${slug}/`);

// Service pages, with the same URLs as the old WordPress site.
export const services: ServiceLink[] = [
  { slug: "khobar-to-bahrain-taxi", name: "Khobar to Bahrain Taxi", region: "Bahrain & Qatar" },
  { slug: "dammam-to-bahrain-taxi", name: "Dammam to Bahrain Taxi", region: "Bahrain & Qatar" },
  { slug: "taxi-dammam-to-bahrain", name: "Taxi Dammam to Bahrain", region: "Bahrain & Qatar" },
  { slug: "taxi-riyadh-to-bahrain", name: "Taxi Riyadh to Bahrain", region: "Bahrain & Qatar" },
  { slug: "bahrain-to-khobar-taxi", name: "Bahrain to Khobar Taxi", region: "Bahrain & Qatar" },
  { slug: "bahrain-to-dammam-taxi", name: "Bahrain to Dammam Taxi", region: "Bahrain & Qatar" },
  { slug: "bahrain-to-dammam-airport-taxi", name: "Bahrain to Dammam Airport Taxi", region: "Bahrain & Qatar" },
  { slug: "dammam-airport-to-bahrain-taxi", name: "Dammam Airport to Bahrain Taxi", region: "Bahrain & Qatar" },
  { slug: "riyadh-airport-to-bahrain-taxi", name: "Riyadh Airport to Bahrain Taxi", region: "Bahrain & Qatar" },
  { slug: "bahrain-airport-to-riyadh-taxi", name: "Bahrain Airport to Riyadh Taxi", region: "Bahrain & Qatar" },
  { slug: "bahrain-taxi-service", name: "Bahrain Taxi Service", region: "Bahrain & Qatar" },
  { slug: "taxi-qatar-to-riyadh", name: "Taxi Qatar to Riyadh", region: "Bahrain & Qatar" },
  { slug: "riyadh-to-qatar-taxi", name: "Riyadh to Qatar Taxi", region: "Bahrain & Qatar" },
  { slug: "qatar-taxi-service", name: "Qatar Taxi Service", region: "Bahrain & Qatar" },
  { slug: "dammam-taxi-service", name: "Dammam Taxi Service", region: "Dammam & Khobar" },
  { slug: "khobar-to-dammam-airport-taxi", name: "Khobar to Dammam Airport Taxi", region: "Dammam & Khobar" },
  { slug: "dammam-airport-to-khobar-taxi", name: "Dammam Airport to Khobar Taxi", region: "Dammam & Khobar" },
  { slug: "jubail-to-dammam-airport-taxi", name: "Jubail to Dammam Airport Taxi", region: "Dammam & Khobar" },
  { slug: "dammam-to-riyadh-taxi", name: "Dammam to Riyadh Taxi", region: "Riyadh & Jubail" },
  { slug: "khobar-to-riyadh-airport-private-taxi", name: "Khobar to Riyadh Airport Private Taxi", region: "Riyadh & Jubail" },
  { slug: "taxi-jubail-to-riyadh", name: "Taxi Jubail to Riyadh", region: "Riyadh & Jubail" },
  { slug: "riyadh-to-jubail-taxi", name: "Riyadh to Jubail Taxi", region: "Riyadh & Jubail" },
  { slug: "online-taxi-service-in-riyadh", name: "Online Taxi Service in Riyadh", region: "Riyadh & Jubail" },
  { slug: "24-7-private-transfers-in-jeddah", name: "24/7 Private Transfers in Jeddah", region: "Jeddah, Makkah & Madinah" },
  { slug: "taxi-from-makkah-to-jeddah-airport", name: "Taxi from Makkah to Jeddah Airport", region: "Jeddah, Makkah & Madinah" },
  { slug: "madinah-taxi-service", name: "Madinah Taxi Service", region: "Jeddah, Makkah & Madinah" },
];

export const mainNav = [
  { href: "/", label: "Home" },
  { href: "/about/", label: "About" },
  { href: "/services/", label: "Services" },
  { href: "/blog/", label: "Blog" },
  { href: "/contact/", label: "Contact Us" },
];

/** next/image can only optimize local and Supabase Storage images; others are shown as-is. */
export const canOptimize = (src: string) => src.startsWith("/") || /^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\//.test(src);
