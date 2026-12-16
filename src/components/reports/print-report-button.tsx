"use client";

import { Printer } from "lucide-react";

export default function PrintReportButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="no-print inline-flex items-center gap-1.5 rounded-md border border-[#cfcbc0] bg-white px-3.5 py-2 text-xs font-medium text-[#14171a] hover:bg-[#f3f1ec]"
    >
      <Printer className="h-3.5 w-3.5" />
      Print / Save PDF
    </button>
  );
}
