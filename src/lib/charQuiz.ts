import type { BankChar } from '@/lib/bank';
import { shuffleWithSeed } from '@/lib/shuffle';

export type CharQuizKind = 'listen_pick_char' | 'char_pick_pinyin';

export interface CharQuizQuestion {
  target: BankChar;
  kind: CharQuizKind;
  options: string[];
  answer: string;
  firstWord: string;
  speakPrompt: string;
}

export function firstWordOf(words: string, fallbackChar: string): string {
  const parts = words
    .split(/[、，,\s/；;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return parts[0] || fallbackChar;
}

export function buildCharQuizQuestion(
  target: BankChar,
  allChars: BankChar[],
  kind: CharQuizKind,
  seed: string,
): CharQuizQuestion {
  const firstWord = firstWordOf(target.w, target.z);
  const speakPrompt =
    firstWord !== target.z ? `${firstWord}的${target.z}` : target.z;

  const pool = shuffleWithSeed(allChars, `${seed}:pool:${target.z}`);
  const distractors: string[] = [];

  if (kind === 'listen_pick_char') {
    const usedPinyin = new Set<string>([target.p]);
    const usedChar = new Set<string>([target.z]);
    for (const c of pool) {
      if (distractors.length >= 3) break;
      if (usedChar.has(c.z) || usedPinyin.has(c.p)) continue;
      usedChar.add(c.z);
      usedPinyin.add(c.p);
      distractors.push(c.z);
    }
    const options = shuffleWithSeed([target.z, ...distractors], `${seed}:opt:${target.z}`);
    return {
      target,
      kind,
      options,
      answer: target.z,
      firstWord,
      speakPrompt,
    };
  }

  const usedPinyin = new Set<string>([target.p]);
  for (const c of pool) {
    if (distractors.length >= 3) break;
    if (!c.p || usedPinyin.has(c.p)) continue;
    usedPinyin.add(c.p);
    distractors.push(c.p);
  }
  const options = shuffleWithSeed([target.p, ...distractors], `${seed}:opt:${target.z}`);
  return {
    target,
    kind,
    options,
    answer: target.p,
    firstWord,
    speakPrompt,
  };
}
