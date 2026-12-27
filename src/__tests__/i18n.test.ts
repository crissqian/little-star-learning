import { describe, it, expect } from 'vitest';
import { zh, en, getUiLang, t, trackSubtitle, trackLabel, isPilotTrack, TRACK_IDS } from '@/lib/i18n';
import { migrateAppState, createDefaultState } from '@/lib/defaultState';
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
    expect(isPilotTrack('au_naplan_y3')).toBe(true);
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
