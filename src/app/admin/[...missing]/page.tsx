import { notFound } from "next/navigation";

// Unknown /admin/... URLs show the admin 404, not the website one.
export default function AdminMissing() {
  notFound();
}
