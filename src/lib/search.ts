/**
 * Computes Levenshtein edit distance between two strings for typo-tolerant fuzzy search.
 */
export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[] = Array.from({ length: n + 1 }, (_, i) => i);

  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev;
      } else {
        dp[j] = 1 + Math.min(prev, dp[j], dp[j - 1]);
      }
      prev = temp;
    }
  }
  return dp[n];
}

/**
 * Scores a product against a search query using exact, prefix, tag, and fuzzy matching.
 */
export function scoreProductMatch(
  query: string,
  product: {
    product_name: string;
    brand: string | null;
    tags: string | null;
    description: string;
    categoryName: string;
  }
): number {
  const q = query.trim().toLowerCase();
  if (!q) return 1;

  const tokens = q.split(/\s+/).filter(Boolean);
  const name = product.product_name.toLowerCase();
  const brand = (product.brand ?? "").toLowerCase();
  const tags = (product.tags ?? "")
    .toLowerCase()
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  const category = product.categoryName.toLowerCase();
  const desc = product.description.toLowerCase();

  let totalScore = 0;

  // Full phrase boost
  if (name.includes(q)) totalScore += 60;
  if (brand === q) totalScore += 50;

  const searchableWords = [
    ...name.split(/\s+/),
    ...brand.split(/\s+/),
    ...tags,
    ...category.split(/\s+/),
  ].filter(Boolean);

  for (const token of tokens) {
    let tokenScore = 0;

    if (name.includes(token)) tokenScore = Math.max(tokenScore, 35);
    if (brand.includes(token)) tokenScore = Math.max(tokenScore, 30);
    if (tags.some((t) => t.includes(token))) tokenScore = Math.max(tokenScore, 28);
    if (category.includes(token)) tokenScore = Math.max(tokenScore, 20);
    if (desc.includes(token)) tokenScore = Math.max(tokenScore, 10);

    // Fuzzy tolerance for typos (only for tokens >= 3 chars)
    if (tokenScore === 0 && token.length >= 3) {
      const maxEdits = token.length <= 5 ? 1 : 2;
      for (const word of searchableWords) {
        if (Math.abs(word.length - token.length) <= maxEdits) {
          const dist = levenshteinDistance(token, word);
          if (dist <= maxEdits) {
            tokenScore = Math.max(tokenScore, 22 - dist * 6);
          }
        }
      }
    }

    totalScore += tokenScore;
  }

  return totalScore;
}
