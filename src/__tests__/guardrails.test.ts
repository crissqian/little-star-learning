import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  WEEKLY_TOTAL_STAR_CAP,
  WEEKLY_LEARNING_STAR_CAP,
  DAILY_LEARNING_STAR_CAP,
  DAILY_SUBJECT_STAR_CAPS,
  WEEKLY_SUBJECT_STAR_CAP,
  WEEKLY_SIDE_STAR_CAP,
  WEEKLY_PARENT_STAR_CAP,
  FAST_READ_SECONDS,
  REPEAT_SAME_DAY_STAR,
  STAR_VALUE_MAIN,
  STAR_VALUE_QUICK,
  QUICK_DAILY_PAID,
  DIMINISH_AFTER,
  STOP_AFTER,
  unitPriceFor,
  planAnswer,
  journalStarsForScore,
  DAILY_SLOT_STAR_CAPS,
  slotOf,
} from '@/lib/economy';
import {
  STUDIO_STAGES,
  STUDIO_PROMPTS,
  getPromptsByStage,
  evaluateStudioPerformance,
} from '@/lib/expressionStudio';
import {
  computeWeeklyRhythm,
  WEEKLY_REST_SHIELDS,
  WEEKLY_ACTIVE_GOAL,
} from '@/lib/rhythmShield';
import { SCIENCE_LABS } from '@/components/ScienceLabTab';
import { shuffleAuBankOptions, type AuBankData } from '@/lib/auBank';
import { shuffleWithSeed } from '@/lib/shuffle';
import { STARTER_STORIES } from '@/lib/starterReading';
import { buildCharQuizQuestion, firstWordOf } from '@/lib/charQuiz';
import { buildWordQuizQuestion } from '@/lib/wordQuiz';
import {
  ENGLISH_SPOT_FIX_ITEMS,
  shuffleSpotFixOptions,
  cleanSpotFixSentence,
} from '@/lib/englishSpotFix';
import { grantSideIncome, weekParentIncome } from '@/lib/sideIncome';
import { buildWeeklyReport } from '@/lib/weeklyReport';
import { isAdvancedMath, pickMathRound } from '@/lib/mathPicker';
import type { BankReading } from '@/lib/bank';
import type { AppState } from '@/types';

const ROOT = resolve(__dirname, '../..');

function readRepoFile(relPath: string): string {
  return readFileSync(resolve(ROOT, relPath), 'utf-8');
}

describe('L2 红线护栏：核心闸门与 Service Worker 不可被误改', () => {
  it('MathPage 保留 read -> gate -> answer 三段闸门机制', () => {
    const src = readRepoFile('src/pages/MathPage.tsx');
    expect(src).toContain("useState<'read' | 'gate' | 'answer'>('read')");
    expect(src).toContain("phase === 'gate' && gate");
    expect(src).toContain("if (opt === gate.a) setPhase('answer')");
  });

  it('ReadingPage 保留逐句读文闸门', () => {
    const src = readRepoFile('src/pages/ReadingPage.tsx');
    expect(src).toContain('逐句读文闸门');
  });

  it('sw.js 保留版本命名、相对路径与旧缓存清理逻辑', () => {
    const sw = readRepoFile('public/sw.js');
    expect(sw).toMatch(/const CACHE_NAME = 'star-island-v\d+';/);
    expect(sw).toContain("'./'");
    expect(sw).toContain("'./index.html'");
    expect(sw).toContain('self.skipWaiting()');
    expect(sw).toContain('self.clients.claim()');
    expect(sw).toContain('caches.delete(k)');
  });

  it('App.tsx 保留 20 分钟连续活跃护眼弹窗门槛', () => {
    const app = readRepoFile('src/App.tsx');
    expect(app).toContain('eyeCareModal');
    expect(app).toContain('20 * 60');
  });

  it('严禁接入第三方广告或追踪 SDK（COPPA / 儿童隐私合规）', () => {
    const html = readRepoFile('index.html');
    const forbidden = ['googletagmanager', 'google-analytics', 'gtag(', 'hm.baidu.com', 'clarity.ms', 'mixpanel', 'amplitude'];
    for (const token of forbidden) {
      expect(html.toLowerCase()).not.toContain(token);
    }
  });
});

