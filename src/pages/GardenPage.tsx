import { useState, useEffect, useCallback } from 'react';
import type { AppState } from '@/types';
import { Card, StarBadge } from '@/components/ui';
import { PageBanner } from '@/components/PageBanner';
import { SEEDS, getSeedById, seedGrowMs, seedProfit, growText } from '@/lib/seeds';
import { updateState } from '@/lib/syncEngine';
import { grantSideIncome, sideQuotaLeft } from '@/lib/sideIncome';
import { SEED_MIN_GROW_HOURS, WEEKLY_SIDE_STAR_CAP } from '@/lib/economy';
import { Flower2, Sprout, Sparkles } from 'lucide-react';
import { weekLabel } from '@/lib/defaultState';
import { getUiLang, t, seedName } from '@/lib/i18n';

interface GardenPageProps {
  state: AppState;
}

export function GardenPage({ state }: GardenPageProps) {
  const lang = getUiLang(state);
  const [selectedSeed, setSelectedSeed] = useState<string | null>(null);
  const [toast, setToast] = useState('');
  const [, setTick] = useState(0);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2000);
  };

  // Refresh growth progress every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 30000);
    return () => clearInterval(interval);
  }, []);

  const getProgress = useCallback((plot: AppState['garden']['plots'][0]): number => {
    if (!plot.seedId || !plot.plantedAt) return 0;
    const seed = getSeedById(plot.seedId);
    if (!seed) return 0;
    // 用 seedGrowMs 而不是 growMin * 60000：这样 12 小时的硬下限
    // 在任何地方都生效，改种子表也不会绕过它。
    return Math.min(1, (Date.now() - plot.plantedAt) / seedGrowMs(seed));
  }, []);

  const handlePlotClick = (index: number) => {
    const plot = state.garden.plots[index];
    if (!plot) return;

    if (!plot.seedId) {
      // Empty plot — plant selected seed
      if (!selectedSeed) {
        showToast(t(lang, 'garden.pickSeedFirst'));
        return;
      }
      const seed = getSeedById(selectedSeed);
      if (!seed) return;
      if (state.stars < seed.cost) {
        showToast(t(lang, 'garden.noStars'));
        return;
      }
      updateState((s) => {
        s.stars -= seed.cost;
        s.garden.plots[index] = { seedId: selectedSeed, plantedAt: Date.now() };
      });
      setSelectedSeed(null);
      const sName = seedName(lang, seed);
      if (sideQuotaLeft(state) <= 0) {
        showToast(t(lang, 'garden.plantedQuota', { name: sName }));
      } else {
        showToast(t(lang, 'garden.planted', { name: sName }));
      }
    } else {
      // Occupied plot — harvest if ready
      const progress = getProgress(plot);
      if (progress >= 1) {
        const seed = getSeedById(plot.seedId!);
        if (!seed) return;
        let got = 0;
        updateState((s) => {
          // 先把地清空，再发星：这样即使发星被额度卡掉，
          // 也不会出现「地还占着、星星也没到」的中间态。
          s.garden.plots[index] = { seedId: null, plantedAt: null };
          got = grantSideIncome(s, 'garden', seed.reward, `收获${seed.name}`);
        });
        const sName = seedName(lang, seed);
        if (got > 0) {
          showToast(t(lang, 'garden.harvested', { name: sName, n: got }));
        } else {
          showToast(t(lang, 'garden.harvestedQuota', { name: sName }));
        }
      }
    }
  };

  const plots = state.garden.plots;

  return (
    <div className="space-y-4">
      <PageBanner
        title={t(lang, 'garden.title')}
        subtitle={t(lang, 'garden.subtitle')}
        theme="emerald"
        mood="happy"
        icon={<Flower2 size={15} />}
        right={<StarBadge amount={state.stars} size="lg" />}
      />

      {/* 6 garden plots: 2 rows x 3 cols */}
      <Card className="p-4">
        <div className="bg-gradient-to-b from-green-50 to-amber-50 rounded-xl p-3">
          <div className="grid grid-cols-3 gap-3">
            {plots.map((plot, i) => {
              const progress = getProgress(plot);
              const seed = plot.seedId ? getSeedById(plot.seedId) : null;
              const isReady = progress >= 1;

              let scale = 1;
              let opacity = 1;
              if (seed) {
                if (progress < 0.4) {
                  scale = 0.55;
                  opacity = 0.6;
                } else if (progress < 0.8) {
                  scale = 0.8;
                  opacity = 0.85;
                }
              }

              return (
                <button
                  key={i}
                  onClick={() => handlePlotClick(i)}
                  className={`aspect-square rounded-2xl border-2 flex flex-col items-center justify-center relative transition-all ${
                    !plot.seedId
                      ? 'border-dashed border-[#86EFAC] bg-white/60 hover:bg-white/90'
                      : isReady
                        ? 'border-solid border-[#FFC800] border-b-4 bg-[#FFFDF0] shadow-sm active:translate-y-[1px]'
                        : 'border-solid border-[#B6EC8B] border-b-4 bg-white/85'
                  }`}
                >
                  {!plot.seedId ? (
                    <Sprout className="text-gray-300" size={28} />
                  ) : seed ? (
                    <>
                      <img
                        src={seed.img}
                        alt={seedName(lang, seed)}
                        loading="lazy"
                        className="object-contain"
                        style={{
                          width: '64px',
                          height: '64px',
                          transform: `scale(${scale})`,
                          opacity,
                          transition: 'all 0.3s ease',
                        }}
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = 'none';
                        }}
                      />
                      <div className="text-[10px] text-gray-400 mt-0.5">
                        {isReady ? t(lang, 'garden.ready') : `${Math.round(progress * 100)}%`}
                      </div>
                      {isReady && (
                        <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-amber-400 text-white text-[10px] font-bold flex items-center justify-center shadow">
                          ★
                        </div>
                      )}
                    </>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
        <div className="mt-3 text-xs text-gray-400 text-center leading-relaxed">
          {t(lang, 'garden.tip', { h: SEED_MIN_GROW_HOURS, cap: WEEKLY_SIDE_STAR_CAP })}
        </div>
      </Card>

      {/* Seed bags — horizontal scroll */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <span className="text-sm font-bold text-gray-700">{t(lang, 'garden.seedBag')}</span>
        </div>
        <div className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1">
          {SEEDS.map((seed) => {
            const canAfford = state.stars >= seed.cost;
            const isSelected = selectedSeed === seed.id;
            return (
              <button
                key={seed.id}
                onClick={() => setSelectedSeed(isSelected ? null : seed.id)}
                className={`shrink-0 w-24 rounded-2xl border-2 p-2 transition-all ${
                  isSelected
                    ? 'border-green-400 bg-green-50 scale-105'
                    : canAfford
                    ? 'border-gray-200 bg-white'
                    : 'border-gray-200 bg-gray-50 opacity-60'
                }`}
              >
                <div className="flex items-center justify-center h-16">
                  <img
                    src={seed.img}
                    alt={seedName(lang, seed)}
                    width={64}
                    height={64}
                    loading="lazy"
                    className="w-16 h-16 object-contain"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                    }}
                  />
                </div>
                <div className="text-xs font-medium text-gray-700 text-center mt-1">{seedName(lang, seed)}</div>
                <div className="flex items-center justify-center gap-0.5 mt-0.5">
                  <StarBadge amount={seed.cost} size="sm" />
                </div>
                <div className="text-[10px] text-center mt-0.5 text-emerald-600">
                  +{seedProfit(seed)} · {growText(seed, lang)}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 每周小小设计师 · 审美灵感任务 */}
      <WeeklyAestheticDesignCard state={state} lang={lang} showToast={showToast} />

      {toast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 bg-gray-800 text-white px-4 py-2 rounded-xl text-sm z-40">
          {toast}
        </div>
      )}
    </div>
  );
}

const AESTHETIC_THEMES: Array<{ titleZh: string; titleEn: string; promptZh: string; promptEn: string }> = [
  {
    titleZh: '春天野餐配色角',
    titleEn: 'Spring Picnic Colour Corner',
    promptZh: '在花园选 2–3 种颜色搭配的小植物，说说你为什么觉得它们放在一起好看？',
    promptEn: 'Pick 2–3 small plants in the garden whose colours go well together, and tell us why you think they look lovely side by side.',
  },
  {
    titleZh: '对称小花坛',
    titleEn: 'Symmetrical Little Flowerbed',
    promptZh: '试着用对称的方式摆一排花朵或果树，说说「对称」给你什么感觉？',
    promptEn: 'Try arranging a row of flowers or fruit trees symmetrically, and describe how "symmetry" makes you feel.',
  },
  {
    titleZh: '暖色系阳光角',
    titleEn: 'Warm Sunny Corner',
    promptZh: '挑出向日葵、番茄等暖暖的颜色种在一起，写一句你给这个角落起的名字和灵感！',
    promptEn: 'Plant warm-coloured plants like sunflowers and tomatoes together, then write the name you would give this corner and your idea!',
  },
  {
    titleZh: '留白呼吸小花园',
    titleEn: 'A Breathing Garden with Space',
    promptZh: '不用把每块地都种满，故意留出几块空地当「小草坪」，看看这样是不是更清爽？写下你的感受！',
    promptEn: 'You do not have to fill every plot — leave a few empty ones as a little lawn on purpose. Does it feel fresher? Write down how you feel!',
  },
  {
    titleZh: '雨后清晨色系',
    titleEn: 'After-the-Rain Morning Colours',
    promptZh: '想象一场小雨刚停，花园里绿叶配亮黄花朵是什么样子？写一句画面感满满的描述！',
    promptEn: 'Imagine a light rain has just stopped: how do green leaves and bright yellow flowers look together? Write one vivid sentence!',
  },
  {
    titleZh: '给小猫选一束礼物花',
    titleEn: 'A Gift Bouquet for the Cats',
    promptZh: '如果要从花园挑一株植物送给团团和蓝蓝，你会挑哪一种，搭配什么颜色的花盆？',
    promptEn: 'If you were to pick one plant from the garden for Tuantuan and Lanlan, which would you choose, and what colour pot would you pair it with?',
  },
];

function WeeklyAestheticDesignCard({
  state,
  lang,
  showToast,
}: {
  state: AppState;
  lang: ReturnType<typeof getUiLang>;
  showToast: (msg: string) => void;
}) {
  const wk = weekLabel();
  const wkNum = Number((/W(\d+)/.exec(wk)?.[1]) ?? 0);
  const theme = AESTHETIC_THEMES[wkNum % AESTHETIC_THEMES.length];
  const themeTitle = lang === 'en' ? theme.titleEn : theme.titleZh;
  const themePrompt = lang === 'en' ? theme.promptEn : theme.promptZh;
  const storageKey = `star_island_garden_design_${wk}`;
  const savedIdea = state.gardenDesignLog?.[wk] || localStorage.getItem(storageKey) || '';
  const [draft, setDraft] = useState('');

  const handleSubmit = () => {
    const clean = draft.replace(/\s/g, '');
    if (clean.length < 6) {
      showToast(t(lang, 'garden.designShort'));
      return;
    }
    const text = draft.trim();
    localStorage.setItem(storageKey, text);
    let got = 0;
    updateState((s) => {
      s.gardenDesignLog = { ...(s.gardenDesignLog ?? {}), [wk]: text };
      got = grantSideIncome(s, 'garden', 6, `小小设计师：${theme.titleZh}`);
    });
    if (got > 0) {
      showToast(t(lang, 'garden.designRecorded', { n: got }));
    } else if (sideQuotaLeft(state) <= 0) {
      showToast(t(lang, 'garden.designRecordedQuota'));
    } else {
      showToast(t(lang, 'garden.designRecordedPlain'));
    }
  };

  return (
    <Card className="p-4 bg-gradient-to-br from-rose-50 via-amber-50 to-emerald-50 border-amber-200 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
          <Sparkles size={12} /> {t(lang, 'garden.designBadge')}
        </span>
        <span className="text-[11px] font-bold text-amber-700">{wk}</span>
      </div>
      <div className="text-sm font-black text-slate-800">{t(lang, 'garden.designTheme', { title: themeTitle })}</div>
      <div className="text-xs text-slate-600 leading-relaxed">{themePrompt}</div>
      {savedIdea ? (
        <div className="rounded-xl bg-white/90 border border-amber-200 p-3 text-xs text-slate-700">
          <div className="text-[11px] font-bold text-emerald-600 mb-1">{t(lang, 'garden.designNote')}</div>
          {savedIdea}
        </div>
      ) : (
        <div className="space-y-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={t(lang, 'garden.designPh')}
            className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-300"
          />
          <button
            type="button"
            onClick={handleSubmit}
            className="w-full py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition-colors"
          >
            {t(lang, 'garden.designSubmit')}
          </button>
        </div>
      )}
    </Card>
  );
}
