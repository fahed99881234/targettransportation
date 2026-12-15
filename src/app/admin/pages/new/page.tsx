import { requireAdmin } from "@/lib/auth";
import PageEditor from "../PageEditor";

export default async function NewPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  await requireAdmin("pages");
  const { type } = await searchParams;
  return <PageEditor original={null} initialType={type === "post" ? "post" : "page"} />;
}
