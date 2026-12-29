import type { BankWord } from '@/lib/bank';
import { shuffleWithSeed } from '@/lib/shuffle';

export type WordQuizKind = 'listen_pick_word' | 'word_pick_zh';

export interface WordQuizQuestion {
  target: BankWord;
  kind: WordQuizKind;
  options: string[];
  answer: string;
}

export function buildWordQuizQuestion(
  target: BankWord,
  allWords: BankWord[],
  kind: WordQuizKind,
  seed: string,
): WordQuizQuestion {
  const pool = shuffleWithSeed(allWords, `${seed}:pool:${target.w}`);
  const distractors: string[] = [];

  if (kind === 'listen_pick_word') {
    const usedWord = new Set<string>([target.w.toLowerCase()]);
    const usedZh = new Set<string>([target.zh]);
    for (const item of pool) {
      if (distractors.length >= 3) break;
      const lower = item.w.toLowerCase();
      if (!item.w || usedWord.has(lower) || usedZh.has(item.zh)) continue;
      usedWord.add(lower);
      usedZh.add(item.zh);
      distractors.push(item.w);
    }
    const options = shuffleWithSeed([target.w, ...distractors], `${seed}:opt:${target.w}`);
    return {
      target,
      kind,
      options,
      answer: target.w,
    };
  }

  const usedZh = new Set<string>([target.zh]);
  for (const item of pool) {
    if (distractors.length >= 3) break;
    if (!item.zh || usedZh.has(item.zh)) continue;
    usedZh.add(item.zh);
    distractors.push(item.zh);
  }
  const options = shuffleWithSeed([target.zh, ...distractors], `${seed}:opt:${target.w}`);
  return {
    target,
    kind,
    options,
    answer: target.zh,
  };
}
