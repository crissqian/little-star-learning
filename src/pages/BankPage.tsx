import { useState } from 'react';
import type { AppState } from '@/types';
import { Card, Button, StarBadge, Modal } from '@/components/ui';
import { PageBanner } from '@/components/PageBanner';
import { updateState } from '@/lib/syncEngine';
import { nextInterestInDays, nextInterestAmount, INTEREST_PERIOD_DAYS } from '@/lib/dailySettle';
import { sideQuotaLeft } from '@/lib/sideIncome';
import { PiggyBank, TrendingUp, Lock, Unlock } from 'lucide-react';
import { getUiLang, t } from '@/lib/i18n';

interface BankPageProps {
  state: AppState;
}

export function BankPage({ state }: BankPageProps) {
  const lang = getUiLang(state);
  const [showDeposit, setShowDeposit] = useState<'checking' | 'fixed' | null>(null);
  const [amount, setAmount] = useState('');
  const [showWithdraw, setShowWithdraw] = useState<'checking' | 'fixed' | null>(null);

  const deposit = () => {
    const n = parseInt(amount, 10);
    if (!n || n <= 0 || n > state.stars) return;
    updateState((s) => {
      s.stars -= n;
      if (showDeposit === 'checking') {
        s.bank.checking += n;
      } else {
        // 只有「从 0 开始存」才重新起算 30 天；中途追加本金不重置计息日。
        // 否则孩子天天往里存钱，30 天的钟永远走不完，利息永远不到期。
        const wasEmpty = s.bank.fixed === 0;
        s.bank.fixed += n;
        if (wasEmpty) {
          s.bank.fixedDepositDate = new Date().toISOString();
          s.bank.lastInterestDate = undefined;
        }
      }
    });
    setShowDeposit(null);
    setAmount('');
  };

  const withdraw = () => {
    const n = parseInt(amount, 10);
    if (!n || n <= 0) return;
    if (showWithdraw === 'checking' && n > state.bank.checking) return;
    if (showWithdraw === 'fixed' && n > state.bank.fixed) return;
    updateState((s) => {
      if (showWithdraw === 'checking') {
        s.bank.checking -= n;
      } else {
        s.bank.fixed -= n;
      }
      s.stars += n;
    });
    setShowWithdraw(null);
    setAmount('');
  };

  const fixedDays = state.bank.fixedDepositDate
    ? Math.floor((Date.now() - new Date(state.bank.fixedDepositDate).getTime()) / (1000 * 60 * 60 * 24))
    : 0;

  return (
    <div className="space-y-4">
      <PageBanner
        title={t(lang, 'bank.title')}
        subtitle={t(lang, 'bank.subtitle')}
        theme="amber"
        mood="happy"
        icon={<PiggyBank size={15} />}
        right={<StarBadge amount={state.stars} size="lg" />}
      />

      {/* Checking account */}
      <Card className="p-5 bg-gradient-to-br from-sky-50 to-blue-50">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-sky-200 flex items-center justify-center">
              <Unlock size={20} className="text-sky-700" />
            </div>
            <div>
              <div className="font-bold text-gray-800">{t(lang, 'bank.checking')}</div>
              <div className="text-xs text-gray-400">{t(lang, 'bank.checkingSub')}</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-sky-700">{state.bank.checking}</div>
            <div className="text-xs text-gray-400">{t(lang, 'bank.starUnit')}</div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button size="sm" className="flex-1" onClick={() => setShowDeposit('checking')}>{t(lang, 'bank.deposit')}</Button>
          <Button size="sm" variant="secondary" className="flex-1" onClick={() => setShowWithdraw('checking')}>{t(lang, 'bank.withdraw')}</Button>
        </div>
      </Card>

      {/* Fixed account */}
      <Card className="p-5 bg-gradient-to-br from-amber-50 to-yellow-50">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-amber-200 flex items-center justify-center">
              <Lock size={20} className="text-amber-700" />
            </div>
            <div>
              <div className="font-bold text-gray-800">{t(lang, 'bank.fixed')}</div>
              <div className="text-xs text-gray-400">
                {t(lang, 'bank.fixedSub', { r: Math.round(state.bank.fixedInterestRate * 100), d: fixedDays })}
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-amber-700">{state.bank.fixed}</div>
            <div className="text-xs text-gray-400">{t(lang, 'bank.starUnit')}</div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button size="sm" className="flex-1" onClick={() => setShowDeposit('fixed')}>{t(lang, 'bank.deposit')}</Button>
          <Button size="sm" variant="secondary" className="flex-1" onClick={() => setShowWithdraw('fixed')}>{t(lang, 'bank.withdraw')}</Button>
        </div>
        {state.bank.fixed > 0 && (
          <div className="mt-3 bg-amber-100/50 rounded-lg p-2 text-xs text-amber-700 space-y-1">
            <div className="flex items-center gap-1">
              <TrendingUp size={14} />
              {t(lang, 'bank.interestEvery', { d: INTEREST_PERIOD_DAYS, n: nextInterestAmount(state) })}
            </div>
            <div className="text-amber-600/80">
              {nextInterestInDays(state) === 0
                ? sideQuotaLeft(state) < nextInterestAmount(state)
                  ? t(lang, 'bank.interestQuotaPending')
                  : t(lang, 'bank.interestToday')
                : t(lang, 'bank.interestInDays', { n: nextInterestInDays(state) })}
            </div>
            <div className="text-amber-600/60">
              {t(lang, 'bank.interestReal')}
            </div>
            <div className="text-amber-600/50">
              {t(lang, 'bank.addMidway')}
            </div>
            <div className="text-amber-600/50">
              {t(lang, 'bank.withdrawAll')}
            </div>
          </div>
        )}
      </Card>

      {/* Tip */}
      <Card className="p-4">
        <div className="text-sm text-gray-500">
          <div className="font-bold text-gray-700 mb-2">{t(lang, 'bank.tipsTitle')}</div>
          <ul className="space-y-1 text-xs">
            <li>{t(lang, 'bank.tip1')}</li>
            <li>{t(lang, 'bank.tip2')}</li>
            <li>{t(lang, 'bank.tip3')}</li>
          </ul>
        </div>
      </Card>

      {/* Deposit/Withdraw modal */}
      <Modal
        open={!!showDeposit || !!showWithdraw}
        onClose={() => { setShowDeposit(null); setShowWithdraw(null); setAmount(''); }}
        title={showDeposit ? t(lang, 'bank.depositTitle') : t(lang, 'bank.withdrawTitle')}
      >
        <div className="space-y-3">
          <div className="text-sm text-gray-400">
            {t(lang, 'bank.available', { n: showDeposit ? state.stars : showWithdraw === 'checking' ? state.bank.checking : state.bank.fixed })}
          </div>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder={t(lang, 'bank.amountPh')}
            className="w-full p-3 rounded-xl border border-gray-200 text-lg focus:border-amber-400 focus:outline-none"
          />
          <Button
            className="w-full"
            variant={showDeposit ? 'primary' : 'secondary'}
            onClick={showDeposit ? deposit : withdraw}
          >
            {showDeposit ? t(lang, 'bank.confirmDeposit') : t(lang, 'bank.confirmWithdraw')}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
