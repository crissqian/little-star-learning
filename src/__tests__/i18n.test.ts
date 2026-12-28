import { describe, it, expect } from 'vitest';
import {
  zh,
  en,
  getUiLang,
  t,
  trackSubtitle,
  trackLabel,
  isPilotTrack,
  TRACK_IDS,
  SHOP_ITEM_EN,
  REWARD_DEFAULT_NAMES,
  BADGE_EN,
  SEED_NAME_EN,
  rewardDisplayName,
  badgeText,
  seedName,
  subjectLabel,
  studioStageText,
  defaultVoiceLang,
  shopItemName,
  shopItemDesc,
} from '@/lib/i18n';
import { migrateAppState, createDefaultState, REWARD_CATALOG } from '@/lib/defaultState';
import { SHOP_ITEMS } from '@/lib/content';
import { computeBadges } from '@/lib/badges';
import { SEEDS } from '@/lib/seeds';
import { STUDIO_STAGES } from '@/lib/expressionStudio';
import type { AppState } from '@/types';

describe('i18n 词典完整性护栏', () => {
  it('zh 与 en 的 key 数量和键名 100% 一致', () => {
    const zhKeys = Object.keys(zh).sort();
    const enKeys = Object.keys(en).sort();
    expect(enKeys.length).toBe(zhKeys.length);
    expect(enKeys).toEqual(zhKeys);
  });

  it('所有翻译值均为非空字符串', () => {
    for (const [k, v] of Object.entries(zh)) {
      expect(typeof v, `zh.${k}`).toBe('string');
      expect(v.trim().length, `zh.${k} 为空`).toBeGreaterThan(0);
    }
    for (const [k, v] of Object.entries(en)) {
      expect(typeof v, `en.${k}`).toBe('string');
      expect(v.trim().length, `en.${k} 为空`).toBeGreaterThan(0);
    }
  });

  it('t() 支持 {name} / {n} 模板插值，且两种语言都完成替换', () => {
    expect(t('zh', 'home.day', { n: 3 })).toBe('第 3 天');
    expect(t('en', 'home.day', { n: 3 })).toBe('Day 3');
    expect(t('en', 'home.weekDays', { a: 2, b: 3, done: ' · goal met', r: 1 })).toContain('2/3');
    expect(t('zh', 'home.weekDays', { a: 2, b: 3, done: '', r: 1 })).toContain('休息护盾余 1 枚');
  });

  it('三条学习轨道的名称与试点判定正确', () => {
    expect(TRACK_IDS).toEqual(['cn_g2', 'overseas_zh0', 'au_naplan_y3']);
    expect(trackSubtitle('zh', 'cn_g2')).toBe('二年级探险营');
    expect(trackSubtitle('en', 'cn_g2')).toBe('Year 2 Explorer');
    expect(trackLabel('zh', 'overseas_zh0')).toContain('零基础中文');
    expect(trackLabel('en', 'au_naplan_y3')).toContain('NAPLAN');
    expect(isPilotTrack('cn_g2')).toBe(false);
    expect(isPilotTrack('overseas_zh0')).toBe(true);
    expect(isPilotTrack('au_naplan_y3')).toBe(false);
    expect(isPilotTrack(undefined)).toBe(false);
  });
});

describe('getUiLang 老数据安全回退', () => {
  it('undefined / null / 空对象 / 缺字段都回退到 zh', () => {
    expect(getUiLang()).toBe('zh');
    expect(getUiLang(undefined)).toBe('zh');
    expect(getUiLang(null)).toBe('zh');
    expect(getUiLang({})).toBe('zh');
    expect(getUiLang({ uiLang: undefined })).toBe('zh');
  });

  it('显式选择 en 时返回 en', () => {
    expect(getUiLang({ uiLang: 'en' })).toBe('en');
    expect(getUiLang({ uiLang: 'zh' })).toBe('zh');
  });
});

