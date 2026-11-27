// Edit distance (Levenshtein) for English scoring
export function levenshtein(a: string, b: string): number {
  const s1 = a.toLowerCase().trim().replace(/[.,!?;:'"]/g, '').replace(/\s+/g, ' ');
  const s2 = b.toLowerCase().trim().replace(/[.,!?;:'"]/g, '').replace(/\s+/g, ' ');
  if (s1.length === 0) return s2.length;
  if (s2.length === 0) return s1.length;

  const matrix: number[][] = [];
  for (let i = 0; i <= s2.length; i++) matrix[i] = [i];
  for (let j = 0; j <= s1.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= s2.length; i++) {
    for (let j = 1; j <= s1.length; j++) {
      const cost = s2[i - 1] === s1[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost,
      );
    }
  }

  return matrix[s2.length][s1.length];
}

export function scoreSpeech(spoken: string, target: string): number {
  const dist = levenshtein(spoken, target);
  const maxLen = Math.max(spoken.length, target.length);
  if (maxLen === 0) return 0;
  const similarity = 1 - dist / maxLen;
  return Math.round(similarity * 100);
}
