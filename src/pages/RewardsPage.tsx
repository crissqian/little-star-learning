import type { AppState } from '@/types';
import { Card, Button, StarBadge } from '@/components/ui';
import { PageBanner } from '@/components/PageBanner';
import { updateState } from '@/lib/syncEngine';
import { getWeekLearningStars } from '@/lib/useAppState';
import { WEEKLY_LEARNING_STAR_CAP, WEEKLY_SIDE_STAR_CAP, WEEKLY_PARENT_STAR_CAP, WEEKLY_TOTAL_STAR_CAP, WEEKLY_PET_COST } from '@/lib/economy';
import { weekSideIncome, sideIncomeBreakdown } from '@/lib/sideIncome';
import { weekLabel, genId } from '@/lib/defaultState';
import { Gift } from 'lucide-react';
import { getUiLang, t, rewardDisplayName, type I18nKey } from '@/lib/i18n';

const SOURCE_LABEL_KEY: Record<string, I18nKey> = {
  journal: 'rewards.source.journal',
  garden: 'rewards.source.garden',
  interest: 'rewards.source.interest',
  parent: 'rewards.source.parent',
};

interface RewardsPageProps {
  state: AppState;
}

export function RewardsPage({ state }: RewardsPageProps) {
  const lang = getUiLang(state);
  const thisWeek = weekLabel();
  const weekStars = getWeekLearningStars(state, thisWeek);
  const weekLearningLeft = Math.max(0, WEEKLY_LEARNING_STAR_CAP - weekStars);
  const sideEarned = weekSideIncome(state, thisWeek);
  const sideLeft = Math.max(0, WEEKLY_SIDE_STAR_CAP - sideEarned);
  const breakdown = sideIncomeBreakdown(state, thisWeek);
  const balance = state.stars;
  const history = state.redeemHistory ?? [];

  const redeem = (rewardId: string) => {
    updateState((s) => {
      const reward = s.rewards.find((r) => r.id === rewardId);
      if (!reward) return;
      // 唯一条件：余额够。够就扣，不够不动。
      if (s.stars < reward.cost) return;
      s.stars -= reward.cost;
      reward.claimed = true;
      reward.claimedDate = new Date().toISOString().slice(0, 10);
      s.redeemHistory = [
        {
          id: genId('redeem'),
          rewardId: reward.id,
          name: reward.name,
          cost: reward.cost,
          at: new Date().toISOString(),
        },
        ...(s.redeemHistory ?? []),
      ].slice(0, 20);
    });
  };

  return (
    <div className="space-y-4">
      <PageBanner
        title={t(lang, 'rewards.title')}
        subtitle={t(lang, 'rewards.subtitle')}
        theme="rose"
        mood="celebrate"
        icon={<Gift size={15} />}
        right={<StarBadge amount={balance} size="lg" />}
      />

      <Card className="p-4 bg-gradient-to-r from-rose-50 to-pink-50 space-y-4">
        <div>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-gray-500">{t(lang, 'rewards.learnLabel')}</div>
              <div className="text-2xl font-bold text-rose-600">{weekStars} / {WEEKLY_LEARNING_STAR_CAP}</div>
            </div>
            <div className="text-right text-sm text-gray-500">
              {weekLearningLeft > 0 ? t(lang, 'rewards.canEarn', { n: weekLearningLeft }) : t(lang, 'rewards.maxed')}
            </div>
          </div>
          <div className="h-2 rounded-full bg-white/80 overflow-hidden mt-2">
            <div
              className="h-full rounded-full bg-rose-400 transition-all"
              style={{ width: `${Math.min(100, (weekStars / WEEKLY_LEARNING_STAR_CAP) * 100)}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-gray-500">{t(lang, 'rewards.sideLabel')}</div>
              <div className="text-2xl font-bold text-amber-600">{sideEarned} / {WEEKLY_SIDE_STAR_CAP}</div>
            </div>
            <div className="text-right text-sm text-gray-500">
              {sideLeft > 0 ? t(lang, 'rewards.canEarn', { n: sideLeft }) : t(lang, 'rewards.maxed')}
            </div>
          </div>
          <div className="h-2 rounded-full bg-white/80 overflow-hidden mt-2">
            <div
              className="h-full rounded-full bg-amber-400 transition-all"
              style={{ width: `${Math.min(100, (sideEarned / WEEKLY_SIDE_STAR_CAP) * 100)}%` }}
            />
          </div>
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-gray-500">
            {breakdown.filter((b) => b.earned > 0).length === 0 ? (
              <span>{t(lang, 'rewards.noSide')}</span>
            ) : (
              breakdown
                .filter((b) => b.earned > 0)
                .map((b) => (
                  <span key={b.source}>
                    {t(lang, SOURCE_LABEL_KEY[b.source] ?? 'rewards.source.journal')} +{b.earned}
                  </span>
                ))
            )}
          </div>
        </div>

        <div className="text-xs leading-relaxed text-gray-600 bg-white/60 rounded-lg p-2">
          {t(lang, 'rewards.rule1', { total: WEEKLY_TOTAL_STAR_CAP })}
          {t(lang, 'rewards.rule2', {
            learn: WEEKLY_LEARNING_STAR_CAP,
            side: WEEKLY_SIDE_STAR_CAP,
            parent: WEEKLY_PARENT_STAR_CAP,
            pet: WEEKLY_PET_COST,
          })}
          {t(lang, 'rewards.rule3')}
          <span className="font-semibold text-gray-700">{t(lang, 'rewards.rule4')}</span>
          {t(lang, 'rewards.rule5')}
        </div>
      </Card>

      <div className="space-y-3">
        {state.rewards.map((reward) => {
          const gap = reward.cost - balance;
          const canAfford = gap <= 0;

          return (
            <Card key={reward.id} className={`p-4 ${canAfford ? '' : 'opacity-70'}`}>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-rose-50 flex items-center justify-center text-2xl">
                    {reward.icon}
                  </div>
                  <div>
                    <div className="font-bold text-gray-800">{rewardDisplayName(lang, reward)}</div>
                    <div className="mt-1"><StarBadge amount={reward.cost} size="sm" /></div>
                  </div>
                </div>
                {canAfford ? (
                  <Button variant="danger" size="sm" onClick={() => redeem(reward.id)}>
                    {t(lang, 'rewards.redeem')}
                  </Button>
                ) : (
                  <Button variant="secondary" size="sm" disabled>
                    {t(lang, 'rewards.gap', { n: gap })}
                  </Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {history.length > 0 && (
        <Card className="p-4 space-y-2">
          <div className="text-sm font-semibold text-gray-700">{t(lang, 'rewards.recent')}</div>
          {history.slice(0, 5).map((h) => (
            <div key={h.id} className="flex items-center justify-between text-sm text-gray-500">
              <span>{rewardDisplayName(lang, { id: h.rewardId, name: h.name })}</span>
              <span className="tabular-nums">
                -{h.cost} ⭐ · {h.at.slice(5, 10)}
              </span>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
