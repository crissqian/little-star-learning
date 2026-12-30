import type { AppState, UiLang, LearningTrack } from '@/types';
import { Card } from '@/components/ui';
import { updateState } from '@/lib/syncEngine';
import { getUiLang, t, TRACK_IDS, TRACK_META, trackLabel, nextUiLangForTrack } from '@/lib/i18n';
import { Languages, Compass, Check } from 'lucide-react';

/**
 * 界面语言 + 学习轨道切换卡片。
 * 我的页与家长端共用；切换后立即触发云端同步，避免刷新后被云端旧轨道覆盖。
 */
export function LocaleTrackSettings({ state }: { state: AppState }) {
  const lang = getUiLang(state);
  const track: LearningTrack = state.learningTrack ?? 'cn_g2';

  const setLang = (next: UiLang) => {
    if (next === lang) return;
    updateState(
      (s) => {
        s.uiLang = next;
      },
      { immediate: true },
    );
  };

  const setTrack = (next: LearningTrack) => {
    if (next === track) return;
    updateState(
      (s) => {
        s.learningTrack = next;
        s.uiLang = nextUiLangForTrack(next, s.uiLang ?? 'zh');
      },
      { immediate: true },
    );
  };

  return (
    <Card className="p-4 space-y-4">
      {/* 界面语言 */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <Languages size={18} className="text-sky-500" />
          <div>
            <div className="font-bold text-gray-800 text-sm">{t(lang, 'settings.langTitle')}</div>
            <div className="text-[11px] text-gray-400">{t(lang, 'settings.langDesc')}</div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {(['zh', 'en'] as const).map((id) => {
            const active = lang === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setLang(id)}
                className={`py-2.5 rounded-2xl text-sm font-extrabold border-2 transition-all flex items-center justify-center gap-1.5 ${
                  active
                    ? 'bg-[#1CB0F6] text-white border-[#118BC6] border-b-4'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-[#84D8FF]'
                }`}
              >
                {active && <Check size={14} />}
                {t(lang, id === 'zh' ? 'settings.langZh' : 'settings.langEn')}
              </button>
            );
          })}
        </div>
      </div>

      {/* 学习轨道 */}
      <div className="pt-3 border-t border-slate-100">
        <div className="flex items-center gap-2 mb-2">
          <Compass size={18} className="text-emerald-500" />
          <div>
            <div className="font-bold text-gray-800 text-sm">{t(lang, 'settings.trackTitle')}</div>
            <div className="text-[11px] text-gray-400">{t(lang, 'settings.trackDesc')}</div>
          </div>
        </div>
        <div className="space-y-2">
          {TRACK_IDS.map((id) => {
            const active = track === id;
            const meta = TRACK_META[id];
            const secondLine = lang === 'en' ? meta.labelZh : meta.labelEn;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTrack(id)}
                className={`w-full text-left px-3.5 py-2.5 rounded-2xl border-2 transition-all flex items-center justify-between gap-2 ${
                  active
                    ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
                    : 'bg-white border-slate-200 text-slate-600 hover:border-emerald-200'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-sm font-extrabold truncate">{trackLabel(lang, id)}</div>
                  <div className="text-[11px] font-semibold text-slate-400 truncate">{secondLine}</div>
                </div>
                {active && (
                  <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-600">
                    <Check size={13} /> {t(lang, 'settings.trackCurrent')}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
