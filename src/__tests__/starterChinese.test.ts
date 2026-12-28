import { describe, it, expect } from 'vitest';
import { STARTER_CHARS, STARTER_TOPICS } from '@/lib/starterChinese';
import { STARTER_STORIES } from '@/lib/starterReading';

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

  it('starter reading stories match all 6 topics and reference valid starter characters', () => {
    const starterSet = new Set(STARTER_CHARS.map((c) => c.z));
    expect(STARTER_STORIES.length).toBe(STARTER_TOPICS.length);
    for (const story of STARTER_STORIES) {
      expect(story.lines.length).toBeGreaterThanOrEqual(4);
      expect(story.focusChars.length).toBeGreaterThanOrEqual(8);
      for (const ch of story.focusChars) {
        expect(starterSet.has(ch)).toBe(true);
      }
      expect(story.quiz.options.some((o) => o.zh === story.quiz.answerZh)).toBe(true);
    }
  });
});