describe('L2 经济与防刷模型确定性单测', () => {
  it('核心收入硬顶保持不变', () => {
    expect(WEEKLY_TOTAL_STAR_CAP).toBe(665);
    expect(WEEKLY_LEARNING_STAR_CAP).toBe(420);
    expect(DAILY_LEARNING_STAR_CAP).toBe(60);
    expect(DAILY_SUBJECT_STAR_CAPS.chinese).toBe(20);
    expect(WEEKLY_SUBJECT_STAR_CAP).toBe(120);
    expect(WEEKLY_SIDE_STAR_CAP).toBe(100);
    expect(WEEKLY_PARENT_STAR_CAP).toBe(100);
    expect(FAST_READ_SECONDS).toBe(3);
    expect(REPEAT_SAME_DAY_STAR).toBe(1);
  });

  it('单科刷题递减与归零护栏生效', () => {
    expect(unitPriceFor(0)).toBe(STAR_VALUE_MAIN);
    expect(unitPriceFor(DIMINISH_AFTER - 1)).toBe(STAR_VALUE_MAIN);
    expect(unitPriceFor(DIMINISH_AFTER)).toBe(1);
    expect(unitPriceFor(STOP_AFTER)).toBe(0);
  });

  it('planAnswer 严格受分科日额、总日额、周额和口算限量约束', () => {
    // 正常主科目首题得 2 星
    expect(
      planAnswer({
        subject: 'math',
        slowCorrectBefore: 0,
        quickPaidToday: 0,
        subjectStarsToday: 0,
        dayStarsToday: 0,
        weekStars: 0,
      }),
    ).toBe(STAR_VALUE_MAIN);

    // 口算超每日限量后给 0 星
    expect(
      planAnswer({
        subject: 'math',
        quick: true,
        slowCorrectBefore: 0,
        quickPaidToday: QUICK_DAILY_PAID,
        subjectStarsToday: 0,
        dayStarsToday: 0,
        weekStars: 0,
      }),
    ).toBe(0);

    // 口算未超限量给 1 星
    expect(
      planAnswer({
        subject: 'math',
        quick: true,
        slowCorrectBefore: 0,
        quickPaidToday: 0,
        subjectStarsToday: 0,
        dayStarsToday: 0,
        weekStars: 0,
      }),
    ).toBe(STAR_VALUE_QUICK);

    // 触达分科日额（20）截断
    expect(
      planAnswer({
        subject: 'chinese',
        slowCorrectBefore: 0,
        quickPaidToday: 0,
        subjectStarsToday: 19,
        dayStarsToday: 19,
        weekStars: 19,
      }),
    ).toBe(1);

    // 触达分科周额（120）给 0 星，强制覆盖全部 4 科才能拿满 420
    expect(
      planAnswer({
        subject: 'math',
        slowCorrectBefore: 0,
        quickPaidToday: 0,
        subjectStarsToday: 0,
        subjectStarsWeek: WEEKLY_SUBJECT_STAR_CAP,
        dayStarsToday: 0,
        weekStars: 120,
      }),
    ).toBe(0);

    // 触达学习周额（420）给 0 星
    expect(
      planAnswer({
        subject: 'reading',
        slowCorrectBefore: 0,
        quickPaidToday: 0,
        subjectStarsToday: 0,
        dayStarsToday: 0,
        weekStars: WEEKLY_LEARNING_STAR_CAP,
      }),
    ).toBe(0);
  });

  it('子项目日额：每个板块的小格额度加起来正好等于板块日额，且按 itemId 正确归格', () => {
    for (const subject of ['chinese', 'reading', 'english', 'math'] as const) {
      const sum = DAILY_SLOT_STAR_CAPS[subject].reduce((n, s) => n + s.cap, 0);
      expect(sum).toBe(DAILY_SUBJECT_STAR_CAPS[subject]);
    }
    expect(slotOf('chinese', 'ch:山')?.key).toBe('chars');
    expect(slotOf('reading', 'r:r12:0')?.key).toBe('reading');
    expect(slotOf('reading', 'read:r:r12')?.key).toBe('reading');
    expect(slotOf('reading', 'r:his-01:1')?.key).toBe('extra');
    expect(slotOf('reading', 'read:r:weekly-0-1')?.key).toBe('extra');
    expect(slotOf('english', 'en:apple')?.key).toBe('words');
    expect(slotOf('english', 'enfix:3')?.key).toBe('spotfix');
    expect(slotOf('english', 'en_open:2027-01-01')?.key).toBe('sentences');
    expect(slotOf('math', undefined, true)?.key).toBe('quiz');
    expect(slotOf('math', 'read:m:q1')?.key).toBe('word');
    expect(slotOf('chinese', 'st:人')).toBeNull();

    // 小格拿满后给 0 星，即使板块还没满
    expect(
      planAnswer({
        subject: 'chinese',
        slowCorrectBefore: 2,
        quickPaidToday: 0,
        subjectStarsToday: 4,
        dayStarsToday: 4,
        weekStars: 4,
        slotCap: 4,
        slotStarsToday: 4,
      }),
    ).toBe(0);
    // 小格只剩 1 颗时截断为 1
    expect(
      planAnswer({
        subject: 'english',
        slowCorrectBefore: 0,
        quickPaidToday: 0,
        subjectStarsToday: 1,
        dayStarsToday: 1,
        weekStars: 1,
        slotCap: 2,
        slotStarsToday: 1,
      }),
    ).toBe(1);
  });

  it('周记/表达评级分档正确（1-5 星）', () => {
    expect(journalStarsForScore(95)).toBe(5);
    expect(journalStarsForScore(85)).toBe(4);
    expect(journalStarsForScore(75)).toBe(3);
    expect(journalStarsForScore(65)).toBe(2);
    expect(journalStarsForScore(50)).toBe(1);
  });
});

