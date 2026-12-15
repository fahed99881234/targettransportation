"use client";

import { useEffect } from "react";

// Helpers for the printable customer documents (quotation, invoice, receipt).

/** Sets the tab title, which browsers use as the file name for "Save as PDF". */
export function FileName({ name }: { name: string }) {
  useEffect(() => {
    document.title = name;
  }, [name]);
  return null;
}

export function PrintButton({ label, fileName }: { label: string; fileName: string }) {
  return (
    <button
      onClick={() => {
        document.title = fileName;
        window.print();
      }}
      className="rounded-lg bg-[#0f172a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1e293b]"
    >
      {label}
    </button>
  );
}

export function AutoPrint() {
  useEffect(() => {
    const t = setTimeout(() => window.print(), 600);
    return () => clearTimeout(t);
  }, []);
  return null;
}
