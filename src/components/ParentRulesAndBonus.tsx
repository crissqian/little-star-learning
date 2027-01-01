import { useState } from 'react';
import type { AppState } from '@/types';
import { Card, Button } from '@/components/ui';
import {
  WEEKLY_TOTAL_STAR_CAP,
  WEEKLY_LEARNING_STAR_CAP,
  DAILY_LEARNING_STAR_CAP,
  DAILY_SUBJECT_STAR_CAPS,
  WEEKLY_SUBJECT_STAR_CAP,
  WEEKLY_SIDE_STAR_CAP,
  WEEKLY_PARENT_STAR_CAP,
  WEEKLY_THINKING_STAR_CAP,
  WEEKLY_CONJECTURE_STAR_CAP,
  WEEKLY_PET_COST,
  DIMINISH_AFTER,
  STOP_AFTER,
} from '@/lib/economy';
import { grantSideIncome, weekParentIncome } from '@/lib/sideIncome';
import { updateState } from '@/lib/syncEngine';
import { BookOpen, ChevronDown, ChevronUp, Gift, Sparkles } from 'lucide-react';

const THINK_TOTAL_CAP = WEEKLY_THINKING_STAR_CAP + WEEKLY_CONJECTURE_STAR_CAP;

export function ParentRulesGuideCard() {
  const [open, setOpen] = useState(false);

  return (
    <Card className="p-4 border-2 border-amber-200 bg-gradient-to-br from-amber-50/70 via-white to-sky-50/50">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex-1 flex items-center gap-2 text-left"
        >
          <span className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <BookOpen size={16} />
          </span>
          <div className="min-w-0">
            <div className="font-extrabold text-sm text-slate-800">
              星星奖励机制规则
            </div>
            <div className="text-[11px] font-medium text-slate-500">
              每周硬顶 {WEEKLY_TOTAL_STAR_CAP}⭐ · 星星池、防偏科与周报「新掌握」口径
            </div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="p-1.5 rounded-xl bg-white border border-slate-200 text-slate-500 shrink-0"
          aria-label={open ? '收起规则' : '展开规则'}
        >
          {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
      </div>

      {open && (
        <div className="mt-3 pt-3 border-t border-amber-200/70 space-y-3 text-xs text-slate-700 leading-relaxed">
          <div className="space-y-1.5">
            <div className="font-extrabold text-slate-800">
              1. 每周最多赚多少星？（硬顶 {WEEKLY_TOTAL_STAR_CAP}⭐，账户余额无上限）
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-white border border-slate-200 p-2.5">
                <div className="font-black text-sky-700">四科学习 · {WEEKLY_LEARNING_STAR_CAP}⭐/周</div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  每日上限 {DAILY_LEARNING_STAR_CAP}⭐（7 天不撞顶）；单科日限 {DAILY_SUBJECT_STAR_CAPS.chinese}⭐ / 周限 {WEEKLY_SUBJECT_STAR_CAP}⭐
                </div>
              </div>
              <div className="rounded-xl bg-white border border-slate-200 p-2.5">
                <div className="font-black text-emerald-700">副业收益 · {WEEKLY_SIDE_STAR_CAP}⭐/周</div>
                <div className="text-[11px] text-slate-500 mt-0.5">周记 1–5⭐ + 花园收成 + 存款利息</div>
              </div>
              <div className="rounded-xl bg-white border border-slate-200 p-2.5">
                <div className="font-black text-amber-700">家长自由池 · {WEEKLY_PARENT_STAR_CAP}⭐/周</div>
                <div className="text-[11px] text-slate-500 mt-0.5">家务、表扬、口语点赞，由家长自由发挥</div>
              </div>
              <div className="rounded-xl bg-white border border-slate-200 p-2.5">
                <div className="font-black text-purple-700">开放思维 · {THINK_TOTAL_CAP}⭐/周</div>
                <div className="text-[11px] text-slate-500 mt-0.5">每周 2 道想一想 + 每日猜想，独立池</div>
              </div>
            </div>
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] font-semibold text-amber-900">
              💡 现实奖励定价参考：养两只猫一周约花掉 {WEEKLY_PET_COST}⭐，孩子每周净存约 200–300⭐，家长可在「设置 → 自定义现实奖励」按此比例定价。
            </div>
          </div>

          <div className="space-y-1">
            <div className="font-extrabold text-slate-800">2. 怎么防止偏科、只刷会的题？（3 道闸门）</div>
            <ul className="space-y-1 text-[11px] text-slate-600">
              <li>• <b>每日三格自动配比</b>：强项 10 题热身 → 弱项 6 题补漏洞 → 剩下两科自选 6 题，每天天然覆盖 3 科。</li>
              <li>• <b>单科日限 + 周限防偏科</b>：每科每天上限 {DAILY_SUBJECT_STAR_CAPS.chinese}⭐（每天至少碰 3 科才能拿满 {DAILY_LEARNING_STAR_CAP}⭐）、每周上限 {WEEKLY_SUBJECT_STAR_CAP}⭐（必须 4 科全覆盖才能拿满 {WEEKLY_LEARNING_STAR_CAP}⭐）；同科第 {DIMINISH_AFTER + 1} 题起半价（1⭐），第 {STOP_AFTER + 1} 题起 0⭐；同题重做半价、第 3 次 0⭐。</li>
              <li>• <b>板块内小格日额</b>：每科 20⭐ 再分给各个小格（识字：生字 6 / 辨字 4 / 逻辑 4 / 排句子 6；阅读：短文 6 / 课文 6 / 拓展 4 / 科学实验 4；英语：单词、拼读、句型、纠错各 4，拼写、打字各 2；数学：应用题 12 / 口算 8，每日猜想另送 3⭐）。每格拿满 = 这科拿满，孩子在每个板块顶部都能看到哪格还有星。</li>
              <li>• <b>家长一键指定重点</b>：下方可随时指定强化科目，孩子端第 2 格立刻切换。</li>
            </ul>
          </div>

          <div className="space-y-1">
            <div className="font-extrabold text-slate-800">3. 孩子能独立用，不用家长在旁盯</div>
            <p className="text-[11px] text-slate-600">
              语文生字默认「听音找字 / 看字选拼音」自动小考过关才给星，答错自动朗读并记入跨天复习；阅读有逐句点读闸门、数学有审题闸门；连续使用 20 分钟自动弹护眼休息。
            </p>
          </div>

          <div className="space-y-1">
            <div className="font-extrabold text-slate-800">4. 周报里「新掌握」怎么算？（做对一次不算会）</div>
            <ul className="space-y-1 text-[11px] text-slate-600">
              <li>• <b>跨天连对 ≥ 2 次才算掌握</b>：第一次答对只算「练习中」，同一天连对 2 次也不算；必须隔一天再遇到并答对，才正式计入「已掌握」。</li>
              <li>• <b>只算本周首次达标</b>：复习以前已经掌握的老题不会重复计入「新掌握」；若曾经掌握的题后来做错了，记录会清零，需重新跨天连对 2 次。</li>
              <li>• <b>前期数字偏少是正常的</b>：刚做完一批新题时都还在「练习中」，过几天系统抽出来复习再答对时，「新掌握」就会成批涨上去。</li>
            </ul>
          </div>
        </div>
      )}
    </Card>
  );
}

