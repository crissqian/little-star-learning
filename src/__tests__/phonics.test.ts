import { describe, it, expect } from 'vitest';
import {
  PHONICS_STAGES,
  PHONICS_QUIZ_KINDS,
  SIGHT_WORDS,
  SIGHT_QUIZ_KINDS,
  joinChunks,
  focusChunkOf,
  canBuildQuestion,
  buildQuestion,
  buildUnitRound,
  buildMixedQuiz,
  buildSightRound,
  blankOutSentence,
  allPhonicsUnits,
  allPhonicsWords,
  isSameSoundUnit,
  type PhonicsQuizKind,
} from '@/lib/phonics';

const units = allPhonicsUnits();
const words = allPhonicsWords();
const stages = PHONICS_STAGES;

describe('自然拼读 3.0 内容护栏', () => {
  it('6 阶 / 25 课 / 280 词 / 每课 8–12 词', () => {
    expect(stages).toHaveLength(6);
    expect(units).toHaveLength(25);
    expect(words).toHaveLength(280);
    expect(units.every((u) => u.words.length >= 8 && u.words.length <= 12)).toBe(true);
    // 前 5 阶每课 12 词；第 6 阶每课 8 词
    expect(stages.slice(0, 5).every((s) => s.units.every((u) => u.words.length === 12))).toBe(true);
    expect(stages[5].units.every((u) => u.words.length === 8)).toBe(true);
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

  it('词汇不只停在 3–5 字母：至少有 30 个 6 字母以上的长词', () => {
    const longOnes = words.filter((w) => w.w.length >= 6);
    expect(longOnes.length).toBeGreaterThanOrEqual(30);
  });

  it('前 5 阶每课至少 3 组最小对立对，且每组第一个词是本课词条', () => {
    for (const u of stages.slice(0, 5).flatMap((s) => s.units)) {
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

  it('每一阶都有一篇 20–45 词的小故事，理解题答案在选项里', () => {
    for (const st of stages) {
      const story = st.story;
      expect(story, `${st.stageNum} 没有故事`).toBeDefined();
      const wc = story!.text.split(/\s+/).filter(Boolean).length;
      expect(wc, `${st.id} 故事长度 ${wc}`).toBeGreaterThanOrEqual(20);
      expect(wc, `${st.id} 故事长度 ${wc}`).toBeLessThanOrEqual(45);
      expect(story!.questions.length).toBeGreaterThanOrEqual(2);
      expect(story!.questions.length).toBeLessThanOrEqual(3);
      for (const q of story!.questions) {
        expect(q.options).toContain(q.answer);
        expect(new Set(q.options).size).toBe(q.options.length);
        expect(q.options.length).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('高频词 32 个、无重复、例句里都含该词', () => {
    expect(SIGHT_WORDS).toHaveLength(32);
    const seen = new Set<string>();
    for (const w of SIGHT_WORDS) {
      expect(seen.has(w.w), `高频词重复 ${w.w}`).toBe(false);
      seen.add(w.w);
      expect(w.w).toMatch(/^[a-z]+$/);
      expect(blankOutSentence(w.sentence, w.w), `${w.w} 的例句里没这个词`).not.toBeNull();
      expect(w.zh.length).toBeGreaterThan(0);
    }
  });
});

describe('自然拼读 3.0 题型生成器', () => {
  it('7 种题型常量齐全', () => {
    expect(PHONICS_QUIZ_KINDS).toHaveLength(7);
    expect(new Set(PHONICS_QUIZ_KINDS).size).toBe(7);
  });

  it('每一课每一轮都是 8 题，且相邻两题题型不同', () => {
    for (const u of units) {
      for (let r = 1; r <= 5; r += 1) {
        const qs = buildUnitRound(u, stages, `${u.id}:r${r}`);
        expect(qs, `${u.id} r${r}`).toHaveLength(8);
        for (let i = 1; i < qs.length; i += 1) {
          expect(qs[i].kind, `${u.id} r${r} 第 ${i} 题连着重题型`).not.toBe(qs[i - 1].kind);
        }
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
      for (const q of buildUnitRound(units[0], stages, `${units[0].id}:r${r}`)) {
        seen.add(q.kind);
      }
    }
    expect(Array.from(seen).sort()).toEqual([...PHONICS_QUIZ_KINDS].sort());
  });

  it('补字母组合题：答案是重点音素块，4 个选项互不相同（含第六阶干扰项不足的课）', () => {
    for (const u of units) {
      const w = u.words[0];
      const q = buildQuestion('fill_grapheme', u, w, stages, 't');
      expect(q.answer).toBe(focusChunkOf(w));
      expect(q.options, `${u.id} 选项数`).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
    }
  });

  it('辨音二选一：只出本课锚定的最小对立对，答案是听到的那个词', () => {
    for (const u of units) {
      for (const w of u.words) {
        if (!canBuildQuestion('minimal_pair', u, w)) continue;
        const q = buildQuestion('minimal_pair', u, w, stages, 't');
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
      const q = buildQuestion('sentence_cloze', u, sentWord!, stages, 't');
      expect(q.sentence).toBeDefined();
      const full = `${q.sentence!.before}${q.answer}${q.sentence!.after}`;
      expect(u.sentences.some((s) => s.text === full)).toBe(true);
      expect(q.options).toContain(q.answer);
      expect(q.autoSpeak).toBeUndefined();
    }
  });

  it('找不同音：答案来自其他课，且每个选项都带音素高亮信息', () => {
    for (const u of units.filter((x) => x.oddSoundEligible !== false)) {
      const q = buildQuestion('odd_sound', u, u.words[0], stages, 't');
      expect(q.options).toHaveLength(3);
      expect(q.options).toContain(q.answer);
      expect(q.answer).not.toBe(u.words[0].w);
      for (const opt of q.options) {
        expect(q.optionChunks?.[opt]).toBeDefined();
      }
    }
  });

  it('找不同音：跨 30 个 seed 不会抽到禁用课或同音课（如 a-e vs ai-ay、o-e vs oa-ow）', () => {
    const eligibleUnits = units.filter((x) => x.oddSoundEligible !== false);
    for (const u of eligibleUnits) {
      for (let s = 0; s < 30; s += 1) {
        const q = buildQuestion('odd_sound', u, u.words[s % u.words.length], stages, `same:${s}`);
        const answerUnit = units.find((cand) => cand.words.some((w) => w.w === q.answer));
        expect(answerUnit, `${u.id} 的答案 ${q.answer} 未找到所属单元`).toBeDefined();
        expect(answerUnit!.id, `${u.id} 的答案不该来自本课`).not.toBe(u.id);
        expect(
          answerUnit!.oddSoundEligible,
          `${u.id} 的找不同音不该抽到禁用课 ${answerUnit!.id}`,
        ).not.toBe(false);
        expect(
          isSameSoundUnit(u.id, answerUnit!.id),
          `${u.id} 的找不同音不该抽到同音课 ${answerUnit!.id}（${q.answer}）`,
        ).toBe(false);
      }
    }
  });

  it('最小对立对不包含同音词或同形异音词', () => {
    const forbiddenPairs = new Set(
      [
        ['sun', 'son'],
        ['read', 'red'],
        ['sea', 'see'],
        ['two', 'to'],
        ['one', 'won'],
        ['buy', 'by'],
        ['right', 'write'],
        ['hear', 'here'],
        ['meat', 'meet'],
        ['sail', 'sale'],
        ['tail', 'tale'],
        ['mail', 'male'],
        ['flower', 'flour'],
      ].map(([a, b]) => [a, b].sort().join('/')),
    );
    for (const u of units) {
      for (const [a, b] of u.minimalPairs) {
        const key = [a, b].sort().join('/');
        expect(forbiddenPairs.has(key), `${u.id} 存在同音/异音辨音对 ${a}/${b}`).toBe(false);
      }
    }
  });

  it('混合闯关：默认 10 题来自所学课，题目 id 唯一，相邻两题题型不重复', () => {
    const pool = units.slice(0, 4);
    const qs = buildMixedQuiz(pool, stages, 'mixed:r1');
    expect(qs).toHaveLength(10);
    expect(new Set(qs.map((q) => q.id)).size).toBe(10);
    const poolIds = new Set(pool.map((u) => u.id));
    for (const q of qs) expect(poolIds.has(q.unitId)).toBe(true);
    for (let i = 1; i < qs.length; i += 1) {
      expect(qs[i].kind).not.toBe(qs[i - 1].kind);
    }
  });
});

describe('高频词题型生成器', () => {
  it('3 种题型常量齐全', () => {
    expect(SIGHT_QUIZ_KINDS).toHaveLength(3);
  });

  it('每轮 6 题，三种题型轮流出现，选项含答案且不重复', () => {
    for (let r = 1; r <= 10; r += 1) {
      const qs = buildSightRound(`sight:r${r}`, 6);
      expect(qs).toHaveLength(6);
      expect(new Set(qs.map((q) => q.kind)).size).toBe(3);
      for (const q of qs) {
        expect(q.options).toContain(q.answer);
        expect(new Set(q.options).size).toBe(q.options.length);
        expect(q.answer.length).toBeGreaterThan(0);
      }
    }
  });

  it('读句填词：选项里不能出现句子中已有的高频词', () => {
    for (let r = 1; r <= 12; r += 1) {
      for (const q of buildSightRound(`sight:c${r}`, 6)) {
        if (q.kind !== 'cloze' || !q.sentence) continue;
        const full = `${q.sentence.before}${q.answer}${q.sentence.after}`;
        expect(full.toLowerCase()).toBe(q.word.sentence.toLowerCase());
        for (const opt of q.options) {
          if (opt === q.answer) continue;
          const appears = new RegExp(`\\b${opt}\\b`, 'i').test(full);
          expect(appears, `${q.id} 干扰项 ${opt} 也出现在句子里`).toBe(false);
        }
      }
    }
  });
});
