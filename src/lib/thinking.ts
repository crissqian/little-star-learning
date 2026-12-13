/**
 * 「想一想」——每周 2 道没有标准答案的开放题（2026-12-13 家长新增）
 *
 * 为什么要单独做一块，而不是在数学里加两道题：
 *   1) 数学 Tab 里的每一道题都有唯一正确答案，她习惯「先看选项再倒推」；
 *      开放题没有选项、没有答案，逼她用嘴或笔说清楚「我猜……因为……」。
 *   2) 单价必须高。基础题单价 2 星、口算 1 星、第 27 题起 0 星；
 *      这里一道 12 星 ≈ 6 道应用题 ≈ 20 道口算。她自己会算账，
 *      不用大人劝，自然会把时间挪到贵的那一类。
 *   3) 稀缺。一周只有 2 道，写完就没了，不会变成新的刷题场。
 *
 * 给星口径：
 *   提交（真的写出自己的想法，≥10 字）即 12 星，**不要求答对**。
 *   家长在家长中心点「想得妙」再 +3，一周最多 6 星。
 *   独立第四池：不进学习 420，也不进副业 100。
 */
import type { AppState, ThinkingRecord } from '@/types';
import { genId } from '@/lib/defaultState';
import { weekLabel } from '@/lib/defaultState';
import {
  THINKING_PER_WEEK,
  THINKING_STAR_REWARD,
  THINKING_PARENT_BONUS,
  WEEKLY_THINKING_STAR_CAP,
  WEEKLY_THINKING_BONUS_CAP,
} from '@/lib/economy';

/** 提交时至少写这么多字（去掉空格），否则「一个字」也能拿 12 星 */
export const THINKING_MIN_CHARS = 10;

export interface ThinkingQuestion {
  id: string;
  /** 卡片标题 */
  title: string;
  /** 题目正文 */
  prompt: string;
  /** 大人偷看用的小提示：怎么带她往下想 */
  hint: string;
}

/**
 * 题目池：全部「没有标准答案」，也不需要超纲知识，
 * 二年级能听懂、能说出一个猜想，就算回答。
 */
export const THINKING_QUESTIONS: ThinkingQuestion[] = [
  {
    id: 'q1',
    title: '数有尽头吗？',
    prompt: '1、2、3、4……一直数下去，会不会有一个「最大的数」，数到它就没有了？为什么？',
    hint: '可以问她：如果我说有一个最大的数，你能不能在它上面再加 1？',
  },
  {
    id: 'q2',
    title: '正方形能切成几块？',
    prompt: '一个正方形，剪成一样大的小三角形，最多你能剪出几种不同的剪法？',
    hint: '让她先画，再数；答案不唯一，能说出「为什么这些一样大」就够了。',
  },
  {
    id: 'q3',
    title: '1 加到 100',
    prompt: '1+2+3+……一直加到 100，除了一个一个加，还有没有更快的办法？说说你的招。',
    hint: '提示「首尾配对」：1+100、2+99……但不要求她一定想到。',
  },
  {
    id: 'q4',
    title: '为什么不能除以 0？',
    prompt: '12 个苹果平均分给 0 个人，每人分几个？为什么大人说「不能除以 0」？',
    hint: '让她用「分东西」和「乘法倒推」两种说法解释，能说出一种就算想过。',
  },
  {
    id: 'q5',
    title: '圆和方谁铺得满地？',
    prompt: '如果要用瓷砖铺满地面，正方形可以，圆形好像不行。为什么？那还有什么形状可以？',
    hint: '拿硬币在桌上摆一摆，比画图更直观。',
  },
  {
    id: 'q6',
    title: '对折 30 次有多高？',
    prompt: '一张纸对折 1 次变 2 层，对折 30 次有多少层？你猜它会有多厚？',
    hint: '重点不是算对，是让她感到「翻倍很吓人」，可以和楼房比一比。',
  },
  {
    id: 'q7',
    title: '先涨 10% 再降 10%',
    prompt: '一双鞋 100 元，先涨价 10%，再降价 10%，现在还是 100 元吗？为什么？',
    hint: '这是她自己零花钱会碰到的事，先猜再算。',
  },
  {
    id: 'q8',
    title: '握手要握几次？',
    prompt: '6 个人，每两个人都要握一次手，一共握几次？你是怎么数的？',
    hint: '让她用画点连线的方式数，重点在「不重复不漏」。',
  },
  {
    id: 'q9',
    title: '除以 0.5 会变大？',
    prompt: '一个数除以 0.5，结果会比原来大还是小？为什么「除以一个小数」反而变大？',
    hint: '用「8 块饼干，每半块一份，能分几份」来讲。',
  },
  {
    id: 'q10',
    title: '没有 0 的世界',
    prompt: '如果世界上从来没有「0」这个数字，生活会有什么麻烦？举两个例子。',
    hint: '从电梯楼层、体温计、钱包余额这些地方想。',
  },
  {
    id: 'q11',
    title: '一年为什么多一天？',
    prompt: '为什么差不多每 4 年，二月会多出一天？这一天是从哪里来的？',
    hint: '用「地球转一圈不是正好 365 天」来解释，允许她说不完整。',
  },
  {
    id: 'q12',
    title: '三角形有脾气',
    prompt: '为什么做风筝、搭架子都要用三角形，而不用四边形？你猜三角形有什么「脾气」？',
    hint: '用吸管和皮筋搭一个四边形推一推，再看三角形。',
  },
];

