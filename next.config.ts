import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep WordPress-style URLs (/about/, /dammam-to-bahrain-taxi/) so Google rankings carry over.
  trailingSlash: true,
  images: {
    // Images uploaded in the admin panel (Supabase Storage)
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" }],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    return [
      // The homepage was the "khobar-to-bahrain-taxi" page on WordPress.
      { source: "/khobar-to-bahrain-taxi/", destination: "/", permanent: true },
      // Empty WordPress drafts and archive pages.
      { source: "/our-staff/", destination: "/about/", permanent: true },
      { source: "/4077-2/", destination: "/", permanent: true },
      { source: "/4078-2/", destination: "/", permanent: true },
      { source: "/category/:path*", destination: "/blog/", permanent: true },
      { source: "/tag/:path*", destination: "/blog/", permanent: true },
      { source: "/author/:path*", destination: "/about/", permanent: true },
      { source: "/feed/", destination: "/blog/", permanent: true },
      // Old sitemap URLs submitted to Google Search Console.
      { source: "/sitemap_index.xml", destination: "/sitemap.xml", permanent: true },
      { source: "/wp-sitemap.xml", destination: "/sitemap.xml", permanent: true },
      { source: "/:name(page|post)-sitemap.xml", destination: "/sitemap.xml", permanent: true },
      { source: "/wp-admin/:path*", destination: "/", permanent: false },
      { source: "/wp-login.php", destination: "/", permanent: false },
    ];
  },
};

export default nextConfig;
