/**
 * Calculates the Levenshtein distance between two strings.
 */
function levenshteinDistance(s1: string, s2: string): number {
  const m = s1.length;
  const n = s2.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (s1[i - 1] === s2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = Math.min(
          dp[i - 1][j] + 1,      // Deletion
          dp[i][j - 1] + 1,      // Insertion
          dp[i - 1][j - 1] + 1   // Substitution
        );
      }
    }
  }
  return dp[m][n];
}

/**
 * Fuzzy matches a query against a list of objects with a 'name' property.
 * Returns the best match if its score is above the threshold (0 to 1).
 */
export function fuzzyMatchStudent<T extends { name: string }>(
  query: string,
  students: T[],
  threshold = 0.45
): T | null {
  const q = query.toLowerCase().trim();
  if (!q) return null;

  let bestMatch: T | null = null;
  let bestScore = 0;

  for (const s of students) {
    const sName = s.name.toLowerCase().trim();

    // 1. Direct match gets maximum score
    if (sName === q) return s;

    // 2. Substring matching gets high scores
    if (sName.includes(q) || q.includes(sName)) {
      const score = Math.min(q.length, sName.length) / Math.max(q.length, sName.length);
      const boostedScore = score * 0.9; // boost substring matches
      if (boostedScore > bestScore) {
        bestScore = boostedScore;
        bestMatch = s;
      }
    }

    // 3. Levenshtein-based distance for phonetics/typos
    const distance = levenshteinDistance(q, sName);
    const score = 1 - distance / Math.max(q.length, sName.length);
    if (score > bestScore) {
      bestScore = score;
      bestMatch = s;
    }
  }

  return bestScore >= threshold ? bestMatch : null;
}
