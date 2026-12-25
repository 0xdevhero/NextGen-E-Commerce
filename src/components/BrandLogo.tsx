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
  const iconSize = size === "sm" ? "h-9 w-9" : size === "lg" ? "h-12 w-12" : "h-10 w-10";
  const textSize =
    size === "sm" ? "text-base" : size === "lg" ? "text-2xl" : "text-lg";

  return (
    <Link href={href} className="group inline-flex items-center gap-2.5 rounded-xl">
      <span
        className={`relative flex ${iconSize} shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-600 shadow-sm ring-1 ring-indigo-500/25 transition-all duration-300 group-hover:-rotate-2 group-hover:scale-105 group-hover:shadow-md`}
      >
        {/* Animated shimmer sweep */}
        <span
          aria-hidden="true"
          className="animate-logo-sheen pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/30 to-transparent"
        />

        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="relative z-10 h-5 w-5 text-white"
          aria-hidden="true"
        >
          <path
            d="M5.5 7.5h13l-1.1 10.5a2 2 0 0 1-2 1.8H8.6a2 2 0 0 1-2-1.8L5.5 7.5Z"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path
            d="M9 7.5V6a3 3 0 0 1 6 0v1.5"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          <path
            d="m9.5 13.2 1.7 1.7 3.3-3.4"
            stroke="#34D399"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="transition-transform duration-300 group-hover:scale-110"
          />
          <circle
            cx="17.5"
            cy="5.5"
            r="1.3"
            fill="#FDE047"
            className="animate-logo-sparkle"
          />
        </svg>
      </span>
      <div className="leading-tight">
        <span className={`block font-extrabold tracking-tight text-slate-900 ${textSize}`}>
          NextGen{" "}
          <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text font-bold text-transparent">
            E-Commerce
          </span>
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
