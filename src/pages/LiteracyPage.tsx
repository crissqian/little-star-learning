import { useEffect, useMemo, useState } from 'react';
import { Card, Button } from '@/components/ui';
import { PageBanner } from '@/components/PageBanner';
import { MascotSVG } from '@/components/MascotSVG';
import { OfflineSocraticTutor } from '@/components/OfflineSocraticTutor';
import { StarterChineseView } from '@/components/StarterChineseView';
import { StarQuotaBoard } from '@/components/StarQuotaBoard';
import { getUiLang } from '@/lib/i18n';
import { speakText } from '@/lib/speech';
import { playCorrectSound, playWrongSound } from '@/lib/soundFx';
import { recordAnswer } from '@/lib/useAppState';
import type { AppState } from '@/types';
import { todayStr } from '@/lib/defaultState';
import { useBank } from '@/lib/bank';
import type { BankChar, BankConfuse, BankLogic, BankOrder } from '@/lib/bank';
import { BookOpen, Check, X, RotateCcw, ChevronLeft, ChevronRight, Volume2, Lightbulb } from 'lucide-react';
import { STAR_VALUE_MAIN, STAR_VALUE_REVIEW } from '@/lib/economy';
import { masteryOf, pickByPriority } from '@/lib/itemMemory';
import { getState } from '@/lib/syncEngine';
import { buildCharQuizQuestion, firstWordOf, type CharQuizKind } from '@/lib/charQuiz';

type Tab = 'chars' | 'confuse' | 'duoyin' | 'logic' | 'order';

const TABS: { id: Tab; label: string }[] = [
  { id: 'chars', label: '生字' },
  { id: 'confuse', label: '辨字' },
  { id: 'duoyin', label: '多音字' },
  { id: 'logic', label: '逻辑' },
  { id: 'order', label: '排句子' },
];

