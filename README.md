# Target Transportation — Next.js site

Next.js (App Router) + TypeScript + Tailwind CSS version of https://targettransportation.co,
migrated from WordPress/Elementor. All page URLs are the same as on WordPress (with trailing slash),
so existing Google rankings and links keep working.

## Run locally

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build (all pages are static)
npm start
```

## Where things are

| What | File |
| --- | --- |
| Phone, WhatsApp, email, address, social links | `src/lib/site.ts` |
| Service list and Services menu | `src/lib/site.ts` (`services`) |
| Homepage | `src/app/page.tsx` |
| About / Services / Contact / Blog pages | `src/app/about`, `services`, `contact`, `blog` |
| Service pages and blog posts (content) | `src/content/<slug>.json` |
| Template for service pages and posts | `src/app/[slug]/page.tsx` |
| Colors and article styles | `src/app/globals.css` |
| Redirects from old WordPress URLs | `next.config.ts` |
| Images (copied from WordPress) | `public/wp-content/uploads/` |

## Add a new service page

1. Create `src/content/<new-slug>.json` (copy an existing one and change `slug`, `title`,
   `heroTitle`, `heroImage`, `seo`, `html` and `faqs`).
2. Add `{ slug, name, region }` to `services` in `src/lib/site.ts` so it shows in the menu.
3. Put its images in `public/wp-content/uploads/...` (or any folder in `public/`).

The page, sitemap entry and SEO tags are generated automatically.

## Re-import from WordPress

While the WordPress site is still online, `../_wp/` contains the export scripts:

```bash
cd ../_wp
curl -o pages.json "https://targettransportation.co/wp-json/wp/v2/pages?per_page=100"
curl -o posts.json "https://targettransportation.co/wp-json/wp/v2/posts?per_page=100"
node convert.js ../web/src/content
node download.js _images.txt ../web/public
```

## Deploy (Vercel, recommended)

1. Push this `web` folder to a GitHub repository.
2. Import it at vercel.com → New Project (framework: Next.js, no settings needed).
3. In Vercel → Domains, add `targettransportation.co` and `www.targettransportation.co`,
   then change the DNS records at your domain registrar as Vercel shows.
4. In Google Search Console, submit `https://targettransportation.co/sitemap.xml`.