const QUICK_REASONS = [
  { label: '认真专注', stars: 5 },
  { label: '主动做家务', stars: 5 },
  { label: '阅读/练琴坚持', stars: 5 },
  { label: '特别表扬', stars: 10 },
] as const;

export function ParentBonusPoolCard({ state }: { state: AppState }) {
  const used = weekParentIncome(state);
  const left = Math.max(0, WEEKLY_PARENT_STAR_CAP - used);
  const [reason, setReason] = useState('');
  const [stars, setStars] = useState('5');
  const [msg, setMsg] = useState('');

  const handleGrant = (amount: number, note: string) => {
    const cleanAmount = Math.max(1, Math.min(50, Math.floor(amount)));
    const cleanNote = note.trim() || '家长鼓励';
    let got = 0;
    updateState((s) => {
      got = grantSideIncome(s, 'parent', cleanAmount, cleanNote);
    });
    if (got > 0) {
      setMsg(`已发放 +${got}⭐（${cleanNote}）`);
      setReason('');
    } else {
      setMsg(`本周 ${WEEKLY_PARENT_STAR_CAP}⭐ 家长额度已用完，下周一重置`);
    }
    setTimeout(() => setMsg(''), 3000);
  };

  return (
    <Card className="p-4 space-y-3 border-2 border-emerald-200/80 bg-gradient-to-br from-emerald-50/40 via-white to-amber-50/30">
      <div className="flex items-center justify-between gap-2">
        <div className="font-bold text-slate-800 flex items-center gap-1.5 text-sm">
          <Gift size={16} className="text-emerald-600" />
          家长自由奖励池（本周剩 {left} / {WEEKLY_PARENT_STAR_CAP}⭐）
        </div>
        <span className="text-[11px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
          自由发挥
        </span>
      </div>

      <div className="text-xs text-slate-500">
        家务、好习惯、口头表扬或线下表现好，都可以直接给孩子发星，自动受每周 {WEEKLY_PARENT_STAR_CAP}⭐ 上限保护。
      </div>

      <div className="flex flex-wrap gap-1.5">
        {QUICK_REASONS.map((item) => (
          <button
            key={item.label}
            type="button"
            disabled={left <= 0}
            onClick={() => handleGrant(item.stars, item.label)}
            className="text-xs font-extrabold px-2.5 py-1.5 rounded-xl bg-white border-2 border-emerald-200 text-emerald-700 hover:bg-emerald-50 disabled:opacity-40 active:scale-95 transition-all"
          >
            +{item.stars}⭐ {item.label}
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="自定义理由（如：自己收拾书包）"
          className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-200 text-xs focus:border-emerald-400 focus:outline-none bg-white"
        />
        <input
          type="number"
          min={1}
          max={50}
          value={stars}
          onChange={(e) => setStars(e.target.value)}
          className="w-16 px-2 py-2 rounded-xl border border-slate-200 text-xs font-bold text-center focus:border-emerald-400 focus:outline-none bg-white"
          aria-label="发放星星数"
        />
        <Button
          size="sm"
          variant="success"
          disabled={left <= 0}
          onClick={() => {
            const n = Number(stars);
            if (!Number.isFinite(n) || n <= 0) return;
            handleGrant(n, reason || '家长自由奖励');
          }}
        >
          <Sparkles size={13} className="inline mr-0.5" /> 发星
        </Button>
      </div>

      {msg && (
        <div className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-1.5">
          {msg}
        </div>
      )}
    </Card>
  );
}
