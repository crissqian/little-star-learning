import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  WEEKLY_TOTAL_STAR_CAP,
  WEEKLY_LEARNING_STAR_CAP,
  DAILY_LEARNING_STAR_CAP,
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
} from '@/lib/economy';
import {
  STUDIO_STAGES,
  STUDIO_PROMPTS,
  getPromptsByStage,
  evaluateStudioPerformance,
} from '@/lib/expressionStudio';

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
    expect(DAILY_LEARNING_STAR_CAP).toBe(70);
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

    // 触达分科日额（40）截断
    expect(
      planAnswer({
        subject: 'chinese',
        slowCorrectBefore: 0,
        quickPaidToday: 0,
        subjectStarsToday: 39,
        dayStarsToday: 39,
        weekStars: 39,
      }),
    ).toBe(1);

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
