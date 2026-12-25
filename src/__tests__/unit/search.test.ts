import { describe, expect, it } from "vitest";
import { levenshteinDistance, scoreProductMatch } from "@/lib/search";

describe("Smart Fuzzy Search (Unit)", () => {
  it("computes Levenshtein edit distance accurately", () => {
    expect(levenshteinDistance("", "abc")).toBe(3);
    expect(levenshteinDistance("xiaomi", "xiaomi")).toBe(0);
    expect(levenshteinDistance("xiomi", "xiaomi")).toBe(1);
    expect(levenshteinDistance("heaphone", "headphone")).toBe(1);
  });

  it("ranks exact product name matches higher than description-only matches", () => {
    const exact = scoreProductMatch("desk lamp", {
      product_name: "Xiaomi Smart Desk Lamp",
      brand: "Xiaomi",
      tags: "lighting,led",
      description: "Minimalist desk lamp",
      categoryName: "Home",
    });

    const descOnly = scoreProductMatch("desk lamp", {
      product_name: "USB-C Hub",
      brand: "Anker",
      tags: "usb",
      description: "Works great next to your desk lamp",
      categoryName: "Electronics",
    });

    expect(exact).toBeGreaterThan(descOnly);
  });

  it("handles typos via fuzzy matching for tokens >= 3 chars", () => {
    const fuzzyScore = scoreProductMatch("xiomi", {
      product_name: "Xiaomi Smart Band",
      brand: "Xiaomi",
      tags: "wearable",
      description: "Fitness tracker",
      categoryName: "Electronics",
    });
    expect(fuzzyScore).toBeGreaterThan(0);
  });

  it("returns 1 for empty query", () => {
    expect(
      scoreProductMatch("   ", {
        product_name: "Any",
        brand: null,
        tags: null,
        description: "Test",
        categoryName: "Home",
      })
    ).toBe(1);
  });
});
