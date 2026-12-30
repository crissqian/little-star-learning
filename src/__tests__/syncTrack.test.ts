import { describe, it, expect, vi, beforeEach } from 'vitest';
import { nextUiLangForTrack } from '@/lib/i18n';

const rpcMock = vi.fn();

vi.mock('@/lib/supabaseClient', () => ({
  supabase: {
    rpc: (...args: unknown[]) => rpcMock(...args),
  },
}));

vi.mock('@/lib/analytics', () => ({
  trackEvent: vi.fn(),
}));

describe('学习轨道语言联动与立即同步护栏', () => {
  beforeEach(() => {
    rpcMock.mockReset();
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
      clear: () => store.clear(),
    });
  });

  it('切到澳洲轨道自动切英文，切回国内二年级自动切回中文，海外零基础保持当前语言', () => {
    expect(nextUiLangForTrack('au_naplan_y3', 'zh')).toBe('en');
    expect(nextUiLangForTrack('cn_g2', 'en')).toBe('zh');
    expect(nextUiLangForTrack('overseas_zh0', 'en')).toBe('en');
    expect(nextUiLangForTrack('overseas_zh0', 'zh')).toBe('zh');
  });

  it('immediate 同步不等待 2 秒防抖，且同步进行中的后续修改会排队补推而不被丢弃', async () => {
    vi.resetModules();
    const { initState, updateState } = await import('@/lib/syncEngine');

    const firstSave: { resolve?: (v: { data: { rev: number }; error: null }) => void } = {};
    let saveCalls = 0;

    rpcMock.mockImplementation((fn: string) => {
      if (fn === 'load_state') {
        return Promise.resolve({
          data: {
            rev: 5,
            payload: {
              familyCode: 'TESTSYNC',
              learningTrack: 'au_naplan_y3',
              uiLang: 'en',
            },
          },
          error: null,
        });
      }
      if (fn === 'save_state') {
        saveCalls += 1;
        if (saveCalls === 1) {
          return new Promise((resolve) => {
            firstSave.resolve = resolve;
          });
        }
        return Promise.resolve({ data: { rev: 7 }, error: null });
      }
      return Promise.resolve({ data: null, error: null });
    });

    await initState('TESTSYNC');

    updateState(
      (s) => {
        s.learningTrack = 'overseas_zh0';
      },
      { immediate: true },
    );

    expect(saveCalls).toBe(1);

    // 第一次 save_state 仍在飞行中，立即切回国内二年级，不应被静默丢弃
    updateState(
      (s) => {
        s.learningTrack = 'cn_g2';
        s.uiLang = 'zh';
      },
      { immediate: true },
    );

    expect(saveCalls).toBe(1);

    firstSave.resolve?.({ data: { rev: 6 }, error: null });
    await vi.waitFor(() => {
      expect(saveCalls).toBe(2);
    });

    const saveCallList = rpcMock.mock.calls.filter((c) => c[0] === 'save_state');
    const lastSaveArgs = saveCallList[saveCallList.length - 1]?.[1] as {
      p_payload: { learningTrack: string; uiLang: string };
      p_rev: number;
    };
    expect(lastSaveArgs.p_rev).toBe(6);
    expect(lastSaveArgs.p_payload.learningTrack).toBe('cn_g2');
    expect(lastSaveArgs.p_payload.uiLang).toBe('zh');
  });
});
