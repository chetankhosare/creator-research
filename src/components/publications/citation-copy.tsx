"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CitationCopy({ citation }: { citation: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(citation);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-line bg-white px-3 text-[11px] font-medium text-navy-800 hover:bg-parchment"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? "Citation copied" : "Copy citation"}
    </button>
  );
}
