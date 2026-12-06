import type { AppState } from '@/types';
import { Card, Button, StarBadge } from '@/components/ui';
import { updateState } from '@/lib/syncEngine';
import { getWeekLearningStars, WEEKLY_LEARNING_STAR_CAP } from '@/lib/useAppState';
import { weekLabel, genId } from '@/lib/defaultState';
import { Gift } from 'lucide-react';

interface RewardsPageProps {
  state: AppState;
}

export function RewardsPage({ state }: RewardsPageProps) {
  const thisWeek = weekLabel();
  const weekStars = getWeekLearningStars(state, thisWeek);
  const weekLeft = Math.max(0, WEEKLY_LEARNING_STAR_CAP - weekStars);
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
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Gift className="text-rose-500" size={24} />
          <h2 className="text-xl font-bold text-gray-800">奖励兑换</h2>
        </div>
        <StarBadge amount={balance} size="lg" />
      </div>

      <Card className="p-4 bg-gradient-to-r from-rose-50 to-pink-50 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm text-gray-500">本周学习星星（收入）</div>
            <div className="text-2xl font-bold text-rose-600">{weekStars} / {WEEKLY_LEARNING_STAR_CAP}</div>
          </div>
          <div className="text-right text-sm text-gray-500">
            {weekLeft > 0 ? `本周还可赚 ${weekLeft} 颗` : '本周已赚满'}
          </div>
        </div>
        <div className="h-2 rounded-full bg-white/80 overflow-hidden">
          <div
            className="h-full rounded-full bg-rose-400 transition-all"
            style={{ width: `${Math.min(100, (weekStars / WEEKLY_LEARNING_STAR_CAP) * 100)}%` }}
          />
        </div>
        <div className="text-xs leading-relaxed text-gray-600">
          学习赚星星是「收入」，账户里的是「存款」。每件奖励标了价格，<span className="font-semibold text-gray-700">存款够就能换</span>，不需要等本周赚满，也不限一周换几次。换完剩下的星星继续留在账户里。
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
                    <div className="font-bold text-gray-800">{reward.name}</div>
                    <div className="mt-1"><StarBadge amount={reward.cost} size="sm" /></div>
                  </div>
                </div>
                {canAfford ? (
                  <Button variant="danger" size="sm" onClick={() => redeem(reward.id)}>
                    兑换
                  </Button>
                ) : (
                  <Button variant="secondary" size="sm" disabled>
                    还差 {gap} ⭐
                  </Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {history.length > 0 && (
        <Card className="p-4 space-y-2">
          <div className="text-sm font-semibold text-gray-700">最近兑换</div>
          {history.slice(0, 5).map((h) => (
            <div key={h.id} className="flex items-center justify-between text-sm text-gray-500">
              <span>{h.name}</span>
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