describe('L2 题库 JSON 完整性校验', () => {
  it('public/bank_g2.json 可正常解析且核心结构非空', () => {
    const raw = readRepoFile('public/bank_g2.json');
    const data = JSON.parse(raw) as Record<string, unknown>;
    expect(data).toBeTruthy();
    expect(Object.keys(data).length).toBeGreaterThan(0);
  });

  it('语文扩充题库（DUOYIN / CONFUSE / BOOK / READING / ORDER）结构完整无重复', () => {
    const raw = readRepoFile('public/bank_g2.json');
    const data = JSON.parse(raw) as {
      CHARS: { z: string; p: string; w: string }[];
      DUOYIN: { z: string; r: [string, string][] }[];
      CONFUSE: { s: string; a: string; o: string[] }[];
      BOOK: { n: number; t: string; qs: { q: string; o: string[]; a: string; why: string }[] }[];
      READING: { id: string; t: string; text: string; qs: { q: string; o: string[]; a: string; why: string }[] }[];
      ORDER: { id: string; title: string; sentences: string[]; hint: string; why: string }[];
    };

    // DUOYIN: >= 56 且无重复字、每个至少 2 个读音
    expect(data.DUOYIN.length).toBeGreaterThanOrEqual(56);
    expect(new Set(data.DUOYIN.map((d) => d.z)).size).toBe(data.DUOYIN.length);
    for (const d of data.DUOYIN) {
      expect(d.r.length).toBeGreaterThanOrEqual(2);
    }

    // CONFUSE: >= 150 且答案必在选项中
    expect(data.CONFUSE.length).toBeGreaterThanOrEqual(150);
    for (const c of data.CONFUSE) {
      expect(c.o).toContain(c.a);
    }

    // BOOK: >= 24 且每篇答案必在选项中
    expect(data.BOOK.length).toBeGreaterThanOrEqual(24);
    for (const b of data.BOOK) {
      expect(b.qs.length).toBeGreaterThanOrEqual(1);
      for (const q of b.qs) {
        expect(q.o).toContain(q.a);
      }
    }

    // READING: >= 55 且无重复 id、答案必在选项中
    expect(data.READING.length).toBeGreaterThanOrEqual(55);
    expect(new Set(data.READING.map((r) => r.id)).size).toBe(data.READING.length);
    for (const r of data.READING) {
      expect(r.qs.length).toBeGreaterThanOrEqual(1);
      for (const q of r.qs) {
        expect(q.o).toContain(q.a);
      }
    }

    // CHARS: 1000 字无重复，且淘汰一年级低幼字，保持 2-3 年级上识字难度
    expect(data.CHARS.length).toBeGreaterThanOrEqual(1000);
    expect(new Set(data.CHARS.map((c) => c.z)).size).toBe(data.CHARS.length);
    const charSet = new Set(data.CHARS.map((c) => c.z));
    for (const easy of ['吗', '吧', '呢', '很', '就', '你', '我', '他']) {
      expect(charSet.has(easy)).toBe(false);
    }

    // ORDER: >= 100 且无重复 id/title、每题至少 4 句且句内无空串
    expect(Array.isArray(data.ORDER)).toBe(true);
    expect(data.ORDER.length).toBeGreaterThanOrEqual(100);
    expect(new Set(data.ORDER.map((o) => o.id)).size).toBe(data.ORDER.length);
    expect(new Set(data.ORDER.map((o) => o.title)).size).toBe(data.ORDER.length);
    for (const item of data.ORDER) {
      expect(item.sentences.length).toBeGreaterThanOrEqual(4);
      for (const s of item.sentences) {
        expect(s.trim().length).toBeGreaterThan(0);
      }
      expect(item.why.trim().length).toBeGreaterThan(0);
    }
  });

  it('数学/逻辑/经典/英语扩充题库（MATH / LOGIC / CLASSIC / WORDS / SENTENCES）结构完整无重复', () => {
    const raw = readRepoFile('public/bank_g2.json');
    const data = JSON.parse(raw) as {
      MATH: { id: string; t: string; gate?: { q: string; o: string[]; a: string }; qs: { q: string; o: string[]; a: string; why: string }[] }[];
      LOGIC: { q: string; o: string[]; a: string; why: string }[];
      CLASSIC: { t: string; qs: { q: string; o: string[]; a: string; why: string }[] }[];
      WORDS: { w: string; zh: string; e: string }[];
      SENTENCES: { en: string; cn: string }[];
    };

    expect(data.MATH.length).toBeGreaterThanOrEqual(143);
    expect(new Set(data.MATH.map((m) => m.id)).size).toBe(data.MATH.length);
    for (const m of data.MATH) {
      if (m.gate) {
        expect(m.gate.o).toContain(m.gate.a);
      }
      expect(m.qs.length).toBeGreaterThanOrEqual(1);
      for (const q of m.qs) {
        expect(q.o).toContain(q.a);
      }
    }

    expect(data.LOGIC.length).toBeGreaterThanOrEqual(52);
    for (const item of data.LOGIC) {
      expect(item.o).toContain(item.a);
    }

    expect(data.CLASSIC.length).toBeGreaterThanOrEqual(21);
    expect(new Set(data.CLASSIC.map((c) => c.t)).size).toBe(data.CLASSIC.length);
    for (const c of data.CLASSIC) {
      for (const q of c.qs) {
        expect(q.o).toContain(q.a);
      }
    }

    expect(data.WORDS.length).toBeGreaterThanOrEqual(430);
    expect(new Set(data.WORDS.map((w) => w.w.toLowerCase())).size).toBe(data.WORDS.length);

    expect(data.SENTENCES.length).toBeGreaterThanOrEqual(150);
    expect(new Set(data.SENTENCES.map((s) => s.en.toLowerCase())).size).toBe(data.SENTENCES.length);
  });
});

