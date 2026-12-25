"use client";

import Link from "next/link";

interface BrandLogoProps {
  href?: string;
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
}

export function BrandLogo({
  href = "/",
  size = "md",
  showTagline = false,
}: BrandLogoProps) {
  const iconSize = size === "sm" ? "h-8 w-8" : size === "lg" ? "h-11 w-11" : "h-9 w-9";
  const textSize =
    size === "sm" ? "text-base" : size === "lg" ? "text-2xl" : "text-lg";

  return (
    <Link href={href} className="group inline-flex items-center gap-2.5 focus:outline-none">
      <span
        className={`relative flex ${iconSize} shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 via-emerald-700 to-slate-900 shadow-sm ring-1 ring-emerald-500/20 transition-transform duration-200 group-hover:scale-105`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-5 w-5 text-white"
          aria-hidden="true"
        >
          <path
            d="M6 7h12l-1.2 11.2A2 2 0 0 1 14.81 20H9.19a2 2 0 0 1-1.99-1.8L6 7Z"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path
            d="M9 7V5.5a3 3 0 0 1 6 0V7"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          <path
            d="m9.7 13.3 1.6 1.6 3.2-3.3"
            stroke="#FB923C"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <div className="leading-tight">
        <span className={`block font-bold tracking-tight text-slate-900 ${textSize}`}>
          NextGen{" "}
          <span className="font-semibold text-emerald-700">E-Commerce</span>
        </span>
        {showTagline && (
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Verified Marketplace
          </span>
        )}
      </div>
    </Link>
  );
}
