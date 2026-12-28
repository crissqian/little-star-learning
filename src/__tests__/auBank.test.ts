import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { AuBankData } from '@/lib/auBank';
import { trackSubjectLabel, trackNavLabel } from '@/lib/i18n';

const bankPath = resolve(__dirname, '../../public/bank_au_y3.json');
const bank = JSON.parse(readFileSync(bankPath, 'utf-8')) as AuBankData;

describe('Australia NAPLAN Year 3 题库完整性护栏', () => {
  it('题库四科题量达标且元信息为 en-AU', () => {
    expect(bank.meta.locale).toBe('en-AU');
    expect(bank.spelling.length).toBeGreaterThanOrEqual(30);
    expect(bank.grammar.length).toBeGreaterThanOrEqual(30);
    expect(bank.reading.length).toBeGreaterThanOrEqual(8);
    const totalReadingQs = bank.reading.reduce((acc, p) => acc + p.qs.length, 0);
    expect(totalReadingQs).toBeGreaterThanOrEqual(32);
    expect(bank.numeracy.length).toBeGreaterThanOrEqual(36);
    expect(bank.writing.length).toBeGreaterThanOrEqual(6);
  });

  it('所有题目 ID 唯一，且所有选择题答案都在选项中', () => {
    const ids = new Set<string>();
    const checkUnique = (id: string) => {
      expect(ids.has(id)).toBe(false);
      ids.add(id);
    };

    for (const s of bank.spelling) {
      checkUnique(s.id);
      expect(s.sentence).toContain(`[${s.wrong}]`);
      expect(s.o).toContain(s.a);
      expect(s.why.trim().length).toBeGreaterThan(5);
    }

    for (const g of bank.grammar) {
      checkUnique(g.id);
      expect(g.o).toContain(g.a);
      expect(g.why.trim().length).toBeGreaterThan(5);
    }

    for (const r of bank.reading) {
      checkUnique(r.id);
      expect(r.qs.length).toBeGreaterThanOrEqual(4);
      for (const q of r.qs) {
        expect(q.o).toContain(q.a);
        expect(q.why.trim().length).toBeGreaterThan(5);
      }
    }

    for (const n of bank.numeracy) {
      checkUnique(n.id);
      expect(n.gate.o).toContain(n.gate.a);
      expect(n.o).toContain(n.a);
      expect(n.why.trim().length).toBeGreaterThan(5);
    }

    for (const w of bank.writing) {
      checkUnique(w.id);
      expect(w.thinkAbout.length).toBeGreaterThanOrEqual(3);
      expect(w.rememberTo.length).toBeGreaterThanOrEqual(5);
      expect(w.modelEssay.paragraphs.length).toBeGreaterThanOrEqual(4);
    }
  });

  it('澳洲 NAPLAN Year 3 轨道下，所有栏目与标题符合澳洲官方习惯', () => {
    expect(trackSubjectLabel('en', 'au_naplan_y3', 'chinese')).toBe('Language Conventions');
    expect(trackSubjectLabel('en', 'au_naplan_y3', 'reading')).toBe('Reading');
    expect(trackSubjectLabel('en', 'au_naplan_y3', 'english')).toBe('Writing');
    expect(trackSubjectLabel('en', 'au_naplan_y3', 'math')).toBe('Numeracy');

    expect(trackNavLabel('en', 'au_naplan_y3', 'literacy', 'nav.literacy')).toBe('Language');
    expect(trackNavLabel('en', 'au_naplan_y3', 'math', 'nav.math')).toBe('Numeracy');

    // 国内二年级轨道不受影响
    expect(trackSubjectLabel('zh', 'cn_g2', 'math')).toBe('数学');
    expect(trackSubjectLabel('en', 'cn_g2', 'math')).toBe('Math');
  });
});