describe('L2 星光演播厅（Alpha 表达力工坊）确定性单测', () => {
  it('4 大舞台齐全，每个舞台至少 10 个通告，且每个通告含 3 张提词卡', () => {
    expect(STUDIO_STAGES).toHaveLength(4);
    expect(STUDIO_PROMPTS.length).toBeGreaterThanOrEqual(40);
    for (const st of STUDIO_STAGES) {
      const list = getPromptsByStage(st.id);
      expect(list.length).toBeGreaterThanOrEqual(10);
      for (const p of list) {
        expect(p.cueCards).toHaveLength(3);
        expect(p.cueStarters).toHaveLength(3);
      }
    }
  });

  it('纯录音模式（无语音转文字但开口满 12 秒）也能拿到保底评价与自信开麦徽章', () => {
    const res = evaluateStudioPerformance('', 12);
    expect(res.finalScore).toBeGreaterThanOrEqual(70);
    expect(res.badges.find((b) => b.id === 'confidence')?.earned).toBe(true);
    expect(res.audienceCheers.length).toBeGreaterThanOrEqual(3);
  });

  it('结构完整 + 录音达标能点亮多枚表达徽章', () => {
    const sample = '大家好，今天我要播报放学路上的发现！首先我看到一只圆圆的小猫像雪球一样可爱，接着它跳上了花坛，最后大家都笑得特别开心！';
    const res = evaluateStudioPerformance(sample, 22);
    expect(res.finalScore).toBeGreaterThanOrEqual(85);
    const earnedCount = res.badges.filter((b) => b.earned).length;
    expect(earnedCount).toBeGreaterThanOrEqual(3);
  });
});

