import { NextRequest, NextResponse } from "next/server";

const CATEGORY_COLORS: Record<string, { bg: string; accent: string }> = {
  Electronics: { bg: "#EFF6FF", accent: "#1D4ED8" },
  Fashion: { bg: "#FDF2F8", accent: "#BE185D" },
  Home: { bg: "#ECFDF5", accent: "#047857" },
  Groceries: { bg: "#FFFBEB", accent: "#B45309" },
};

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const title = escapeXml(searchParams.get("title") || "NextGen Product");
  const cat = searchParams.get("cat") || "Electronics";
  const brand = escapeXml(searchParams.get("brand") || "NextGen");

  const palette = CATEGORY_COLORS[cat] ?? { bg: "#FFF7ED", accent: "#EA580C" };

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360" viewBox="0 0 480 360">
  <rect width="480" height="360" fill="${palette.bg}" rx="16"/>
  <circle cx="240" cy="148" r="64" fill="#FFFFFF" opacity="0.9"/>
  <rect x="204" y="112" width="72" height="72" rx="14" fill="${palette.accent}" opacity="0.16"/>
  <text x="240" y="158" font-family="system-ui, -apple-system, sans-serif" font-size="28" font-weight="700" fill="${palette.accent}" text-anchor="middle">${brand.slice(0, 2).toUpperCase()}</text>
  <rect x="165" y="226" width="150" height="24" rx="12" fill="${palette.accent}" opacity="0.12"/>
  <text x="240" y="242" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="600" fill="${palette.accent}" text-anchor="middle">${brand}</text>
  <text x="240" y="282" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="700" fill="#0F172A" text-anchor="middle">${title}</text>
</svg>`;

  return new NextResponse(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
