import Link from "next/link";

// Admin 404: plain, without the website header and footer.
export default function AdminNotFound() {
  return (
    <div className="mx-auto mt-16 max-w-sm text-center">
      <h1 className="text-2xl font-bold">Not found</h1>
      <p className="mt-3 text-sm text-ink/70">This admin page or item does not exist.</p>
      <Link href="/admin/bookings/" className="btn-navy mt-6 inline-block">Back to admin</Link>
    </div>
  );
}
