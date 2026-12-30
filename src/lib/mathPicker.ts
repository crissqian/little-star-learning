import type { BankReading } from '@/lib/bank';
import { pickByPriority } from '@/lib/itemMemory';

export const BASE_WORD_CATS = ['两步应用', '逆向', '搭配', '时间与长度', '数感'] as const;
export type MathDifficultyMode = 'mixed' | 'advanced' | 'basic';

/** 是否属于「易错拔高 / 思维拉分」题（非早期 5 个基础分类，含三上衔接、静教院考点与私立易错题） */
export function isAdvancedMath(q: BankReading): boolean {
  return !(BASE_WORD_CATS as readonly string[]).includes(q.lv);
}

/** 按不同考点尽量分散抽取，同时遵守「新题 > 错题 > 练习中 > 已掌握」优先级 */
function pickDiverseByPriority(list: BankReading[], count: number): BankReading[] {
  if (count <= 0 || list.length === 0) return [];
  const prioritized = pickByPriority(list, (q) => `m:${q.id}`, list.length);
  const picked: BankReading[] = [];
  const seenCats = new Set<string>();

  for (const q of prioritized) {
    if (picked.length >= count) break;
    const catKey = (q.lv || '').split('·')[0];
    if (!seenCats.has(catKey)) {
      picked.push(q);
      seenCats.add(catKey);
    }
  }
  if (picked.length < count) {
    for (const q of prioritized) {
      if (picked.length >= count) break;
      if (!picked.includes(q)) picked.push(q);
    }
  }
  return picked.slice(0, count);
}

/**
 * 数学应用题一轮抽题器：
 * - advanced：纯刷易错拔高与思维拉分题（m73+）
 * - basic：保留 5 大基础分类各 1 题
 * - mixed（默认）：每轮 3 道易错拔高 + 2 道基础巩固，确保孩子既能打底又能练到高阶拉分题
 */
export function pickMathRound(
  pool: BankReading[],
  mode: MathDifficultyMode = 'mixed',
  roundSize = 5,
  customCats?: string[],
): BankReading[] {
  if (customCats && customCats.length > 0) {
    const byCat: Record<string, BankReading[]> = {};
    for (const q of pool) {
      const cat = q.lv || customCats[0];
      (byCat[cat] ?? (byCat[cat] = [])).push(q);
    }
    const picked: BankReading[] = [];
    for (const cat of customCats) {
      const list = byCat[cat];
      if (list?.length) picked.push(pickByPriority(list, (q) => `m:${q.id}`, 1)[0]);
    }
    const rest = pool.filter((q) => !picked.includes(q));
    if (picked.length < roundSize) {
      picked.push(...pickByPriority(rest, (q) => `m:${q.id}`, roundSize - picked.length));
    }
    return picked.filter(Boolean).slice(0, roundSize);
  }

  const advancedPool = pool.filter(isAdvancedMath);
  const basicPool = pool.filter((q) => !isAdvancedMath(q));

  if (mode === 'advanced') {
    const adv = pickDiverseByPriority(advancedPool, roundSize);
    if (adv.length >= roundSize) return adv;
    return [...adv, ...pickDiverseByPriority(basicPool, roundSize - adv.length)].slice(0, roundSize);
  }

  if (mode === 'basic') {
    const byCat: Record<string, BankReading[]> = {};
    for (const q of basicPool) {
      (byCat[q.lv] ?? (byCat[q.lv] = [])).push(q);
    }
    const picked: BankReading[] = [];
    for (const cat of BASE_WORD_CATS) {
      const list = byCat[cat];
      if (list?.length) picked.push(pickByPriority(list, (q) => `m:${q.id}`, 1)[0]);
    }
    if (picked.length < roundSize) {
      const rest = pool.filter((q) => !picked.includes(q));
      picked.push(...pickByPriority(rest, (q) => `m:${q.id}`, roundSize - picked.length));
    }
    return picked.filter(Boolean).slice(0, roundSize);
  }

  // mixed: 3 道易错拔高 + 2 道基础巩固（拔高优先排前面）
  const advTarget = Math.min(advancedPool.length, Math.ceil(roundSize * 0.6));
  const advPicked = pickDiverseByPriority(advancedPool, advTarget);
  const basicTarget = roundSize - advPicked.length;
  const basicPicked = pickDiverseByPriority(basicPool, basicTarget);
  const combined = [...advPicked, ...basicPicked];
  if (combined.length < roundSize) {
    const rest = pool.filter((q) => !combined.includes(q));
    combined.push(...pickByPriority(rest, (q) => `m:${q.id}`, roundSize - combined.length));
  }
  return combined.filter(Boolean).slice(0, roundSize);
}
