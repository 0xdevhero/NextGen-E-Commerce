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
    <Link href={href} className="group inline-flex items-center gap-2.5 rounded-xl">
      <span
        className={`relative flex ${iconSize} shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-600 shadow-sm ring-1 ring-indigo-500/20 transition-transform duration-200 group-hover:scale-105`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-4 w-4 text-white"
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
            d="m9.5 13 1.7 1.7 3.3-3.4"
            stroke="#34D399"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <div className="leading-tight">
        <span className={`block font-extrabold tracking-tight text-slate-900 ${textSize}`}>
          NextGen <span className="font-semibold text-indigo-600">E-Commerce</span>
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
