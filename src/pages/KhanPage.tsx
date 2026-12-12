import { useMemo, useState } from 'react';
import { Card } from '@/components/ui';
import { useBank, type BankReading } from '@/lib/bank';
import { todayStr } from '@/lib/defaultState';
import { subjectStarStatus } from '@/lib/useAppState';
import type { AppState } from '@/types';
import { WordTab } from '@/pages/MathPage';
import { ConfuseTab } from '@/pages/LiteracyPage';
import { WordsTab, SentencesTab } from '@/pages/EnglishPage';
import { ReadingTab } from '@/pages/ReadingPage';
import { GraduationCap, Sparkles } from 'lucide-react';

type KhanTab = 'math' | 'confuse' | 'words' | 'sentences' | 'reading';

const KHAN_MATH_CATS = ['一步直算', '两步计算', '带干扰条件'];

const KHAN_READING_IDS = new Set(['r27', 'r28', 'r29', 'r30']);

function mathTierOf(id: string): string | null {
  const m = /^m(\d+)$/.exec(id);
  if (!m) return null;
  const n = Number(m[1]);
  if (n >= 43 && n <= 52) return '一步直算';
  if (n >= 53 && n <= 62) return '两步计算';
  if (n >= 63 && n <= 72) return '带干扰条件';
  return null;
}

const TAB_META: Record<KhanTab, { label: string; badge: string; desc: string }> = {
  math: {
    label: '数学思维',
    badge: '30题',
    desc: '借鉴可汗学院生活化推理：按「一步直算 / 两步计算 / 带干扰条件」分阶，数字不超过两位，每题配「先…再…」思路。',
  },
  confuse: {
    label: '识字辨析',
    badge: '20题',
    desc: '聚焦小学二年级高频常混字（的/地/得、己/已/记、在/再、做/作/座、进/近 等），放在日常短句里辨析。',
  },
  words: {
    label: '英语词汇',
    badge: '50词',
    desc: '按可汗学院 Phonics 自然拼读规律、ELA 阅读核心词与 2–4 年级科学启蒙词精选。',
  },
  sentences: {
    label: '英语跟读',
    badge: '24句',
    desc: '可汗学院语境三阶跟读：自然拼读观察 → 课堂阅读讨论 → because 因果与科学探索表达。',
  },
  reading: {
    label: '科学阅读',
    badge: '4篇',
    desc: '融合可汗学院科学探究与 ELA 信息提取：记叙 / 水循环科普 / 寓言 / 自然科学观察，答案都能在原文找到。',
  },
};

export function KhanPage({ state }: { state: AppState }) {
  const { data, loading, error } = useBank();
  const [tab, setTab] = useState<KhanTab>('math');
  const [roundStars, setRoundStars] = useState(0);

  const khanMath = useMemo<BankReading[]>(() => {
    if (!data?.MATH) return [];
    const list: BankReading[] = [];
    for (const q of data.MATH) {
      const tier = mathTierOf(q.id);
      if (tier) list.push({ ...q, lv: tier });
    }
    return list;
  }, [data]);

  const khanConfuse = useMemo(() => (data?.CONFUSE ?? []).slice(81), [data]);
  const khanWords = useMemo(() => (data?.WORDS ?? []).slice(296), [data]);
  const khanSentences = useMemo(() => (data?.SENTENCES ?? []).slice(68), [data]);
  const khanReadings = useMemo(
    () => (data?.READING ?? []).filter((r) => KHAN_READING_IDS.has(r.id)),
    [data],
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-gray-400 text-sm">可汗学院题库加载中...</div>
      </div>
    );
  }
  if (error || !data) {
    return <div className="text-center py-20 text-rose-500 text-sm">{error || '题库加载失败'}</div>;
  }

  const todayStars = state.answerRecords.find((r) => r.date === todayStr())?.starsEarned ?? 0;
  const engStatus = subjectStarStatus(state, 'english');
  const meta = TAB_META[tab];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-teal-100 flex items-center justify-center text-teal-600">
            <GraduationCap size={22} />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-slate-800 leading-tight">可汗学院专区</h2>
            <div className="text-[11px] font-bold text-teal-600">人教二年级底座 · 2–4 年级思维与科学 ELA 拓展</div>
          </div>
        </div>
        <div className="text-xs font-bold text-amber-700 bg-amber-50 rounded-full px-3 py-1 shrink-0">
          累计 ⭐ {state.stars} · 今天 +{todayStars}
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {(Object.keys(TAB_META) as KhanTab[]).map((id) => {
          const item = TAB_META[id];
          const active = tab === id;
          return (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`px-3.5 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                active ? 'bg-teal-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              <span>{item.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                  active ? 'bg-white/20 text-white' : 'bg-white text-gray-500'
                }`}
              >
                {item.badge}
              </span>
            </button>
          );
        })}
      </div>

      <Card className="p-3.5 bg-teal-50/70 border-teal-200">
        <div className="flex items-start gap-2 text-xs text-teal-800 leading-relaxed">
          <Sparkles size={15} className="shrink-0 mt-0.5 text-teal-600" />
          <div>
            <span className="font-extrabold">{meta.label}（{meta.badge}）：</span>
            {meta.desc}
            {(tab === 'words' || tab === 'sentences') && (
              <span className="ml-1 font-bold text-amber-700">
                （今日英语已得 {engStatus.earned}/{engStatus.cap} ⭐{roundStars > 0 ? `，本页 +${roundStars}` : ''}）
              </span>
            )}
          </div>
        </div>
      </Card>

      {tab === 'math' && (
        <WordTab
          state={state}
          itemsOverride={khanMath}
          cats={KHAN_MATH_CATS}
          roundSize={6}
          title="可汗数学思维训练"
          subtitle="三档难度分阶：一步直算 · 两步计算 · 带干扰条件"
          footerNote="每轮 6 题，优先抽未做/做错的题；答完直接对照「先…再…」思路"
        />
      )}

      {tab === 'confuse' && <ConfuseTab items={khanConfuse} roundSize={10} />}

      {tab === 'words' && (
        <WordsTab words={khanWords} onEarn={(n) => setRoundStars((s) => s + n)} />
      )}

      {tab === 'sentences' && (
        <SentencesTab sentences={khanSentences} onEarn={(n) => setRoundStars((s) => s + n)} />
      )}

      {tab === 'reading' && (
        <ReadingTab items={khanReadings} onEarn={() => {}} />
      )}
    </div>
  );
}
