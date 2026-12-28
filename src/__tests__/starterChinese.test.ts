import { describe, it, expect } from 'vitest';
import { STARTER_CHARS, STARTER_TOPICS } from '@/lib/starterChinese';

describe('starterChinese bank integrity', () => {
  it('has 60 unique characters covering all 6 topics with 10 each', () => {
    expect(STARTER_CHARS.length).toBe(60);
    const uniqueChars = new Set(STARTER_CHARS.map((c) => c.z));
    expect(uniqueChars.size).toBe(60);
    const uniqueIds = new Set(STARTER_CHARS.map((c) => c.id));
    expect(uniqueIds.size).toBe(60);

    for (const topic of STARTER_TOPICS) {
      const count = STARTER_CHARS.filter((c) => c.topic === topic.id).length;
      expect(count).toBe(10);
    }
  });

  it('every entry has pinyin, English meaning, visual cue, and everyday word', () => {
    for (const c of STARTER_CHARS) {
      expect(c.z.trim().length).toBe(1);
      expect(c.p.trim().length).toBeGreaterThan(0);
      expect(c.en.trim().length).toBeGreaterThan(0);
      expect(c.cue.trim().length).toBeGreaterThan(0);
      expect(c.word.trim().length).toBeGreaterThan(0);
      expect(c.wordPinyin.trim().length).toBeGreaterThan(0);
      expect(c.wordEn.trim().length).toBeGreaterThan(0);
    }
  });
});