export function LiteracyPage({ state }: { state: AppState }) {
  const { data, loading, error } = useBank();
  const isOverseasOrEn = state.learningTrack === 'overseas_zh0' || getUiLang(state) === 'en';
  const [level, setLevel] = useState<'starter' | 'g2'>(isOverseasOrEn ? 'starter' : 'g2');
  const [tab, setTab] = useState<Tab>('chars');
  const [, setScore] = useState(0);

  return (
    <div className="space-y-4">
      <PageBanner
        title={level === 'starter' ? 'Starter Chinese · 零基础识字' : '识字与逻辑'}
        subtitle={
          level === 'starter'
            ? '60 First Characters · Pinyin · English Clues · Home Learning'
            : '生字 · 辨字 · 多音字 · 逻辑 · 排句子'
        }
        theme="sky"
        mood="cheer"
        icon={<BookOpen size={15} />}
        right={
          <div className="text-xs font-extrabold text-[#9A5B00] bg-[#FFF5CC] border-2 border-[#FFE066] rounded-full px-3 py-1">
            ⭐ {state.stars} · {isOverseasOrEn ? 'Today' : '今日'} +{state.answerRecords.find((r) => r.date === todayStr())?.starsEarned ?? 0}
          </div>
        }
      />

      {/* 难度切换：零基础启蒙 vs 国内二年级 */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setLevel('starter')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold transition-all ${
            level === 'starter'
              ? 'bg-emerald-500 text-white shadow-sm'
              : 'bg-white text-slate-600 border-2 border-slate-200 hover:border-emerald-300'
          }`}
        >
          🌱 Starter · 零基础启蒙 (60字)
        </button>
        <button
          type="button"
          onClick={() => setLevel('g2')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold transition-all ${
            level === 'g2'
              ? 'bg-[#1CB0F6] text-white shadow-sm'
              : 'bg-white text-slate-600 border-2 border-slate-200 hover:border-sky-300'
          }`}
        >
          📘 2–3年级上 · 人教版识字 (1000字)
        </button>
      </div>

      {level === 'starter' ? (
        <StarterChineseView state={state} />
      ) : loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="text-gray-400 text-sm">题库加载中...</div>
        </div>
      ) : error || !data ? (
        <div className="text-center py-20 text-rose-500 text-sm">{error || '题库加载失败'}</div>
      ) : (
        <>
          <StarQuotaBoard
            state={state}
            subject="chinese"
            activeKey={tab}
            onPick={(k) => { setTab(k as Tab); setScore(0); }}
          />
          <div className="flex gap-2 overflow-x-auto pb-1">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => { setTab(t.id); setScore(0); }}
                className={`px-4 py-2 rounded-2xl text-sm font-extrabold whitespace-nowrap transition-all ${
                  tab === t.id
                    ? 'bg-[#1CB0F6] text-white border-b-4 border-[#118BC6] active:translate-y-[1px]'
                    : 'bg-white text-slate-500 border-2 border-slate-200 hover:border-[#84D8FF]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'chars' && <CharsTab chars={data.CHARS} state={state} onLearned={() => setScore((s) => s + 1)} />}
          {tab === 'confuse' && <ConfuseTab items={data.CONFUSE} onScore={(c) => { if (c) setScore((s) => s + 1); }} />}
          {tab === 'duoyin' && <DuoyinTab items={data.DUOYIN} />}
          {tab === 'logic' && <LogicTab items={data.LOGIC} onScore={(c) => { if (c) setScore((s) => s + 1); }} />}
          {tab === 'order' && <OrderTab items={data.ORDER ?? []} onScore={(c) => { if (c) setScore((s) => s + 1); }} />}
        </>
      )}
    </div>
  );
}

const PAGE_SIZE = 20;
const CHAR_QUIZ_ROUND = 8;

function CharsTab({ chars, state, onLearned }: { chars: BankChar[]; state: AppState; onLearned: () => void }) {
  const [subMode, setSubMode] = useState<'quiz' | 'browse'>('quiz');
  const [roundKey, setRoundKey] = useState(0);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [finished, setFinished] = useState(false);

  const [page, setPage] = useState(0);
  const [detail, setDetail] = useState<BankChar | null>(null);
  const [miniQuizOpen, setMiniQuizOpen] = useState(false);
  const [miniSelected, setMiniSelected] = useState<string | null>(null);
  const [learnedSet, setLearnedSet] = useState<Set<string>>(new Set());

  const isCharLearned = (z: string) => learnedSet.has(z) || Boolean(state.itemLog?.[`ch:${z}`]);

  const roundChars = useMemo(
    () => pickByPriority(chars, (c) => `ch:${c.z}`, Math.min(CHAR_QUIZ_ROUND, chars.length)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [chars, roundKey],
  );

  const currentChar = roundChars[idx];
  const quizKind: CharQuizKind = idx % 2 === 0 ? 'listen_pick_char' : 'char_pick_pinyin';
  const currentQ = useMemo(
    () =>
      currentChar
        ? buildCharQuizQuestion(currentChar, chars, quizKind, `r${roundKey}:i${idx}`)
        : null,
    [currentChar, chars, quizKind, roundKey, idx],
  );

  // 听音找字题型进入时自动播报读音，让孩子不用家长念也能独立做题
  useEffect(() => {
    if (subMode !== 'quiz' || finished || showResult || !currentQ) return;
    if (currentQ.kind === 'listen_pick_char') {
      void speakText(`请找出，${currentQ.speakPrompt}`, { lang: 'zh', rate: 0.85 });
    }
  }, [subMode, finished, showResult, currentQ]);

  const orderedChars = useMemo(() => {
    const unlearned = chars.filter((c) => !learnedSet.has(c.z) && !state.itemLog?.[`ch:${c.z}`]);
    const learned = chars.filter((c) => learnedSet.has(c.z) || Boolean(state.itemLog?.[`ch:${c.z}`]));
    return [...unlearned, ...learned];
  }, [chars, state.itemLog, learnedSet]);

  const totalPages = Math.ceil(orderedChars.length / PAGE_SIZE);
  const pageChars = orderedChars.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const miniQ = useMemo(
    () =>
      detail && miniQuizOpen
        ? buildCharQuizQuestion(detail, chars, 'char_pick_pinyin', `mini:${detail.z}:${roundKey}`)
        : null,
    [detail, miniQuizOpen, chars, roundKey],
  );

  const handleQuizSelect = (opt: string) => {
    if (showResult || !currentQ) return;
    setSelected(opt);
    setShowResult(true);
    const correct = opt === currentQ.answer;
    if (correct) {
      playCorrectSound();
      setLearnedSet((prev) => new Set(prev).add(currentQ.target.z));
    } else {
      playWrongSound();
      void speakText(`${currentQ.target.z}，${currentQ.firstWord}`, { lang: 'zh', rate: 0.85 });
    }
    const mastered = masteryOf(getState(), `ch:${currentQ.target.z}`) === 'mastered';
    recordAnswer(correct, mastered ? STAR_VALUE_REVIEW : STAR_VALUE_MAIN, 'chinese', {
      itemId: `ch:${currentQ.target.z}`,
    });
    if (correct) onLearned();
  };

  const handleMiniSelect = (opt: string) => {
    if (miniSelected || !miniQ) return;
    setMiniSelected(opt);
    const correct = opt === miniQ.answer;
    if (correct) {
      playCorrectSound();
      setLearnedSet((prev) => new Set(prev).add(miniQ.target.z));
      const mastered = masteryOf(getState(), `ch:${miniQ.target.z}`) === 'mastered';
      recordAnswer(true, mastered ? STAR_VALUE_REVIEW : STAR_VALUE_MAIN, 'chinese', {
        itemId: `ch:${miniQ.target.z}`,
      });
      onLearned();
    } else {
      playWrongSound();
      recordAnswer(false, 0, 'chinese', { itemId: `ch:${miniQ.target.z}` });
      void speakText(`${miniQ.target.z}，${miniQ.firstWord}`, { lang: 'zh', rate: 0.85 });
    }
  };

  return (
    <div className="space-y-3">
      {/* 两种模式：自动小考（默认，孩子独立自检拿星） vs 生字表（自由查字 + 考我一下） */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            setSubMode('quiz');
            setDetail(null);
            setMiniQuizOpen(false);
            setMiniSelected(null);
          }}
          className={`py-2.5 px-3 rounded-2xl text-xs font-extrabold transition-all ${
            subMode === 'quiz'
              ? 'bg-[#58CC02] text-white border-b-4 border-[#46A302]'
              : 'bg-white text-slate-600 border-2 border-slate-200 hover:border-emerald-300'
          }`}
        >
          🎯 听音认字小考（过关拿星）
        </button>
        <button
          type="button"
          onClick={() => {
            setSubMode('browse');
            setMiniQuizOpen(false);
            setMiniSelected(null);
          }}
          className={`py-2.5 px-3 rounded-2xl text-xs font-extrabold transition-all ${
            subMode === 'browse'
              ? 'bg-[#1CB0F6] text-white border-b-4 border-[#118BC6]'
              : 'bg-white text-slate-600 border-2 border-slate-200 hover:border-sky-300'
          }`}
        >
          📖 生字表（自由查字）
        </button>
      </div>

      {subMode === 'quiz' ? (
        finished || !currentQ ? (
          <Card className="p-8 text-center">
            <MascotSVG mood="celebrate" size={104} className="animate-mascot-float mx-auto mb-2" />
            <div className="font-black text-xl text-slate-800">本轮认字小考完成！</div>
            <p className="text-xs text-slate-500 mt-1">答错的字星宝已经记住，过几天会自动带你复习</p>
            <Button
              className="mt-4"
              onClick={() => {
                setRoundKey((k) => k + 1);
                setIdx(0);
                setSelected(null);
                setShowResult(false);
                setFinished(false);
              }}
            >
              <RotateCcw size={16} className="mr-1" /> 再考一轮
            </Button>
          </Card>
        ) : (
          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-bold">
                {idx + 1} / {roundChars.length}
                {masteryOf(getState(), `ch:${currentQ.target.z}`) === 'mastered' && (
                  <span className="ml-2 text-amber-600">复习 · 1⭐</span>
                )}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 font-extrabold border border-sky-200">
                {currentQ.kind === 'listen_pick_char' ? '🔊 听音找字' : '👀 看字选拼音'}
              </span>
            </div>

            {currentQ.kind === 'listen_pick_char' ? (
              <div className="text-center py-3 space-y-2.5">
                <div className="text-sm font-extrabold text-slate-600">听读音，找出对应的汉字：</div>
                <button
                  type="button"
                  onClick={() => void speakText(`请找出，${currentQ.speakPrompt}`, { lang: 'zh', rate: 0.85 })}
                  className="mx-auto inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#DFF5FF] text-[#0B6FA4] border-2 border-[#84D8FF] border-b-4 border-b-[#1CB0F6] font-extrabold text-base active:translate-y-[1px]"
                >
                  <Volume2 size={20} /> 再听一遍
                </button>
                <div className="text-xs text-slate-400">
                  词组提示：{currentQ.firstWord.replace(currentQ.target.z, '（ ）')}
                </div>
              </div>
            ) : (
              <div className="text-center py-2 space-y-1">
                <div className="text-xs font-bold text-slate-400">这个字怎么读？选出正确拼音</div>
                <div className="text-7xl font-black text-slate-800 py-1">{currentQ.target.z}</div>
                <div className="text-xs text-slate-400">组词：{currentQ.target.w}</div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              {currentQ.options.map((opt) => {
                const isCorrect = opt === currentQ.answer;
                const isSelected = opt === selected;
                let style = 'bg-slate-50 hover:bg-sky-50 border-slate-200 text-slate-800';
                if (showResult && isCorrect) style = 'bg-emerald-50 border-emerald-400 text-emerald-700';
                else if (showResult && isSelected && !isCorrect) style = 'bg-rose-50 border-rose-400 text-rose-700';
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={showResult}
                    onClick={() => handleQuizSelect(opt)}
                    className={`p-4 rounded-2xl border-2 font-black transition-all active:scale-[0.98] ${
                      currentQ.kind === 'listen_pick_char' ? 'text-4xl py-5' : 'text-xl py-4'
                    } ${style}`}
                  >
                    <div className="flex items-center justify-center gap-1.5">
                      <span>{opt}</span>
                      {showResult && isCorrect && <Check size={18} className="text-emerald-500" />}
                      {showResult && isSelected && !isCorrect && <X size={18} className="text-rose-500" />}
                    </div>
                  </button>
                );
              })}
            </div>

            {showResult && (
              <div className="space-y-3 pt-1">
                <div
                  className={`rounded-2xl p-3.5 border-2 flex items-center justify-between gap-3 ${
                    selected === currentQ.answer
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  <div>
                    <div className="text-sm font-black">
                      {selected === currentQ.answer
                        ? '🎉 认对啦！'
                        : '没关系，星宝记住这个字了，过几天再考你！'}
                    </div>
                    <div className="text-xs mt-1 font-bold">
                      {currentQ.target.z}（{currentQ.target.p}）· {currentQ.target.w}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void speakText(`${currentQ.target.z}，${firstWordOf(currentQ.target.w, currentQ.target.z)}`, {
                        lang: 'zh',
                        rate: 0.85,
                      })
                    }
                    className="p-2 rounded-xl bg-white text-sky-700 border border-sky-200 shrink-0"
                    aria-label="再听读音"
                  >
                    <Volume2 size={16} />
                  </button>
                </div>

                <Button
                  className="w-full"
                  onClick={() => {
                    if (idx + 1 < roundChars.length) {
                      setIdx(idx + 1);
                      setSelected(null);
                      setShowResult(false);
                    } else {
                      setFinished(true);
                    }
                  }}
                >
                  {idx + 1 < roundChars.length ? '下一题' : '完成本轮'}
                </Button>
              </div>
            )}
          </Card>
        )
      ) : detail ? (
        <Card className="p-6 text-center space-y-4">
          {!miniQuizOpen ? (
            <>
              <div className="text-8xl font-bold text-gray-800">{detail.z}</div>
              <div className="text-2xl text-sky-500 font-medium">{detail.p}</div>
              <div className="text-base text-gray-500">{detail.w}</div>
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => void speakText(`${detail.z}，${detail.w}`, { lang: 'zh', rate: 0.85 })}
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3.5 py-1.5 rounded-full bg-[#DFF5FF] text-[#0B6FA4] border border-[#9ADCFB]"
                >
                  <Volume2 size={14} /> 听读音与组词
                </button>
              </div>
              <div className="flex flex-col gap-2 pt-1">
                <Button
                  variant={isCharLearned(detail.z) ? 'secondary' : 'primary'}
                  onClick={() => {
                    setMiniQuizOpen(true);
                    setMiniSelected(null);
                  }}
                >
                  {isCharLearned(detail.z) ? (
                    <>
                      <Check size={16} className="mr-1 inline" /> 已过关 · 再考我一次
                    </>
                  ) : (
                    '考我一下（答对 +2⭐）'
                  )}
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setDetail(null);
                    setMiniQuizOpen(false);
                    setMiniSelected(null);
                  }}
                >
                  返回字表
                </Button>
              </div>
            </>
          ) : miniQ ? (
            <div className="space-y-4">
              <div className="text-xs font-extrabold text-sky-700 bg-sky-50 border border-sky-200 inline-block px-3 py-1 rounded-full">
                小考过关才算记住哦
              </div>
              <div className="text-7xl font-black text-slate-800">{miniQ.target.z}</div>
              <div className="text-xs text-slate-400">选出这个字的正确拼音：</div>
              <div className="grid grid-cols-2 gap-3">
                {miniQ.options.map((opt) => {
                  const isCorrect = opt === miniQ.answer;
                  const isSelected = opt === miniSelected;
                  let style = 'bg-slate-50 hover:bg-sky-50 border-slate-200 text-slate-800';
                  if (miniSelected && isCorrect) style = 'bg-emerald-50 border-emerald-400 text-emerald-700';
                  else if (miniSelected && isSelected && !isCorrect) style = 'bg-rose-50 border-rose-400 text-rose-700';
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={Boolean(miniSelected)}
                      onClick={() => handleMiniSelect(opt)}
                      className={`p-3.5 rounded-2xl border-2 text-lg font-black transition-all ${style}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {miniSelected && (
                <div className="space-y-2">
                  <div
                    className={`text-xs font-extrabold rounded-xl p-2.5 ${
                      miniSelected === miniQ.answer
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}
                  >
                    {miniSelected === miniQ.answer
                      ? `🎉 过关啦！${detail.z}（${detail.p}）已记入掌握进度`
                      : `正确答案是 ${detail.p}（${detail.w}），再看一遍下次一定过！`}
                  </div>
                  <Button
                    className="w-full"
                    variant="secondary"
                    onClick={() => {
                      setDetail(null);
                      setMiniQuizOpen(false);
                      setMiniSelected(null);
                    }}
                  >
                    返回字表
                  </Button>
                </div>
              )}
            </div>
          ) : null}
        </Card>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-5 gap-2">
            {pageChars.map((c) => {
              const learned = isCharLearned(c.z);
              return (
                <button
                  key={c.z}
                  type="button"
                  onClick={() => {
                    setDetail(c);
                    setMiniQuizOpen(false);
                    setMiniSelected(null);
                  }}
                  className={`aspect-square rounded-xl border-2 flex flex-col items-center justify-center transition-all ${
                    learned ? 'border-emerald-200 bg-emerald-50' : 'border-gray-100 bg-white hover:bg-sky-50'
                  }`}
                >
                  <span className="text-2xl font-bold text-gray-800">{c.z}</span>
                  {learned && <Check size={12} className="text-emerald-400 mt-0.5" />}
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
              className="p-2 rounded-lg disabled:opacity-30"
            >
              <ChevronLeft size={20} className="text-gray-500" />
            </button>
            <span className="text-sm text-gray-400">
              {page + 1} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={page >= totalPages - 1}
              className="p-2 rounded-lg disabled:opacity-30"
            >
              <ChevronRight size={20} className="text-gray-500" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const CONFUSE_ROUND = 12;

export function ConfuseTab({
  items,
  onScore,
  roundSize = CONFUSE_ROUND,
}: {
  items: BankConfuse[];
  onScore?: (correct: boolean) => void;
  roundSize?: number;
}) {
  // 一轮只出 12 道：原来一次把整库 80 多道全跑一遍，最后全在重复做会的。
  // 出题按「没做过 > 做错过 > 还没掌握」，已掌握的要等 7 天后的复习轮才回来。
  const [roundKey, setRoundKey] = useState(0);
  const shuffled = useMemo(
    () => pickByPriority(items, (i) => `cf:${i.s}`, Math.min(roundSize, items.length)),
    // roundKey 变了就重新挑一轮
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, roundKey, roundSize],
  );
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [finished, setFinished] = useState(false);

  if (finished || idx >= shuffled.length) {
    return (
      <Card className="p-8 text-center">
        <MascotSVG mood="celebrate" size={104} className="animate-mascot-float mx-auto mb-2" />
        <div className="font-black text-xl text-slate-800">辨字完成！</div>
        <Button className="mt-4" onClick={() => { setRoundKey((k) => k + 1); setIdx(0); setFinished(false); setSelected(null); setShowResult(false); }}>
          <RotateCcw size={16} className="mr-1" /> 再来一轮
        </Button>
      </Card>
    );
  }

  const q = shuffled[idx];
  const displaySentence = q.s.replace(/（\s*）/, '___');

  const handleSelect = (opt: string) => {
    if (showResult) return;
    setSelected(opt);
    setShowResult(true);
    const correct = opt === q.a;
    if (correct) playCorrectSound();
    else playWrongSound();
    const mastered = masteryOf(getState(), `cf:${q.s}`) === 'mastered';
    recordAnswer(correct, mastered ? STAR_VALUE_REVIEW : STAR_VALUE_MAIN, 'chinese', { itemId: `cf:${q.s}` });
    onScore?.(correct);
  };

  return (
    <Card className="p-5">
      <div className="text-xs text-gray-400 mb-3 text-center">
        {idx + 1} / {shuffled.length}
        {masteryOf(getState(), `cf:${q.s}`) === 'mastered' && <span className="ml-2 text-amber-600">复习 · 1⭐</span>}
      </div>
      <div className="text-lg text-gray-800 text-center mb-5 leading-relaxed">{displaySentence}</div>
      <div className="grid grid-cols-2 gap-3">
        {q.o.map((opt) => {
          const isCorrect = opt === q.a;
          const isSelected = opt === selected;
          let style = 'bg-gray-50 hover:bg-sky-50 border-gray-100';
          if (showResult && isCorrect) style = 'bg-emerald-50 border-emerald-300 text-emerald-700';
          else if (showResult && isSelected && !isCorrect) style = 'bg-rose-50 border-rose-300 text-rose-700';
          return (
            <button
              key={opt}
              onClick={() => handleSelect(opt)}
              className={`p-4 rounded-xl border-2 font-medium text-lg transition-all ${style}`}
            >
              <div className="flex items-center justify-center gap-1">
                {opt}
                {showResult && isCorrect && <Check size={18} className="text-emerald-500" />}
                {showResult && isSelected && !isCorrect && <X size={18} className="text-rose-500" />}
              </div>
            </button>
          );
        })}
      </div>
      {showResult && (
        <Button className="mt-4 w-full" onClick={() => {
          if (idx + 1 < shuffled.length) { setIdx(idx + 1); setSelected(null); setShowResult(false); }
          else setFinished(true);
        }}>
          下一题
        </Button>
      )}
    </Card>
  );
}

function DuoyinTab({ items }: { items: { z: string; r: [string, string][] }[] }) {
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <Card key={item.z} className="p-4">
          <div className="flex items-start gap-4">
            <div className="text-4xl font-bold text-emerald-600 w-12 text-center shrink-0">{item.z}</div>
            <div className="flex-1 space-y-2">
              {item.r.map(([pinyin, example], i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="text-sm font-bold text-gray-700 bg-emerald-50 px-2 py-1 rounded-lg">{pinyin}</span>
                  <span className="text-sm text-gray-500 flex-1">{example}</span>
                  <button
                    onClick={() => void speakText(example, { lang: 'zh', rate: 0.85 })}
                    className="p-1.5 rounded-full bg-[#DFF5FF] text-[#0B6FA4]"
                    aria-label="朗读例词"
                  >
                    <Volume2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

function LogicTab({ items, onScore }: { items: BankLogic[]; onScore: (correct: boolean) => void }) {
  const [roundKey, setRoundKey] = useState(0);
  const shuffled = useMemo(
    () => pickByPriority(items, (q) => `lg:${q.q}`, items.length),
    // roundKey 变了就重新按优先级挑一轮
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, roundKey],
  );
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [finished, setFinished] = useState(false);

  if (finished || idx >= shuffled.length) {
    return (
      <Card className="p-8 text-center">
        <MascotSVG mood="celebrate" size={104} className="animate-mascot-float mx-auto mb-2" />
        <div className="font-black text-xl text-slate-800">逻辑题完成！</div>
        <Button className="mt-4" onClick={() => { setRoundKey((k) => k + 1); setIdx(0); setFinished(false); setSelected(null); setShowResult(false); }}>
          <RotateCcw size={16} className="mr-1" /> 再来一轮
        </Button>
      </Card>
    );
  }

  const q = shuffled[idx];

  const handleSelect = (opt: string) => {
    if (showResult) return;
    setSelected(opt);
    setShowResult(true);
    const correct = opt === q.a;
    if (correct) playCorrectSound();
    else playWrongSound();
    recordAnswer(correct, STAR_VALUE_MAIN, 'chinese', { itemId: `lg:${q.q}` });
    onScore(correct);
  };

  return (
    <Card className="p-5">
      <div className="text-xs text-gray-400 mb-3 text-center">{idx + 1} / {shuffled.length}</div>
      <div className="text-base font-medium text-gray-800 text-center mb-5">{q.q}</div>
      <div className="space-y-2">
        {q.o.map((opt) => {
          const isCorrect = opt === q.a;
          const isSelected = opt === selected;
          let style = 'bg-gray-50 hover:bg-sky-50 border-gray-100';
          if (showResult && isCorrect) style = 'bg-emerald-50 border-emerald-300';
          else if (showResult && isSelected && !isCorrect) style = 'bg-rose-50 border-rose-300';
          return (
            <button
              key={opt}
              onClick={() => handleSelect(opt)}
              className={`w-full p-3 rounded-xl border-2 text-left font-medium transition-all ${style}`}
            >
              <div className="flex items-center justify-between">
                <span>{opt}</span>
                {showResult && isCorrect && <Check size={18} className="text-emerald-500" />}
                {showResult && isSelected && !isCorrect && <X size={18} className="text-rose-500" />}
              </div>
            </button>
          );
        })}
      </div>
      <div className="mt-4">
        <OfflineSocraticTutor
          key={`logic-${idx}`}
          category="逻辑推理"
          questionText={q.q}
          askText={q.q}
          why={q.why}
          answered={showResult}
          isCorrect={selected === q.a}
          pickedOption={selected}
        />
      </div>
      {showResult && (
        <Button className="mt-4 w-full" onClick={() => {
          if (idx + 1 < shuffled.length) { setIdx(idx + 1); setSelected(null); setShowResult(false); }
          else setFinished(true);
        }}>
          下一题
        </Button>
      )}
    </Card>
  );
}

const ORDER_ROUND = 6;

function shuffleDifferent(sentences: string[]): string[] {
  if (sentences.length <= 1) return [...sentences];
  const arr = [...sentences];
  for (let attempt = 0; attempt < 8; attempt++) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    if (arr.some((s, idx) => s !== sentences[idx])) return arr;
  }
  return [...sentences.slice(1), sentences[0]];
}

function OrderTab({ items, onScore }: { items: BankOrder[]; onScore: (correct: boolean) => void }) {
  const [roundKey, setRoundKey] = useState(0);
  const roundItems = useMemo(
    () => pickByPriority(items, (i) => `ord:${i.id}`, Math.min(ORDER_ROUND, items.length)),
    // roundKey 变了就重新挑一轮
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, roundKey],
  );
  const [idx, setIdx] = useState(0);
  const current = roundItems[idx];

  const pool = useMemo(
    () => (current ? shuffleDifferent(current.sentences) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [current?.id, roundKey],
  );

  const [picked, setPicked] = useState<string[]>([]);
  const [showHint, setShowHint] = useState(false);
  const [checked, setChecked] = useState(false);
  const [finished, setFinished] = useState(false);

  if (items.length === 0) {
    return (
      <Card className="p-8 text-center text-sm text-gray-400">
        排句子题库准备中，请刷新页面后重试。
      </Card>
    );
  }

  if (finished || !current) {
    return (
      <Card className="p-8 text-center">
        <MascotSVG mood="celebrate" size={104} className="animate-mascot-float mx-auto mb-2" />
        <div className="font-black text-xl text-slate-800">排句子通关啦！</div>
        <p className="text-xs text-slate-500 mt-1">连句成段越来越顺手了</p>
        <Button
          className="mt-4"
          onClick={() => {
            setRoundKey((k) => k + 1);
            setIdx(0);
            setPicked([]);
            setShowHint(false);
            setChecked(false);
            setFinished(false);
          }}
        >
          <RotateCcw size={16} className="mr-1" /> 再来一轮
        </Button>
      </Card>
    );
  }

  const remaining = pool.filter((s) => !picked.includes(s));
  const isAllPicked = picked.length === current.sentences.length;
  const isAllCorrect = checked && picked.every((s, i) => s === current.sentences[i]);
  const isMastered = masteryOf(getState(), `ord:${current.id}`) === 'mastered';

  const handlePick = (sentence: string) => {
    if (checked) return;
    setPicked((prev) => [...prev, sentence]);
  };

  const handleRemove = (sentence: string) => {
    if (checked) return;
    setPicked((prev) => prev.filter((s) => s !== sentence));
  };

  const handleCheck = () => {
    if (!isAllPicked || checked) return;
    setChecked(true);
    const correct = picked.every((s, i) => s === current.sentences[i]);
    if (correct) playCorrectSound();
    else playWrongSound();
    recordAnswer(correct, isMastered ? STAR_VALUE_REVIEW : STAR_VALUE_MAIN, 'chinese', { itemId: `ord:${current.id}` });
    onScore(correct);
  };

  const handleNext = () => {
    if (idx + 1 < roundItems.length) {
      setIdx(idx + 1);
      setPicked([]);
      setShowHint(false);
      setChecked(false);
    } else {
      setFinished(true);
    }
  };

  return (
    <Card className="p-5 space-y-4">
      <div className="flex items-center justify-between text-xs text-gray-400">
        <span>
          本轮 {idx + 1} / {roundItems.length} · 题库共 {items.length} 题
          {isMastered && <span className="ml-2 text-amber-600">复习 · 1⭐</span>}
        </span>
        <button
          type="button"
          onClick={() => setShowHint((h) => !h)}
          className="inline-flex items-center gap-1 text-amber-600 font-bold bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full"
        >
          <Lightbulb size={13} /> {showHint ? '收起提示' : '找顺序线索'}
        </button>
      </div>

      <div className="text-center">
        <div className="text-base font-extrabold text-slate-800">《{current.title}》</div>
        <div className="text-xs text-slate-400 mt-0.5">按先后顺序点击下面的句子，连成通顺的一段话</div>
      </div>

      {showHint && (
        <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
          💡 {current.hint}
        </div>
      )}

      {/* 已排好的顺序区 */}
      <div className="space-y-2 bg-sky-50/60 border-2 border-dashed border-sky-200 rounded-2xl p-3 min-h-[112px]">
        <div className="flex items-center justify-between text-xs font-bold text-sky-700">
          <span>我排的顺序（{picked.length} / {current.sentences.length}）</span>
          {!checked && picked.length > 0 && (
            <button
              type="button"
              onClick={() => setPicked([])}
              className="text-slate-400 hover:text-slate-600 underline"
            >
              清空重排
            </button>
          )}
        </div>
        {picked.length === 0 ? (
          <div className="text-xs text-slate-400 text-center py-5">点一点下方的句子，把第 1 句放到这里</div>
        ) : (
          <div className="space-y-2">
            {picked.map((s, i) => {
              const slotOk = checked && s === current.sentences[i];
              const slotWrong = checked && s !== current.sentences[i];
              let cls = 'bg-white border-sky-200 text-slate-800';
              if (slotOk) cls = 'bg-emerald-50 border-emerald-300 text-emerald-800';
              else if (slotWrong) cls = 'bg-rose-50 border-rose-300 text-rose-800';
              return (
                <button
                  key={s}
                  type="button"
                  disabled={checked}
                  onClick={() => handleRemove(s)}
                  className={`w-full text-left p-3 rounded-xl border-2 text-sm leading-relaxed flex items-start gap-2.5 transition-all ${cls}`}
                >
                  <span className="w-6 h-6 rounded-full bg-sky-500 text-white text-xs font-black flex items-center justify-center shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <span className="flex-1">{s}</span>
                  {!checked && <span className="text-[11px] text-slate-400 shrink-0 mt-0.5">点撤回</span>}
                  {slotOk && <Check size={16} className="text-emerald-500 shrink-0 mt-0.5" />}
                  {slotWrong && <X size={16} className="text-rose-500 shrink-0 mt-0.5" />}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 待选句子区 */}
      {remaining.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-bold text-slate-500">待选句子（点击依次排入）</div>
          {remaining.map((s) => (
            <div key={s} className="flex items-stretch gap-2">
              <button
                type="button"
                onClick={() => handlePick(s)}
                className="flex-1 text-left p-3 rounded-xl border-2 border-slate-200 bg-white hover:border-sky-300 hover:bg-sky-50/40 text-sm text-slate-700 leading-relaxed transition-all active:scale-[0.99]"
              >
                {s}
              </button>
              <button
                type="button"
                onClick={() => void speakText(s, { lang: 'zh', rate: 0.9 })}
                className="px-2.5 rounded-xl bg-[#DFF5FF] text-[#0B6FA4] border border-[#9ADCFB] shrink-0 flex items-center justify-center"
                aria-label="朗读句子"
              >
                <Volume2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* 检查结果与解析 */}
      {checked && (
        <div className={`rounded-xl p-3.5 text-sm space-y-2 border-2 ${isAllCorrect ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-amber-50 border-amber-200 text-amber-900'}`}>
          <div className="font-extrabold">
            {isAllCorrect ? '🎉 太棒了，顺序完全正确！' : '差一点点，看看正确的顺序吧：'}
          </div>
          {!isAllCorrect && (
            <ol className="list-decimal list-inside space-y-1 text-xs text-slate-700 bg-white/80 rounded-lg p-2.5">
              {current.sentences.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ol>
          )}
          <div className="text-xs leading-relaxed">🌟 {current.why}</div>
        </div>
      )}

      {/* 底部操作按钮 */}
      {!checked ? (
        <Button className="w-full" disabled={!isAllPicked} onClick={handleCheck}>
          {isAllPicked ? '检查顺序' : `还差 ${current.sentences.length - picked.length} 句未排`}
        </Button>
      ) : (
        <Button className="w-full" onClick={handleNext}>
          {idx + 1 < roundItems.length ? '下一题' : '完成本轮'}
        </Button>
      )}
    </Card>
  );
}
