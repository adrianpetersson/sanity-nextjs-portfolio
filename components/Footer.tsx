"use client";

import { useEffect, useState } from "react";

export default function Footer() {
  const [year, setYear] = useState(2026);

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  return (
    <footer className="mx-auto max-w-[720px] px-8 pb-12 max-[720px]:px-5">
      <div className="bg-border-default mb-6 h-px" />
      <div className="flex items-center justify-between">
        <span className="text-text-footer text-[11px]">
          Adrian Petersson &middot; {year}
        </span>
        <span className="text-text-footer text-[11px]">
          Built with Next.js + Sanity
        </span>
      </div>
    </footer>
  );
}
