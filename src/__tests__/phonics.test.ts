import { describe, it, expect } from 'vitest';
import {
  PHONICS_STAGES,
  PHONICS_QUIZ_KINDS,
  joinChunks,
  focusChunkOf,
  canBuildQuestion,
  buildQuestion,
  buildUnitRound,
  buildMixedQuiz,
  allPhonicsUnits,
  allPhonicsWords,
  type PhonicsQuizKind,
} from '@/lib/phonics';

const units = allPhonicsUnits();
const words = allPhonicsWords();

describe('自然拼读 2.0 内容护栏', () => {
  it('5 阶 / 20 课 / 每课 6 词 / 共 120 词', () => {
    expect(PHONICS_STAGES).toHaveLength(5);
    expect(units).toHaveLength(20);
    expect(words).toHaveLength(120);
    expect(units.every((u) => u.words.length === 6)).toBe(true);
  });

  it('全库没有重复词条', () => {
    const seen = new Set<string>();
    for (const w of words) {
      expect(seen.has(w.w), `重复词条 ${w.w}`).toBe(false);
      seen.add(w.w);
    }
  });

  it('音素块能还原单词，重点下标合法，词条为小写且带中文', () => {
    for (const w of words) {
      expect(joinChunks(w.chunks), `${w.w} 的音素块还原失败`).toBe(w.w);
      expect(w.focusIdx).toBeGreaterThanOrEqual(0);
      expect(w.focusIdx).toBeLessThan(w.chunks.length);
      expect(w.chunks.every((c) => c.trim().length > 0)).toBe(true);
      expect(w.w).toMatch(/^[a-z]+$/);
      expect(w.zh.length).toBeGreaterThan(0);
    }
  });

  it('每课至少 3 组最小对立对，且每组第一个词是本课词条', () => {
    for (const u of units) {
      expect(u.minimalPairs.length, `${u.id} 辨音对不足`).toBeGreaterThanOrEqual(3);
      const unitWordSet = new Set(u.words.map((w) => w.w));
      for (const [a, b] of u.minimalPairs) {
        expect(a).not.toBe(b);
        expect(a).toMatch(/^[a-z]+$/);
        expect(b).toMatch(/^[a-z]+$/);
        expect(unitWordSet.has(a), `${u.id} 的辨音对 ${a}/${b} 没锚定本课词`).toBe(true);
      }
    }
  });

  it('每课至少 2 个拼读短句，句子原样包含目标词', () => {
    for (const u of units) {
      expect(u.sentences.length, `${u.id} 短句不足`).toBeGreaterThanOrEqual(2);
      for (const s of u.sentences) {
        expect(new RegExp(`\\b${s.target}\\b`).test(s.text), `${u.id} 句子缺目标词 ${s.target}`).toBe(
          true,
        );
        expect(u.words.some((w) => w.w === s.target)).toBe(true);
        expect(s.zh.length).toBeGreaterThan(0);
      }
    }
  });
});

describe('自然拼读 2.0 题型生成器', () => {
  it('7 种题型常量齐全', () => {
    expect(PHONICS_QUIZ_KINDS).toHaveLength(7);
    expect(new Set(PHONICS_QUIZ_KINDS).size).toBe(7);
  });

  it('每一课每一轮都是 6 题、6 种互不重复的题型', () => {
    for (const u of units) {
      for (let r = 1; r <= 6; r += 1) {
        const qs = buildUnitRound(u, PHONICS_STAGES, `${u.id}:r${r}`);
        expect(qs, `${u.id} r${r}`).toHaveLength(6);
        expect(new Set(qs.map((q) => q.kind)).size, `${u.id} r${r} 题型重复`).toBe(6);
        for (const q of qs) {
          expect(q.answer.length).toBeGreaterThan(0);
          if (q.kind === 'spell_tiles') {
            expect(q.tiles).toBeDefined();
            const chars = (q.tiles ?? []).map((t) => t.ch);
            for (const ch of q.answer) {
              const idx = chars.indexOf(ch);
              expect(idx, `${q.id} 字母块缺 ${ch}`).toBeGreaterThanOrEqual(0);
              chars.splice(idx, 1);
            }
          } else {
            expect(q.options, `${q.id} 选项不含答案`).toContain(q.answer);
            expect(new Set(q.options).size, `${q.id} 选项重复`).toBe(q.options.length);
          }
        }
      }
    }
  });

  it('换 seed 能轮换出全部 7 种题型（以 short-a 为例）', () => {
    const seen = new Set<PhonicsQuizKind>();
    for (let r = 1; r <= 12; r += 1) {
      for (const q of buildUnitRound(units[0], PHONICS_STAGES, `${units[0].id}:r${r}`)) {
        seen.add(q.kind);
      }
    }
    expect(Array.from(seen).sort()).toEqual([...PHONICS_QUIZ_KINDS].sort());
  });

  it('补字母组合题：答案是重点音素块，4 个选项互不相同', () => {
    for (const u of units.slice(0, 6)) {
      const w = u.words[0];
      const q = buildQuestion('fill_grapheme', u, w, PHONICS_STAGES, 't');
      expect(q.answer).toBe(focusChunkOf(w));
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
    }
  });

  it('辨音二选一：只出本课锚定的最小对立对，答案是听到的那个词', () => {
    for (const u of units) {
      for (const w of u.words) {
        if (!canBuildQuestion('minimal_pair', u, w)) continue;
        const q = buildQuestion('minimal_pair', u, w, PHONICS_STAGES, 't');
        expect(q.options).toHaveLength(2);
        expect(q.options).toContain(q.answer);
        expect(q.autoSpeak).toBe(q.answer);
      }
    }
  });

  it('读句选词：前后文拼回原句，目标词是答案', () => {
    for (const u of units) {
      const sentWord = u.words.find((w) => canBuildQuestion('sentence_cloze', u, w));
      expect(sentWord, `${u.id} 没有可出读句题的词`).toBeDefined();
      const q = buildQuestion('sentence_cloze', u, sentWord!, PHONICS_STAGES, 't');
      expect(q.sentence).toBeDefined();
      const full = `${q.sentence!.before}${q.answer}${q.sentence!.after}`;
      expect(u.sentences.some((s) => s.text === full)).toBe(true);
      expect(q.options).toContain(q.answer);
      expect(q.autoSpeak).toBeUndefined();
    }
  });

  it('找不同音：答案来自其他课，且每个选项都带音素高亮信息', () => {
    for (const u of units.filter((x) => x.oddSoundEligible !== false)) {
      const q = buildQuestion('odd_sound', u, u.words[0], PHONICS_STAGES, 't');
      expect(q.options).toHaveLength(3);
      expect(q.options).toContain(q.answer);
      expect(q.answer).not.toBe(u.words[0].w);
      for (const opt of q.options) {
        expect(q.optionChunks?.[opt]).toBeDefined();
      }
    }
  });

  it('混合闯关：8 题来自所学课，题目 id 唯一，相邻两题题型不重复', () => {
    const pool = units.slice(0, 4);
    const qs = buildMixedQuiz(pool, PHONICS_STAGES, 'mixed:r1', 8);
    expect(qs).toHaveLength(8);
    expect(new Set(qs.map((q) => q.id)).size).toBe(8);
    const poolIds = new Set(pool.map((u) => u.id));
    for (const q of qs) expect(poolIds.has(q.unitId)).toBe(true);
    for (let i = 1; i < qs.length; i += 1) {
      expect(qs[i].kind).not.toBe(qs[i - 1].kind);
    }
  });
});