describe('L2 硅谷雷达第 01 期：原生触感层与温和休息护盾护栏', () => {
  it('index.css 保留 touch-action: manipulation 与安全区 pb-safe 样式', () => {
    const css = readRepoFile('src/index.css');
    expect(css).toContain('touch-action: manipulation');
    expect(css).toContain('.pb-safe');
    expect(css).toContain('prefers-reduced-motion: reduce');
  });

  it('温和休息护盾：允许每周最多 2 天休息不断档，且建号前不误扣护盾', () => {
    // 2026-12-25 为周五（周一 12-21，周二 12-22，周三 12-23，周四 12-24，周五 12-25）
    const mockState = {
      createdAt: '2026-12-21T08:00:00.000Z',
      answerRecords: [
        { date: '2026-12-21', correct: 10, wrong: 1, starsEarned: 20, starsLost: 0 },
        { date: '2026-12-23', correct: 8, wrong: 2, starsEarned: 16, starsLost: 0 },
        { date: '2026-12-25', correct: 12, wrong: 0, starsEarned: 24, starsLost: 0 },
      ],
    } as unknown as AppState;

    const res = computeWeeklyRhythm(mockState, '2026-12-25');
    expect(res.days).toHaveLength(7);
    expect(res.activeDaysThisWeek).toBe(3);
    expect(res.weeklyGoalReached).toBe(true);
    expect(WEEKLY_ACTIVE_GOAL).toBe(3);
    // 周二 12-22 和周四 12-24 没学，正好用掉 2 枚温和护盾，不断档
    expect(res.shieldsUsed).toBe(WEEKLY_REST_SHIELDS);
    expect(res.shieldsRemaining).toBe(0);
    expect(res.days[1].status).toBe('shield');
    expect(res.days[3].status).toBe('shield');
    expect(res.gentleStreak).toBe(3);
  });

  it('新建家庭当天不误消耗休息护盾', () => {
    const mockState = {
      createdAt: '2026-12-25T09:00:00.000Z',
      answerRecords: [],
    } as unknown as AppState;

    const res = computeWeeklyRhythm(mockState, '2026-12-25');
    expect(res.shieldsUsed).toBe(0);
    expect(res.shieldsRemaining).toBe(WEEKLY_REST_SHIELDS);
    expect(res.days[4].status).toBe('today');
  });
});