function weekNumber(week: string): number {
  const m = /W(\d+)/.exec(week);
  return m ? Number(m[1]) : 0;
}

/** 本周的两道题（按周轮换，同一周内固定不变） */
export function weeklyThinkingQuestions(week = weekLabel()): ThinkingQuestion[] {
  const n = THINKING_QUESTIONS.length;
  if (n === 0) return [];
  const start = (weekNumber(week) * THINKING_PER_WEEK) % n;
  return Array.from({ length: THINKING_PER_WEEK }, (_, i) => THINKING_QUESTIONS[(start + i) % n]);
}

export function thinkingThisWeek(state: AppState, week = weekLabel()): ThinkingRecord[] {
  return (state.thinkingLog ?? []).filter((r) => r.week === week);
}

/** 本周「想一想」已经到账多少星（含家长追加） */
export function weekThinkingStars(state: AppState, week = weekLabel()): number {
  return thinkingThisWeek(state, week).reduce((sum, r) => sum + r.stars + (r.bonus ?? 0), 0);
}

export function thinkingSubmitted(state: AppState, questionId: string, week = weekLabel()): ThinkingRecord | undefined {
  return thinkingThisWeek(state, week).find((r) => r.questionId === questionId);
}

/** 本周还能不能领「想得妙」追加 */
export function thinkingBonusLeft(state: AppState, week = weekLabel()): number {
  const used = thinkingThisWeek(state, week).reduce((sum, r) => sum + (r.bonus ?? 0), 0);
  return Math.max(0, WEEKLY_THINKING_BONUS_CAP - used);
}

/**
 * 提交一个想法，返回实际到账的星。必须在 updateState 的 updater 内调用。
 * 同一个问题同一周只认一次；本周池满（24）就不再发。
 */
export function grantThinkingIdea(
  s: AppState,
  questionId: string,
  text: string,
  date = '',
): number {
  if (!Array.isArray(s.thinkingLog)) s.thinkingLog = [];
  const week = weekLabel(date ? new Date(`${date}T12:00:00Z`) : undefined);
  const clean = text.replace(/\s/g, '');
  if (clean.length < THINKING_MIN_CHARS) return 0;
  if (s.thinkingLog.some((r) => r.week === week && r.questionId === questionId)) return 0;

  const used = s.thinkingLog
    .filter((r) => r.week === week)
    .reduce((sum, r) => sum + r.stars + (r.bonus ?? 0), 0);
  const got = Math.max(0, Math.min(THINKING_STAR_REWARD, WEEKLY_THINKING_STAR_CAP - used));
  if (got <= 0) return 0;

  s.stars += got;
  s.thinkingLog.push({
    id: genId('think'),
    week,
    questionId,
    date: date || new Date().toISOString().slice(0, 10),
    text,
    stars: got,
    bonus: 0,
  });
  // 只留最近 12 周，避免云端 payload 变大
  if (s.thinkingLog.length > 60) s.thinkingLog = s.thinkingLog.slice(-60);
  return got;
}

/** 家长点「想得妙」，返回实际追加的星（一条只能加一次） */
export function grantThinkingBonus(s: AppState, recordId: string): number {
  const rec = (s.thinkingLog ?? []).find((r) => r.id === recordId);
  if (!rec) return 0;
  if ((rec.bonus ?? 0) > 0) return 0;
  const used = thinkingThisWeek(s, rec.week).reduce((sum, r) => sum + (r.bonus ?? 0), 0);
  const got = Math.max(0, Math.min(THINKING_PARENT_BONUS, WEEKLY_THINKING_BONUS_CAP - used));
  if (got <= 0) return 0;
  rec.bonus = got;
  s.stars += got;
  return got;
}
