import Link from "next/link";
import SiteChrome from "@/components/SiteChrome";

export default function NotFound() {
  return (
    <SiteChrome>
      <section className="mx-auto max-w-2xl px-4 py-32 text-center">
        <p className="eyebrow">404</p>
        <h1 className="mt-3 text-4xl font-bold">Page not found</h1>
        <p className="mt-4">The page you are looking for has moved or no longer exists.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/" className="btn-gold">Go home</Link>
          <Link href="/services/" className="btn-navy">View services</Link>
        </div>
      </section>
    </SiteChrome>
  );
}
