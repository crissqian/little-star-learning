import { useState, useEffect, useCallback } from 'react';
import type { AppState } from '@/types';
import { Card, StarBadge } from '@/components/ui';
import { PageBanner } from '@/components/PageBanner';
import { SEEDS, getSeedById, seedGrowMs, seedProfit, growText } from '@/lib/seeds';
import { updateState } from '@/lib/syncEngine';
import { grantSideIncome, sideQuotaLeft } from '@/lib/sideIncome';
import { SEED_MIN_GROW_HOURS, WEEKLY_SIDE_STAR_CAP } from '@/lib/economy';
import { Flower2, Sprout } from 'lucide-react';

interface GardenPageProps {
  state: AppState;
}

export function GardenPage({ state }: GardenPageProps) {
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
        showToast('先选一个种子吧');
        return;
      }
      const seed = getSeedById(selectedSeed);
      if (!seed) return;
      if (state.stars < seed.cost) {
        showToast('星星不够啦');
        return;
      }
      updateState((s) => {
        s.stars -= seed.cost;
        s.garden.plots[index] = { seedId: selectedSeed, plantedAt: Date.now() };
      });
      setSelectedSeed(null);
      if (sideQuotaLeft(state) <= 0) {
        showToast(`种下了${seed.name}！不过这周副业星赚满了，收成会等到下周`);
      } else {
        showToast(`种下了${seed.name}！`);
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
        if (got > 0) {
          showToast(`收获${seed.name}！+${got}⭐`);
        } else {
          showToast(`收获${seed.name}！这周的副业星星已经赚满，下周再来`);
        }
      }
    }
  };

  const plots = state.garden.plots;

  return (
    <div className="space-y-4">
      <PageBanner
        title="星星花园"
        subtitle="播种耐心 · 定时收获副业星星"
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
                        alt={seed.name}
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
                        {isReady ? '成熟' : `${Math.round(progress * 100)}%`}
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
          选种子，点空格种下；成熟后点击收获星星！<br />
          最短要 {SEED_MIN_GROW_HOURS} 小时才成熟，一天只能收一茬。<br />
          花园、周记、利息加起来，一周最多 {WEEKLY_SIDE_STAR_CAP} 颗。
        </div>
      </Card>

      {/* Seed bags — horizontal scroll */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <span className="text-sm font-bold text-gray-700">种子袋</span>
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
                    alt={seed.name}
                    width={64}
                    height={64}
                    loading="lazy"
                    className="w-16 h-16 object-contain"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                    }}
                  />
                </div>
                <div className="text-xs font-medium text-gray-700 text-center mt-1">{seed.name}</div>
                <div className="flex items-center justify-center gap-0.5 mt-0.5">
                  <StarBadge amount={seed.cost} size="sm" />
                </div>
                <div className="text-[10px] text-center mt-0.5 text-emerald-600">
                  +{seedProfit(seed)} · {growText(seed)}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 bg-gray-800 text-white px-4 py-2 rounded-xl text-sm z-40">
          {toast}
        </div>
      )}
    </div>
  );
}
