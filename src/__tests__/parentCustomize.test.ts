import { describe, it, expect } from 'vitest';
import { createDefaultState, migrateRewardCatalog } from '@/lib/defaultState';
import { applyCustomBank, buildAiBankPrompt, parseCustomBankInput, summarizeCustomBank } from '@/lib/customBank';
import type { BankData } from '@/lib/bank';

function makeBaseBank(): BankData {
  return {
    CHARS: [{ z: '春', p: 'chūn', w: '春天' }],
    CONFUSE: [{ s: '花儿（  ）了。', a: '开', o: ['开', '关'] }],
    DUOYIN: [{ z: '长', r: [['cháng', '长度'], ['zhǎng', '长大']] }],
    LOGIC: [{ q: '1+1=?', o: ['2', '3'], a: '2', why: '基础加法' }],
    READING: [{ id: 'r_base', t: '默认短文', lv: '二年级', text: '正文', qs: [{ q: '问？', o: ['A', 'B'], a: 'A', why: '解析' }] }],
    BOOK: [],
    WORDS: [{ w: 'apple', zh: '苹果', e: 'An apple.' }],
    SENTENCES: [{ en: 'Hi!', cn: '你好！' }],
    MATH: [{ id: 'm_base', t: '默认数学', lv: '二年级', text: '题目', qs: [{ q: '几？', o: ['1', '2'], a: '2', why: '解析' }] }],
  };
}

describe('家长自定义现实奖励：防覆盖护栏', () => {
  it('未自定义的老存档仍会被 migrateRewardCatalog 同步到默认价目表', () => {
    const s = createDefaultState('TEST01');
    s.rewards[0].cost = 999;
    const changed = migrateRewardCatalog(s);
    expect(changed).toBe(true);
    expect(s.rewards[0].cost).toBe(200);
  });

  it('家长标记 rewardsCustomized=true 后，增删改默认奖励绝不会被 migrateRewardCatalog 覆盖', () => {
    const s = createDefaultState('TEST02');
    s.rewards = [
      { id: 'r1', name: '周末晚睡半小时', cost: 150, icon: '🌙', claimed: false },
      { id: 'custom_1', name: '买一本漫画书', cost: 350, icon: '📖', claimed: false },
    ];
    s.rewardsCustomized = true;

    const changed = migrateRewardCatalog(s);
    expect(changed).toBe(false);
    expect(s.rewards).toHaveLength(2);
    expect(s.rewards[0].name).toBe('周末晚睡半小时');
    expect(s.rewards[0].cost).toBe(150);
    expect(s.rewards[1].id).toBe('custom_1');
  });
});

describe('分年级自建题库：边界解析与合并模式', () => {
  it('支持直接粘贴带 ```json 代码块的 AI 输出，并校验各科目字段', () => {
    const raw = [
      '```json',
      JSON.stringify({
        CHARS: [{ z: '晨', p: 'chén', w: '早晨' }],
        MATH: [{
          t: '三年级借书',
          text: '共有 30 本书，借出 12 本。',
          qs: [{ q: '还剩几本？', o: ['18本', '20本'], a: '18本', why: '30 - 12 = 18' }],
        }],
      }),
      '```',
    ].join('\n');

    const res = parseCustomBankInput(raw);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.total).toBe(2);
      expect(res.counts.CHARS).toBe(1);
      expect(res.counts.MATH).toBe(1);
      expect(summarizeCustomBank(res.payload).parts).toEqual(['生字 1', '数学 1']);
    }
  });

  it('拒绝非法 JSON 或答案不在选项中的题目', () => {
    const badJson = parseCustomBankInput('{ not valid');
    expect(badJson.ok).toBe(false);

    const badAnswer = parseCustomBankInput(JSON.stringify({
      LOGIC: [{ q: '哪个数大？', o: ['3', '5'], a: '9', why: '错的' }],
    }));
    expect(badAnswer.ok).toBe(false);
  });

  it('merge 模式把自建题置顶并保留默认题；replace 模式仅覆盖导入科目，其余安全兜底', () => {
    const base = makeBaseBank();
    const parsed = parseCustomBankInput(JSON.stringify({
      WORDS: [{ w: 'planet', zh: '星球', e: 'Earth is a planet.' }],
    }));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const merged = applyCustomBank(base, {
      label: '三年级自建题库',
      mode: 'merge',
      updatedAt: '2026-12-28',
      data: parsed.payload,
    });
    expect(merged.WORDS.map((w) => w.w)).toEqual(['planet', 'apple']);
    expect(merged.CHARS).toEqual(base.CHARS);

    const replaced = applyCustomBank(base, {
      label: '三年级自建题库',
      mode: 'replace',
      updatedAt: '2026-12-28',
      data: parsed.payload,
    });
    expect(replaced.WORDS.map((w) => w.w)).toEqual(['planet']);
    expect(replaced.CHARS).toEqual(base.CHARS);
    expect(replaced.MATH).toEqual(base.MATH);
  });

  it('buildAiBankPrompt 生成包含对应年级与标准字段的出题指令', () => {
    const prompt = buildAiBankPrompt('四年级');
    expect(prompt).toContain('四年级');
    expect(prompt).toContain('"MATH"');
    expect(prompt).toContain('"READING"');
  });
});
