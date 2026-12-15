"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { isAdminEmail, requireAdmin, staffRole } from "@/lib/auth";
import { CONTENT_TAG, reservedSlugs, type Faq } from "@/lib/content";
import { bookingStatuses } from "@/lib/dispatch";
import { regions } from "@/lib/site";
import { adminDb, authClient, hasSupabase } from "@/lib/supabase";

// ───────────── Login ─────────────

export async function signIn(_: string | null, form: FormData): Promise<string | null> {
  if (!hasSupabase) return "Supabase is not configured yet. Add the environment variables first.";
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const supabase = await authClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return "Wrong email or password.";
  if (!isAdminEmail(email) && !(await staffRole(email))) {
    await supabase.auth.signOut();
    return "This account is not allowed to use the admin panel.";
  }
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.nextLevel === "aal2" && aal.currentLevel !== "aal2") redirect("/admin/login/mfa/");
  redirect("/admin/");
}

export async function signOut() {
  if (hasSupabase) await (await authClient()).auth.signOut();
  redirect("/admin/login/");
}

// ───────────── Bookings ─────────────

const statuses: string[] = [...bookingStatuses];

export async function updateBooking(form: FormData) {
  await requireAdmin("bookings");
  const id = String(form.get("id") ?? "");
  const status = String(form.get("status") ?? "");
  const adminNotes = String(form.get("admin_notes") ?? "").slice(0, 2000);
  if (!id || !statuses.includes(status)) return;
  await adminDb().from("bookings").update({ status, admin_notes: adminNotes || null }).eq("id", id);
  revalidatePath("/admin/bookings/");
}

export async function deleteBooking(form: FormData) {
  await requireAdmin("bookings");
  const id = String(form.get("id") ?? "");
  if (id) await adminDb().from("bookings").delete().eq("id", id);
  revalidatePath("/admin/bookings/");
}

// ───────────── Pages ─────────────

export type PageInput = {
  slug: string;
  type: "page" | "post";
  navTitle: string;
  heroTitle: string;
  title: string;
  heroImage: string;
  seoTitle: string;
  seoDescription: string;
  ogImage: string;
  html: string;
  faqs: Faq[];
  region: string;
  menuOrder: number;
  published: boolean;
  date: string;
};

export type SaveResult = { ok: true; slug: string } | { ok: false; error: string };

function refreshSite() {
  revalidateTag(CONTENT_TAG, { expire: 0 });
  revalidatePath("/", "layout");
}

export async function savePage(originalSlug: string | null, p: PageInput): Promise<SaveResult> {
  await requireAdmin("pages");
  const slug = p.slug.trim().toLowerCase();
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return { ok: false, error: "URL slug may only use lowercase letters, numbers and dashes (e.g. riyadh-to-dammam-taxi)." };
  if (reservedSlugs.has(slug)) return { ok: false, error: `"${slug}" is reserved by the website. Choose another URL.` };
  if (!p.title.trim()) return { ok: false, error: "Title (H1) is required." };

  const row = {
    slug,
    type: p.type === "post" ? "post" : "page",
    nav_title: p.navTitle.trim(),
    hero_title: p.heroTitle.trim(),
    title: p.title.trim(),
    hero_image: p.heroImage.trim() || null,
    seo_title: p.seoTitle.trim() || p.title.trim(),
    seo_description: p.seoDescription.trim(),
    og_image: p.ogImage.trim() || p.heroImage.trim() || null,
    html: p.html,
    faqs: p.faqs.filter((f) => f.q.trim() && f.a.trim()).map((f) => ({ q: f.q.trim(), a: f.a.trim() })),
    region: p.type === "page" && (regions as string[]).includes(p.region) ? p.region : null,
    menu_order: Number.isFinite(p.menuOrder) ? Math.round(p.menuOrder) : 100,
    published: p.published,
    date: p.date ? new Date(p.date).toISOString() : new Date().toISOString(),
    modified: new Date().toISOString(),
  };

  const db = adminDb();
  if (originalSlug !== slug) {
    const { data: taken } = await db.from("pages").select("slug").eq("slug", slug).maybeSingle();
    if (taken) return { ok: false, error: `A page with the URL /${slug}/ already exists.` };
  }
  const { error } = originalSlug
    ? await db.from("pages").update(row).eq("slug", originalSlug)
    : await db.from("pages").insert(row);
  if (error) return { ok: false, error: error.message };

  refreshSite();
  return { ok: true, slug };
}

export async function deletePage(slug: string): Promise<SaveResult> {
  await requireAdmin("pages");
  const { error } = await adminDb().from("pages").delete().eq("slug", slug);
  if (error) return { ok: false, error: error.message };
  refreshSite();
  return { ok: true, slug };
}

// ───────────── Images ─────────────

export async function uploadImage(form: FormData): Promise<{ url?: string; error?: string }> {
  await requireAdmin();
  const file = form.get("file");
  if (!(file instanceof File) || !file.size) return { error: "No file selected." };
  if (!/^image\/(png|jpe?g|webp|gif|avif)$/.test(file.type)) return { error: "Only PNG, JPG, WEBP, GIF or AVIF images." };
  if (file.size > 5 * 1024 * 1024) return { error: "Image must be smaller than 5 MB." };

  const name = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-").replace(/^-+|-+$/g, "") || "image";
  const path = `uploads/${new Date().toISOString().slice(0, 7)}/${Date.now()}-${name}`;
  const storage = adminDb().storage.from("media");
  const { error } = await storage.upload(path, file, { contentType: file.type, cacheControl: "31536000" });
  if (error) return { error: error.message };
  return { url: storage.getPublicUrl(path).data.publicUrl };
}
