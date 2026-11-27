import type { AppState } from '@/types';
import { Card, Button, StarBadge } from '@/components/ui';
import { updateState } from '@/lib/syncEngine';
import { getWeekLearningStars, WEEKLY_LEARNING_STAR_CAP } from '@/lib/useAppState';
import { weekLabel } from '@/lib/defaultState';
import { Gift, Check } from 'lucide-react';

interface RewardsPageProps {
  state: AppState;
}

export function RewardsPage({ state }: RewardsPageProps) {
  const thisWeek = weekLabel();
  const weekStars = getWeekLearningStars(state, thisWeek);
  const claimed = state.weeklyRewardClaim?.week === thisWeek;
  const claimedReward = state.rewards.find((r) => r.id === state.weeklyRewardClaim?.rewardId);
  const unlocked = weekStars >= WEEKLY_LEARNING_STAR_CAP;

  const claimReward = (rewardId: string) => {
    updateState((s) => {
      const week = weekLabel();
      const reward = s.rewards.find((r) => r.id === rewardId);
      if (!reward || s.weeklyRewardClaim?.week === week) return;
      if (getWeekLearningStars(s, week) < WEEKLY_LEARNING_STAR_CAP || reward.cost > s.stars) return;
      s.stars -= reward.cost;
      s.weeklyRewardClaim = { week, rewardId, claimedAt: new Date().toISOString() };
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Gift className="text-rose-500" size={24} />
          <h2 className="text-xl font-bold text-gray-800">奖励兑换</h2>
        </div>
        <StarBadge amount={state.stars} size="lg" />
      </div>

      <Card className="p-4 bg-gradient-to-r from-rose-50 to-pink-50 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm text-gray-500">本周学习星星</div>
            <div className="text-2xl font-bold text-rose-600">{weekStars} / {WEEKLY_LEARNING_STAR_CAP}</div>
          </div>
          {claimed ? (
            <div className="text-right text-emerald-600 font-semibold flex items-center gap-1">
              <Check size={18} /> 本周已兑换
            </div>
          ) : unlocked ? (
            <div className="text-right text-emerald-600 font-semibold">本周奖励已解锁</div>
          ) : (
            <div className="text-right text-sm text-gray-500">还差 {WEEKLY_LEARNING_STAR_CAP - weekStars} ⭐</div>
          )}
        </div>
        <div className="h-2 rounded-full bg-white/80 overflow-hidden">
          <div className="h-full rounded-full bg-rose-400 transition-all" style={{ width: `${Math.min(100, (weekStars / WEEKLY_LEARNING_STAR_CAP) * 100)}%` }} />
        </div>
        <div className="text-xs leading-relaxed text-gray-600">
          每天最多获得 30 颗学习星星：语文 10、阅读 5、英语 5、数学 10；一周最多计 200 颗。达到 200 颗后，本周可任选一个奖励；每个自然周只能兑换一次，账户余额会继续累积。
        </div>
        {claimed && claimedReward && (
          <div className="text-sm text-emerald-700 bg-white/70 rounded-lg p-2">本周已兑换：{claimedReward.icon} {claimedReward.name}</div>
        )}
      </Card>

      <div className="space-y-3">
        {state.rewards.map((reward) => {
          const canAfford = state.stars >= reward.cost;
          const isClaimedReward = claimed && state.weeklyRewardClaim?.rewardId === reward.id;
          const disabled = claimed || !unlocked || !canAfford;
          let buttonLabel = '兑换';
          if (claimed) buttonLabel = isClaimedReward ? '本周已兑换' : '下周再选';
          else if (!unlocked) buttonLabel = `还差 ${WEEKLY_LEARNING_STAR_CAP - weekStars} ⭐`;
          else if (!canAfford) buttonLabel = '余额不足';

          return (
            <Card key={reward.id} className={`p-4 ${disabled ? 'opacity-70' : ''}`}>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-rose-50 flex items-center justify-center text-2xl">
                    {reward.icon}
                  </div>
                  <div>
                    <div className="font-bold text-gray-800">{reward.name}</div>
                    <div className="mt-1"><StarBadge amount={reward.cost} size="sm" /></div>
                  </div>
                </div>
                {isClaimedReward ? (
                  <div className="flex items-center gap-1 text-emerald-600 font-medium text-sm"><Check size={18} /> 本周已兑换</div>
                ) : (
                  <Button
                    variant={!disabled ? 'danger' : 'secondary'}
                    size="sm"
                    disabled={disabled}
                    onClick={() => claimReward(reward.id)}
                  >
                    {buttonLabel}
                  </Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