describe('L2 方案 A：科学实验台与中西历史试点分片护栏', () => {
  it('科学实验台至少包含 6 个去重实验，且每项实验小考验答案合法', () => {
    expect(SCIENCE_LABS.length).toBeGreaterThanOrEqual(6);
    expect(new Set(SCIENCE_LABS.map((l) => l.id)).size).toBe(SCIENCE_LABS.length);
    for (const lab of SCIENCE_LABS) {
      expect(lab.quiz.options.length).toBeGreaterThanOrEqual(3);
      expect(lab.quiz.options).toContain(lab.quiz.answer);
      expect(lab.quiz.why.trim().length).toBeGreaterThan(0);
    }
  });

  it('public/history_pilot.json 静态分片结构合法、含 7 篇精校中西历史且无重复 ID', () => {
    const raw = readRepoFile('public/history_pilot.json');
    const items = JSON.parse(raw) as {
      id: string;
      t: string;
      lv: string;
      text: string;
      qs: { q: string; o: string[]; a: string; why: string }[];
    }[];
    expect(Array.isArray(items)).toBe(true);
    expect(items.length).toBeGreaterThanOrEqual(7);
    expect(new Set(items.map((x) => x.id)).size).toBe(items.length);
    for (const item of items) {
      expect(item.lv).toContain('中西历史');
      expect(item.text.length).toBeGreaterThanOrEqual(150);
      expect(item.text.length).toBeLessThanOrEqual(450);
      expect(item.qs.length).toBeGreaterThanOrEqual(2);
      for (const q of item.qs) {
        expect(q.o).toContain(q.a);
        expect(q.why.trim().length).toBeGreaterThan(0);
      }
    }
  });
});

describe('L2 P0 体验与儿童内容安全护栏（2026-12-27 Review 固化）', () => {
  it('public/bank_g2.json 的 CHARS 组词不含儿童不适或成人污染词', () => {
    const raw = readRepoFile('public/bank_g2.json');
    const data = JSON.parse(raw) as { CHARS: { z: string; p: string; w: string }[] };
    const forbidden = [
      '他妈的', '杀掉', '打死', '卖国贼', '走狗', '阴谋', '贪污',
      '姨太太', '太监', '皇太极', '卵巢', '网吧', '酒吧', '淋巴',
      '尿道', '糖尿病', '剥削', '吸烟', '酒杯', '甜酒', '草泥马', '滚蛋',
    ];
    for (const item of data.CHARS) {
      for (const word of forbidden) {
        expect(item.w, `生字「${item.z}」组词包含违禁词：${word}`).not.toContain(word);
      }
    }
  });

  it('移动端底栏收敛为 5 格单行，避免挤出第三行遮挡页面', () => {
    const app = readRepoFile('src/App.tsx');
    expect(app).toContain('mobileNavItems');
    expect(app).toContain('grid-cols-5');
    expect(app).not.toContain('navItems.slice(6)');
  });

  it('todayStr 与 weekLabel 使用设备本地时区，不再硬编码 Asia/Shanghai', () => {
    const src = readRepoFile('src/lib/defaultState.ts');
    expect(src).not.toContain('Asia/Shanghai');
  });

  it('public/privacy.html 存在且包含中英双语零追踪声明与家长删除联系邮箱', () => {
    const html = readRepoFile('public/privacy.html');
    expect(html).toContain('Privacy Policy');
    expect(html).toContain('crissqian@icloud.com');
    expect(html).toContain('COPPA');
  });
});

describe('L2 海外版选择题选项打乱护栏（防止正确答案固定在第一个）', () => {
  it('澳洲版 Spelling / Grammar / Reading / Numeracy（含审题闸门）选项均被打乱且分布均衡', () => {
    const raw = JSON.parse(readRepoFile('public/bank_au_y3.json')) as AuBankData;
    const shuffled = shuffleAuBankOptions(raw, 'guardrail-seed-2026');
    const shuffledAgain = shuffleAuBankOptions(raw, 'guardrail-seed-2026');

    // 同 seed 确定性一致，防组件重渲染跳动
    expect(shuffled).toEqual(shuffledAgain);

    const groups: { name: string; items: { o: string[]; a: string }[] }[] = [
      { name: 'spelling', items: shuffled.spelling },
      { name: 'grammar', items: shuffled.grammar },
      { name: 'reading', items: shuffled.reading.flatMap((p) => p.qs) },
      { name: 'numeracy.gate', items: shuffled.numeracy.map((n) => n.gate) },
      { name: 'numeracy.answer', items: shuffled.numeracy },
    ];

    for (const g of groups) {
      expect(g.items.length).toBeGreaterThan(0);
      const positions = new Set<number>();
      let firstCount = 0;

      for (const item of g.items) {
        expect(item.o).toContain(item.a);
        expect(new Set(item.o).size).toBe(item.o.length);
        const pos = item.o.indexOf(item.a);
        positions.add(pos);
        if (pos === 0) firstCount += 1;
      }

      // 绝不允许正确答案扎堆在 index 0
      expect(firstCount / g.items.length, `${g.name} 答案在首项占比过高`).toBeLessThan(0.5);
      expect(positions.size, `${g.name} 答案位置分布不足`).toBeGreaterThanOrEqual(3);
    }
  });

  it('海外中文启蒙阅读 StarterReading 选项经打乱后不全部落在首项', () => {
    let firstCount = 0;
    for (const s of STARTER_STORIES) {
      const opts = shuffleWithSeed(s.quiz.options, `guardrail-seed-2026:sr:${s.id}`);
      expect(opts).toHaveLength(s.quiz.options.length);
      const idx = opts.findIndex((o) => o.zh === s.quiz.answerZh);
      expect(idx).toBeGreaterThanOrEqual(0);
      if (idx === 0) firstCount += 1;
    }
    expect(firstCount).toBeLessThan(STARTER_STORIES.length);
  });
});