describe('migrateAppState 双语字段只补缺、不动余额', () => {
  const legacyState = () =>
    ({
      familyCode: 'LEGACY01',
      childName: '小朋友',
      avatar: '🌟',
      stars: 137,
      pets: [],
      bank: { checking: 42, fixed: 88, fixedInterestRate: 0.05 },
      talent: { language: 0, math: 0, english: 0, memory: 0, logic: 0, creativity: 0, music: 0, sports: 0 },
      talentAssessmentDone: false,
      journals: [],
      rewards: [],
      garden: { plots: [] },
      inventory: [],
      answerRecords: [{ date: '2026-12-01', correct: 3, wrong: 1, starsEarned: 5, starsLost: 1 }],
      itemLog: { m01: { c: 2, w: 0, streak: 2, sdays: 2, last: '2026-12-01' } },
      voiceNotes: [],
      parentReview: {},
      stickers: [],
      lastBackupDate: '',
      lastVetCheckDate: '',
      createdAt: '2026-12-01T00:00:00.000Z',
      rev: 7,
    }) as unknown as AppState;

  it('缺少 uiLang / learningTrack 的老存档只补默认值，stars 与 bank 原样保留', () => {
    const state = legacyState();
    const changed = migrateAppState(state);
    expect(changed).toBe(true);
    expect(state.uiLang).toBe('zh');
    expect(state.learningTrack).toBe('cn_g2');
    expect(state.stars).toBe(137);
    expect(state.bank).toEqual({ checking: 42, fixed: 88, fixedInterestRate: 0.05 });
    expect(state.answerRecords).toHaveLength(1);
    expect(state.answerRecords[0].starsEarned).toBe(5);
    expect(state.itemLog?.m01.streak).toBe(2);
    expect(state.rev).toBe(7);
  });

  it('用户已选的 uiLang / learningTrack 不会被覆盖', () => {
    const state = legacyState();
    state.uiLang = 'en';
    state.learningTrack = 'au_naplan_y3';
    migrateAppState(state);
    expect(state.uiLang).toBe('en');
    expect(state.learningTrack).toBe('au_naplan_y3');
    expect(state.stars).toBe(137);
    expect(state.bank.checking).toBe(42);
  });

  it('createDefaultState 新建状态默认 zh + cn_g2', () => {
    const fresh = createDefaultState('NEWFAM01');
    expect(fresh.uiLang).toBe('zh');
    expect(fresh.learningTrack).toBe('cn_g2');
  });
});

