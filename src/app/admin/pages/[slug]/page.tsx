import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { rowToPage, type PageRow } from "@/lib/content";
import { adminDb } from "@/lib/supabase";
import PageEditor from "../PageEditor";

export default async function EditPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireAdmin("pages");
  const { slug } = await params;
  const { data } = await adminDb().from("pages").select("*").eq("slug", slug).maybeSingle();
  if (!data) notFound();
  return <PageEditor original={rowToPage(data as PageRow)} initialType={(data as PageRow).type} />;
}
