import type { AppState } from '@/types';
import { slotStarStatus, subjectStarStatus, conjectureDoneToday } from '@/lib/useAppState';
import { SLOT_NOTES, DAILY_LEARNING_STAR_CAP, type LearningSubjectKey } from '@/lib/economy';
import { todayStr } from '@/lib/defaultState';

const SUBJECT_LABEL: Record<LearningSubjectKey, string> = {
  chinese: '识字',
  reading: '阅读',
  english: '英语',
  math: '数学',
};

/**
 * 今日星星地图：这个板块今天最多拿几颗、每个小格还剩几颗。
 * 让孩子一眼看到「今天还能去哪拿星星」。点小格可以直接跳过去。
 */
export function StarQuotaBoard({
  state,
  subject,
  activeKey,
  onPick,
}: {
  state: AppState;
  subject: LearningSubjectKey;
  activeKey?: string;
  onPick?: (key: string) => void;
}) {
  const board = subjectStarStatus(state, subject);
  const slots = slotStarStatus(state, subject);
  const notes = SLOT_NOTES[subject];
  const dayEarned = state.answerRecords.find((r) => r.date === todayStr())?.learningStarsEarned ?? 0;
  const dayLeft = Math.max(0, DAILY_LEARNING_STAR_CAP - dayEarned);
  // 板块本身还没满，但被「今天学习总额 / 本周额度」卡住了 —— 要如实告诉孩子
  const limitedByTotal = board.remaining < board.cap - board.earned;

  return (
    <div className="bg-white border-2 border-[#FFE066] rounded-2xl px-3.5 py-2.5 space-y-2">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
        <span className="font-extrabold text-slate-700">⭐ 今天{SUBJECT_LABEL[subject]}最多拿 {board.cap} 颗</span>
        <span className="font-extrabold text-[#B87300]">已拿 {board.earned}</span>
        {board.remaining > 0 ? (
          <span className="text-slate-500 font-bold">还能拿 {board.remaining} 颗</span>
        ) : (
          <span className="text-[#3B8C00] font-extrabold">
            {board.earned >= board.cap ? '今天拿满啦！' : '今天的学习星星拿满啦！'}
          </span>
        )}
        {limitedByTotal && board.remaining > 0 && (
          <span className="text-slate-400 font-medium">（今天学习总共只剩 {dayLeft} 颗）</span>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {slots.map((s) => {
          const full = s.earned >= s.cap;
          const active = activeKey === s.key;
          return (
            <button
              key={s.key}
              type="button"
              onClick={onPick ? () => onPick(s.key) : undefined}
              className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold border-2 transition-all ${
                full
                  ? 'bg-[#E9F9DB] border-[#B6EC8B] text-[#3B8C00]'
                  : s.remaining > 0
                    ? 'bg-[#FFF5CC] border-[#FFE066] text-[#9A5B00]'
                    : 'bg-slate-50 border-slate-200 text-slate-400'
              } ${active ? 'ring-2 ring-offset-1 ring-[#FFC800]' : ''}`}
            >
              <span>{s.label}</span>
              <span>
                {full ? `${s.cap}/${s.cap}⭐ ✓` : `${s.earned}/${s.cap}⭐`}
              </span>
            </button>
          );
        })}
        {notes.map((n) => {
          const done = n.key === 'conjecture' && conjectureDoneToday(state);
          return (
            <button
              key={n.key}
              type="button"
              onClick={onPick ? () => onPick(n.key) : undefined}
              className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold border-2 border-dashed ${
                done ? 'bg-[#E9F9DB] border-[#B6EC8B] text-[#3B8C00]' : 'bg-white border-slate-200 text-slate-400'
              } ${activeKey === n.key ? 'ring-2 ring-offset-1 ring-[#FFC800]' : ''}`}
            >
              <span>{n.label}</span>
              <span>{done ? '今天已领 ✓' : n.note}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