describe('L2 语文生字自验证与家长自由发星池护栏（2026-12-28 种子家长反馈固化）', () => {
  it('语文生字小考生成器：听音找字与看字选拼音均产出 4 个无重复合法选项', () => {
    const raw = JSON.parse(readRepoFile('public/bank_g2.json')) as {
      CHARS: { z: string; p: string; w: string }[];
    };
    const sample = raw.CHARS.slice(0, 30);
    for (let i = 0; i < 10; i++) {
      const target = sample[i];
      const qListen = buildCharQuizQuestion(target, sample, 'listen_pick_char', `t:${i}`);
      expect(qListen.options).toHaveLength(4);
      expect(new Set(qListen.options).size).toBe(4);
      expect(qListen.options).toContain(target.z);
      expect(firstWordOf(target.w, target.z).length).toBeGreaterThan(0);

      const qPinyin = buildCharQuizQuestion(target, sample, 'char_pick_pinyin', `p:${i}`);
      expect(qPinyin.options).toHaveLength(4);
      expect(new Set(qPinyin.options).size).toBe(4);
      expect(qPinyin.options).toContain(target.p);
    }
  });

  it('LiteracyPage 废除无验证直接给星的「记住了 +2⭐」按钮', () => {
    const src = readRepoFile('src/pages/LiteracyPage.tsx');
    expect(src).not.toContain('记住了 +2⭐');
    expect(src).toContain('听音认字小考');
  });

  it('英语单词小考生成器：听音选词与看词选意思均产出 4 个无重复合法选项', () => {
    const raw = JSON.parse(readRepoFile('public/bank_g2.json')) as {
      WORDS: { w: string; zh: string; e: string }[];
    };
    const sample = raw.WORDS.slice(0, 30);
    for (let i = 0; i < 10; i++) {
      const target = sample[i];
      const qListen = buildWordQuizQuestion(target, sample, 'listen_pick_word', `en:t:${i}`);
      expect(qListen.options).toHaveLength(4);
      expect(new Set(qListen.options).size).toBe(4);
      expect(qListen.options).toContain(target.w);

      const qZh = buildWordQuizQuestion(target, sample, 'word_pick_zh', `en:z:${i}`);
      expect(qZh.options).toHaveLength(4);
      expect(new Set(qZh.options).size).toBe(4);
      expect(qZh.options).toContain(target.zh);
    }
  });

  it('EnglishPage 废除无验证直接给星的「我会读了 +2⭐」按钮', () => {
    const src = readRepoFile('src/pages/EnglishPage.tsx');
    expect(src).not.toContain('我会读了 +2⭐');
    expect(src).toContain('听音认词小考');
  });

  it('国内低年级英语「句子纠错」题库完整、句长适龄、选项洗牌不扎堆首项', () => {
    expect(ENGLISH_SPOT_FIX_ITEMS.length).toBeGreaterThanOrEqual(40);
    expect(new Set(ENGLISH_SPOT_FIX_ITEMS.map((x) => x.id)).size).toBe(ENGLISH_SPOT_FIX_ITEMS.length);
    expect(new Set(ENGLISH_SPOT_FIX_ITEMS.map((x) => x.a.toLowerCase())).size).toBe(ENGLISH_SPOT_FIX_ITEMS.length);

    let firstCount = 0;
    const positions = new Set<number>();
    for (const item of ENGLISH_SPOT_FIX_ITEMS) {
      expect(item.sentence).toContain(`[${item.wrong}]`);
      expect(item.o).toHaveLength(4);
      expect(new Set(item.o).size).toBe(4);
      expect(item.o).toContain(item.a);
      expect(item.o).toContain(item.wrong);
      // 句长控制在低年级易读范围（不超过 10 个词）
      const wordsCount = cleanSpotFixSentence(item).trim().split(/\s+/).length;
      expect(wordsCount).toBeLessThanOrEqual(10);

      const shuffled = shuffleSpotFixOptions(item, 'guardrail-seed-2026');
      const pos = shuffled.indexOf(item.a);
      expect(pos).toBeGreaterThanOrEqual(0);
      positions.add(pos);
      if (pos === 0) firstCount += 1;
    }
    expect(firstCount / ENGLISH_SPOT_FIX_ITEMS.length).toBeLessThan(0.5);
    expect(positions.size).toBeGreaterThanOrEqual(3);
  });

  it('家长自由奖励池严格受每周 100 星上限约束', () => {
    const mockState = {
      stars: 0,
      sideIncomeLog: [],
    } as unknown as AppState;
    expect(grantSideIncome(mockState, 'parent', 60, '认真专注', '2026-12-28')).toBe(60);
    expect(grantSideIncome(mockState, 'parent', 60, '主动家务', '2026-12-28')).toBe(40);
    expect(grantSideIncome(mockState, 'parent', 10, '超额测试', '2026-12-28')).toBe(0);
    expect(mockState.stars).toBe(WEEKLY_PARENT_STAR_CAP);
    expect(weekParentIncome(mockState, '2026-W53')).toBe(WEEKLY_PARENT_STAR_CAP);
  });

  it('数学应用题抽题器必须覆盖高阶/私立易错题池，严禁锁死在前 5 个基础分类', () => {
    const raw = readRepoFile('public/bank_g2.json');
    const data = JSON.parse(raw) as { MATH: BankReading[] };
    const advPool = data.MATH.filter(isAdvancedMath);
    expect(advPool.length).toBeGreaterThanOrEqual(71);

    const mixedRound = pickMathRound(data.MATH, 'mixed', 5);
    expect(mixedRound).toHaveLength(5);
    expect(mixedRound.filter(isAdvancedMath).length).toBeGreaterThanOrEqual(3);

    const advRound = pickMathRound(data.MATH, 'advanced', 5);
    expect(advRound).toHaveLength(5);
    expect(advRound.every(isAdvancedMath)).toBe(true);

    const basicRound = pickMathRound(data.MATH, 'basic', 5);
    expect(basicRound).toHaveLength(5);
    expect(basicRound.every((q) => !isAdvancedMath(q))).toBe(true);
  });

  it('周报数据截至日期严禁显示未来的周日，且家长规则卡须说明「新掌握」跨天口径', () => {
    const mockState = { answerRecords: [], itemLog: {} } as unknown as AppState;
    const report = buildWeeklyReport(mockState, new Date(2026, 11, 30, 18, 0, 0));
    expect(report.weekStart).toBe('2026-12-28');
    expect(report.weekEnd).toBe('2027-01-03');
    expect(report.asOf).toBe('2026-12-30');

    const cardCode = readRepoFile('src/components/WeeklyReportCard.tsx');
    expect(cardCode).toContain('数据截至 ${report.asOf}');
    expect(cardCode).not.toContain('数据截至 ${report.weekEnd}');

    const guideCode = readRepoFile('src/components/ParentRulesAndBonus.tsx');
    expect(guideCode).toContain('新掌握');
    expect(guideCode).toContain('跨天连对');
  });
});
