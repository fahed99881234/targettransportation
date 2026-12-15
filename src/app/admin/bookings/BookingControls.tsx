"use client";

import { bookingStatuses, bookingStatusLabel } from "@/lib/dispatch";

/** Status dropdown that saves its form as soon as it changes. */
export function StatusSelect({ defaultValue }: { defaultValue: string }) {
  return (
    <select
      name="status"
      defaultValue={defaultValue}
      onChange={(e) => e.currentTarget.form?.requestSubmit()}
      className="mt-1 block rounded-lg border border-black/10 px-3 py-2 text-sm text-navy"
    >
      {bookingStatuses.map((s) => (
        <option key={s} value={s}>{bookingStatusLabel[s]}</option>
      ))}
    </select>
  );
}

/** Submit button that asks for confirmation first. */
export function ConfirmButton({ message, className, children }: { message: string; className?: string; children: React.ReactNode }) {
  return (
    <button
      className={className}
      onClick={(e) => {
        if (!confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