describe('第 2 轮补齐：系统内置内容按 id 的英文显示映射', () => {
  it('所有 SHOP_ITEMS 商品 id 都有非空英文 name / description', () => {
    expect(SHOP_ITEMS.length).toBeGreaterThan(0);
    for (const item of SHOP_ITEMS) {
      const map = SHOP_ITEM_EN[item.id];
      expect(map, `缺少 SHOP_ITEM_EN.${item.id}`).toBeTruthy();
      expect(map.name.trim().length, `SHOP_ITEM_EN.${item.id}.name 为空`).toBeGreaterThan(0);
      expect(map.description.trim().length, `SHOP_ITEM_EN.${item.id}.description 为空`).toBeGreaterThan(0);
      expect(shopItemName('en', item)).toBe(map.name);
      expect(shopItemDesc('en', item)).toBe(map.description);
      expect(shopItemName('zh', item)).toBe(item.name);
    }
    // 映射表里不应有已下架/不存在的商品 id
    const ids = new Set(SHOP_ITEMS.map((i) => i.id));
    for (const key of Object.keys(SHOP_ITEM_EN)) {
      expect(ids.has(key), `SHOP_ITEM_EN 多出未知商品 id: ${key}`).toBe(true);
    }
  });

  it('REWARD_CATALOG 的 r1–r6 都有非空英文映射，且 zh 默认名与价目表一致', () => {
    expect(REWARD_CATALOG.map((r) => r.id)).toEqual(['r1', 'r2', 'r3', 'r4', 'r5', 'r6']);
    for (const r of REWARD_CATALOG) {
      const map = REWARD_DEFAULT_NAMES[r.id];
      expect(map, `缺少 REWARD_DEFAULT_NAMES.${r.id}`).toBeTruthy();
      expect(map.zh).toBe(r.name);
      expect(map.en.trim().length, `REWARD_DEFAULT_NAMES.${r.id}.en 为空`).toBeGreaterThan(0);
    }
    expect(REWARD_DEFAULT_NAMES.r1.en).toBe('20 mins Cartoon');
    expect(REWARD_DEFAULT_NAMES.r2.en).toBe('Park Trip');
    expect(REWARD_DEFAULT_NAMES.r3.en).toBe('Pick a Small Toy');
    expect(REWARD_DEFAULT_NAMES.r4.en).toBe('Ice Cream Treat');
    expect(REWARD_DEFAULT_NAMES.r5.en).toBe('Amusement Park');
    expect(REWARD_DEFAULT_NAMES.r6.en).toBe('Extra Bedtime Story');
  });

  it('默认奖励仅在名称仍为默认中文名时映射英文；家长改名或自定义奖励保持原样', () => {
    expect(rewardDisplayName('en', { id: 'r1', name: '看动画片20分钟' })).toBe('20 mins Cartoon');
    expect(rewardDisplayName('zh', { id: 'r1', name: '看动画片20分钟' })).toBe('看动画片20分钟');
    expect(rewardDisplayName('en', { id: 'r1', name: '周末看动画' })).toBe('周末看动画');
    expect(rewardDisplayName('en', { id: 'custom_1', name: '去动物园' })).toBe('去动物园');
  });

  it('所有勋章 id 都有非空英文 name / desc / unit，且与中文原名不同', () => {
    const badges = computeBadges(createDefaultState('BADGE01'));
    expect(badges.length).toBe(8);
    for (const b of badges) {
      const map = BADGE_EN[b.id];
      expect(map, `缺少 BADGE_EN.${b.id}`).toBeTruthy();
      expect(map.name.trim().length, `BADGE_EN.${b.id}.name 为空`).toBeGreaterThan(0);
      expect(map.desc.trim().length, `BADGE_EN.${b.id}.desc 为空`).toBeGreaterThan(0);
      expect(map.unit.trim().length, `BADGE_EN.${b.id}.unit 为空`).toBeGreaterThan(0);
      expect(badgeText('en', b.id, 'name', b.name)).toBe(map.name);
      expect(badgeText('en', b.id, 'desc', b.desc)).toBe(map.desc);
      expect(badgeText('en', b.id, 'unit', b.unit)).toBe(map.unit);
      expect(badgeText('zh', b.id, 'name', b.name)).toBe(b.name);
    }
  });

  it('所有种子 id 都有非空英文名', () => {
    for (const seed of SEEDS) {
      expect((SEED_NAME_EN[seed.id] ?? '').trim().length, `缺少 SEED_NAME_EN.${seed.id}`).toBeGreaterThan(0);
      expect(seedName('en', seed)).toBe(SEED_NAME_EN[seed.id]);
      expect(seedName('zh', seed)).toBe(seed.name);
    }
  });

  it('首页学科名映射：识字 Literacy / 阅读 Reading / 英语 English / 数学 Math', () => {
    expect(subjectLabel('en', 'chinese')).toBe('Literacy');
    expect(subjectLabel('en', 'reading')).toBe('Reading');
    expect(subjectLabel('en', 'english')).toBe('English');
    expect(subjectLabel('en', 'math')).toBe('Math');
    expect(subjectLabel('zh', 'chinese')).toBe('识字');
  });

  it('演播厅 4 个舞台都有非空英文 name / shortName / tagline', () => {
    for (const st of STUDIO_STAGES) {
      expect(studioStageText('en', st.id, 'name', st.name).trim().length).toBeGreaterThan(0);
      expect(studioStageText('en', st.id, 'name', st.name)).not.toBe(st.name);
      expect(studioStageText('en', st.id, 'shortName', st.shortName)).not.toBe(st.shortName);
      expect(studioStageText('en', st.id, 'tagline', st.tagline)).not.toBe(st.tagline);
    }
  });

  it('语音转写语言默认跟随界面语言：zh → zh-CN，en → en-AU', () => {
    expect(defaultVoiceLang('zh')).toBe('zh-CN');
    expect(defaultVoiceLang('en')).toBe('en-AU');
  });
});
