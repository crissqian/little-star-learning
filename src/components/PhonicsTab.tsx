import { useState } from 'react';
import { Card, Button } from '@/components/ui';
import { MascotSVG } from '@/components/MascotSVG';
import { PhonicsStoryCard } from '@/components/PhonicsStoryCard';
import { SightWordsView } from '@/components/SightWordsView';
import { speakText } from '@/lib/speech';
import { recordAnswer, slotStarStatus } from '@/lib/useAppState';
import { getState } from '@/lib/syncEngine';
import { STAR_VALUE_MAIN } from '@/lib/economy';
import { masteryOf } from '@/lib/itemMemory';
import { playCorrectSound, playWrongSound, playCelebrateSound } from '@/lib/soundFx';
import {
  PHONICS_STAGES,
  PHONICS_QUIZ_KINDS,
  PHONICS_QUIZ_META,
  buildUnitRound,
  buildMixedQuiz,
  type PhonicsUnit,
  type PhonicsQuestion,
  type PhonicsQuizKind,
} from '@/lib/phonics';
import {
  Volume2,
  ChevronLeft,
  Sparkles,
  Star,
  Check,
  X,
  RotateCcw,
  Delete,
  Shuffle,
  BookOpen,
  Layers,
} from 'lucide-react';

export { PHONICS_STAGES } from '@/lib/phonics';

function isPhonicsUnitDone(unit: PhonicsUnit): boolean {
  const log = getState()?.itemLog;
  if (!log || unit.words.length === 0) return false;
  return unit.words.every((w) => (log[`ph:${w.w}`]?.c ?? 0) > 0);
}

interface QuizState {
  title: string;
  subtitle: string;
  questions: PhonicsQuestion[];
  /** 单课闯关时记录是哪一课；混合闯关为 null */
  unit: PhonicsUnit | null;
  /** 混合闯关的选题范围，用于「再来一轮」 */
  pool: PhonicsUnit[] | null;
}

const KIND_ACCENT: Record<PhonicsQuizKind, string> = {
  listen_pick: 'bg-[#FFF1D6] text-[#B85D00]',
  fill_grapheme: 'bg-[#E9F9DB] text-[#3B8C00]',
  minimal_pair: 'bg-[#DFF5FF] text-[#0B6FA4]',
  spell_tiles: 'bg-[#F3E8FF] text-[#6B21A8]',
  sentence_cloze: 'bg-[#FFE5E5] text-[#B91C1C]',
  picture_spell: 'bg-[#FFF1D6] text-[#B85D00]',
  odd_sound: 'bg-[#DFF5FF] text-[#0B6FA4]',
};

/** 把单词按音素块渲染，重点块高亮 */
function ChunkedWord({
  chunks,
  focusIdx,
  className = '',
  focusClass = 'text-[#FF9600]',
}: {
  chunks: string[];
  focusIdx: number;
  className?: string;
  focusClass?: string;
}) {
  return (
    <span className={className}>
      {chunks.map((ch, i) => (
        <span key={`${ch}-${i}`} className={i === focusIdx ? `font-black ${focusClass}` : ''}>
          {ch}
        </span>
      ))}
    </span>
  );
}

export function PhonicsTab({ onEarn }: { onEarn: (stars: number) => void }) {
  /** 两条线：拼读闯关 / 高频词整体认读（互不混池） */
  const [mode, setMode] = useState<'phonics' | 'sight'>('phonics');
  const [selectedStageId, setSelectedStageId] = useState(() => {
    const firstTodo = PHONICS_STAGES.find((st) => st.units.some((u) => !isPhonicsUnitDone(u)));
    return (firstTodo ?? PHONICS_STAGES[0]).id;
  });
  const selectedStage = PHONICS_STAGES.find((s) => s.id === selectedStageId) ?? PHONICS_STAGES[0];

  const [selectedUnit, setSelectedUnit] = useState<PhonicsUnit | null>(null);
  const [wordIdx, setWordIdx] = useState(0);
  const [familyHead, setFamilyHead] = useState<string | null>(null);

  const [quiz, setQuiz] = useState<QuizState | null>(null);
  const [qIdx, setQIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [tilesPicked, setTilesPicked] = useState<{ id: string; ch: string }[]>([]);
  const [result, setResult] = useState<{ ok: boolean; got: number } | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [earnedStars, setEarnedStars] = useState(0);
  const [quizDone, setQuizDone] = useState(false);
  const [roundKey, setRoundKey] = useState(0);
  /** 每次进入页面换一个盐，保证今天和明天第一轮的题型搭配也不一样 */
  const [sessionSalt] = useState(() => Math.random().toString(36).slice(2, 8));

  const speakWord = (text: string, rate = 0.78) => {
    void speakText(text, { lang: 'en', rate });
  };

  const modeSwitch = (
    <div className="flex gap-1.5">
      {([
        ['phonics', '拼读闯关'],
        ['sight', '高频词'],
      ] as const).map(([key, label]) => (
        <button
          key={key}
          onClick={() => {
            setMode(key);
            setQuiz(null);
            setQuizDone(false);
            setSelectedUnit(null);
          }}
          className={`flex-1 py-2 rounded-2xl text-xs font-black transition-all ${
            mode === key
              ? 'bg-[#FF9600] text-white border-b-4 border-[#D97E00]'
              : 'bg-white text-slate-500 border-2 border-slate-200'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );

  /**
   * 点音素积木时的读音。
   * 魔法 e 的 a_e / i_e / o_e / u_e 直接把下划线去掉会读成「ae」两个字母，
   * 所以只念前面那个元音字母 —— 字母名正好就是它施魔法后的长音（a→/eɪ/、i→/aɪ/）。
   */
  const chunkSound = (chunk: string) => chunk.split('_')[0];

  const allUnits = PHONICS_STAGES.flatMap((s) => s.units);
  const learnedUnits = allUnits.filter((u) =>
    u.words.some((w) => (getState()?.itemLog?.[`ph:${w.w}`]?.c ?? 0) > 0),
  );

  const openUnit = (unit: PhonicsUnit) => {
    setSelectedUnit(unit);
    setWordIdx(0);
    setFamilyHead(unit.familyHeads?.[0] ?? null);
    setQuiz(null);
    setQuizDone(false);
  };

  const launchQuiz = (next: QuizState, firstAutoSpeak: boolean) => {
    setQuiz(next);
    setQIdx(0);
    setPicked(null);
    setTilesPicked([]);
    setResult(null);
    setCorrectCount(0);
    setEarnedStars(0);
    setQuizDone(false);
    if (firstAutoSpeak && next.questions[0]?.autoSpeak) {
      speakWord(next.questions[0].autoSpeak, 0.75);
    }
  };

  const startUnitQuiz = (unit: PhonicsUnit) => {
    const nextKey = roundKey + 1;
    setRoundKey(nextKey);
    const questions = buildUnitRound(unit, PHONICS_STAGES, `${unit.id}:${sessionSalt}:r${nextKey}`);
    launchQuiz(
      {
        title: unit.pattern,
        subtitle: `本课闯关 · ${questions.length} 题混搭`,
        questions,
        unit,
        pool: null,
      },
      true,
    );
  };

  const startMixedQuiz = (pool: PhonicsUnit[]) => {
    const nextKey = roundKey + 1;
    setRoundKey(nextKey);
    const questions = buildMixedQuiz(pool, PHONICS_STAGES, `mixed:${sessionSalt}:r${nextKey}`, 8);
    if (questions.length === 0) return;
    launchQuiz(
      {
        title: '混合闯关',
        subtitle: `从学过的 ${pool.length} 课里抽 ${questions.length} 题`,
        questions,
        unit: null,
        pool,
      },
      true,
    );
  };

  const judge = (answerStr: string, q: PhonicsQuestion) => {
    const ok = answerStr === q.answer;
    let got = 0;
    if (ok) {
      playCorrectSound();
      setCorrectCount((c) => c + 1);
      got = recordAnswer(true, STAR_VALUE_MAIN, 'english', { itemId: `ph:${q.word.w}` });
      if (got > 0) {
        setEarnedStars((n) => n + got);
        onEarn(got);
      }
    } else {
      playWrongSound();
      recordAnswer(false, 0, 'english', { itemId: `ph:${q.word.w}` });
    }
    setPicked(answerStr);
    setResult({ ok, got });
  };

  const choose = (opt: string) => {
    const q = quiz?.questions[qIdx];
    if (!q || result) return;
    judge(opt, q);
  };

  const tapTile = (tile: { id: string; ch: string }) => {
    const q = quiz?.questions[qIdx];
    if (!q || result) return;
    if (tilesPicked.some((t) => t.id === tile.id)) return;
    const next = [...tilesPicked, tile];
    setTilesPicked(next);
    if (next.length === q.answer.length) {
      judge(next.map((t) => t.ch).join(''), q);
    }
  };

  const backspaceTile = () => {
    if (result) return;
    setTilesPicked((list) => list.slice(0, -1));
  };

  const nextQuestion = () => {
    if (!quiz) return;
    if (qIdx + 1 >= quiz.questions.length) {
      playCelebrateSound();
      setQuizDone(true);
      return;
    }
    const ni = qIdx + 1;
    const nq = quiz.questions[ni];
    setQIdx(ni);
    setPicked(null);
    setTilesPicked([]);
    setResult(null);
    if (nq.autoSpeak) speakWord(nq.autoSpeak, 0.75);
  };

  /* ---------------- 高频词（独立一条线） ---------------- */
  if (mode === 'sight') {
    return (
      <div className="space-y-3">
        {modeSwitch}
        <SightWordsView onEarn={onEarn} />
      </div>
    );
  }

  /* ---------------- 闯关答题页 ---------------- */
  if (quiz) {
    if (quizDone) {
      const total = quiz.questions.length;
      const rate = total > 0 ? correctCount / total : 0;
      const kindsUsed = Array.from(new Set(quiz.questions.map((q) => q.kind)));
      return (
        <Card className="p-7 text-center space-y-3">
          <MascotSVG
            mood={rate >= 0.75 ? 'celebrate' : 'cheer'}
            size={104}
            className="animate-mascot-float mx-auto"
          />
          <div className="text-xl font-black text-slate-800">「{quiz.title}」闯关完成！</div>
          <div className="text-sm font-bold text-slate-500">
            答对 {correctCount} / {total} 题 · 本轮练了 {kindsUsed.length} 种题型
            {earnedStars > 0 ? ` · +${earnedStars}⭐` : ''}
          </div>
          <div className="flex flex-wrap justify-center gap-1.5 pt-1">
            {kindsUsed.map((k) => (
              <span
                key={k}
                className={`text-[11px] font-black px-2 py-0.5 rounded-full ${KIND_ACCENT[k]}`}
              >
                {PHONICS_QUIZ_META[k].label}
              </span>
            ))}
          </div>
          <div className="flex gap-2 pt-2">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => {
                if (quiz.unit) startUnitQuiz(quiz.unit);
                else if (quiz.pool) startMixedQuiz(quiz.pool);
              }}
            >
              <RotateCcw size={15} className="mr-1.5" /> 换一批题再来
            </Button>
            <Button
              variant="success"
              className="flex-1"
              onClick={() => {
                setQuiz(null);
                setQuizDone(false);
                setSelectedUnit(null);
              }}
            >
              {quiz.unit ? '换下一课' : '返回总览'}
            </Button>
          </div>
        </Card>
      );
    }

    const q = quiz.questions[qIdx];
    const meta = PHONICS_QUIZ_META[q.kind];
    const isChoice = q.kind !== 'spell_tiles';

    const optionClass = (opt: string) => {
      if (!result) {
        return 'bg-white border-slate-200 border-b-4 border-b-slate-300 text-slate-800 hover:border-[#FF9600]';
      }
      if (opt === q.answer) {
        return 'bg-[#E9F9DB] border-[#58CC02] border-b-4 border-b-[#46A302] text-[#317800]';
      }
      if (opt === picked) {
        return 'bg-[#FFE5E5] border-[#FF4B4B] border-b-4 border-b-[#D63636] text-[#B91C1C]';
      }
      return 'bg-slate-50 border-slate-200 border-b-4 border-b-slate-200 text-slate-400';
    };

    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <button
            onClick={() => {
              setQuiz(null);
              setQuizDone(false);
            }}
            className="text-[#D97706] font-extrabold text-sm flex items-center gap-1"
          >
            <ChevronLeft size={16} /> 退出挑战
          </button>
          <span className="text-xs font-extrabold text-slate-400">
            第 {qIdx + 1} / {quiz.questions.length} 题 · 答对 {correctCount}
          </span>
        </div>

        <div className="flex gap-1.5">
          {quiz.questions.map((_, i) => (
            <div
              key={i}
              className={`h-2 flex-1 rounded-full transition-all ${
                i < qIdx ? 'bg-[#58CC02]' : i === qIdx ? 'bg-[#FF9600]' : 'bg-slate-200'
              }`}
            />
          ))}
        </div>

        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className={`text-xs font-black px-3 py-1 rounded-full ${KIND_ACCENT[q.kind]}`}>
              {meta.label}
            </span>
            <span className="text-xs font-bold text-slate-400 truncate">{quiz.title}</span>
          </div>

          {/* 题干 */}
          <div className="text-center space-y-2">
            {q.kind === 'picture_spell' && q.picture && (
              <div>
                <div className="text-5xl">{q.picture.e}</div>
                <div className="text-sm font-extrabold text-slate-500 mt-1">{q.picture.zh}</div>
              </div>
            )}

            {q.kind === 'sentence_cloze' && q.sentence && (
              <div className="bg-[#FFF8EB] border-2 border-[#FFD07F] rounded-2xl p-4 space-y-2">
                <div className="text-lg font-extrabold text-slate-800 leading-relaxed">
                  <span>{q.sentence.before}</span>
                  <span
                    className={`inline-block min-w-[72px] mx-1 px-2 border-b-4 align-bottom text-center ${
                      result
                        ? result.ok
                          ? 'border-[#58CC02] text-[#317800]'
                          : 'border-[#FF4B4B] text-[#B91C1C]'
                        : 'border-[#FF9600] text-[#B85D00]'
                    }`}
                  >
                    {result ? q.answer : '　'}
                  </span>
                  <span>{q.sentence.after}</span>
                </div>
                <div className="text-xs font-bold text-slate-500">{q.sentence.zh}</div>
              </div>
            )}

            {q.kind === 'fill_grapheme' && (
              <div className="space-y-3">
                <button
                  onClick={() => q.speak && speakWord(q.speak, 0.72)}
                  className="w-16 h-16 rounded-full bg-[#FF9600] border-b-4 border-[#D97E00] text-white inline-flex items-center justify-center shadow-md active:translate-y-[2px] active:border-b-2 transition-all"
                >
                  <Volume2 size={28} />
                </button>
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  {q.word.chunks.map((ch, idx) => {
                    const isBlank = idx === q.word.focusIdx;
                    if (isBlank) {
                      return (
                        <span
                          key={`${ch}-${idx}`}
                          className={`min-w-[64px] px-3.5 py-2 rounded-2xl border-2 border-dashed text-2xl font-black ${
                            result
                              ? 'bg-[#E9F9DB] border-[#58CC02] text-[#317800]'
                              : 'bg-[#FFF1D6] border-[#FF9600] text-[#B85D00]'
                          }`}
                        >
                          {result ? ch : '___'}
                        </span>
                      );
                    }
                    return (
                      <span
                        key={`${ch}-${idx}`}
                        className="min-w-[54px] px-3.5 py-2 rounded-2xl border-2 border-b-4 bg-white border-slate-200 border-b-slate-300 text-2xl font-black text-slate-700"
                      >
                        {ch}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {(q.kind === 'listen_pick' || q.kind === 'minimal_pair') && (
              <div className="space-y-2">
                <button
                  onClick={() => q.speak && speakWord(q.speak, 0.72)}
                  className="w-20 h-20 rounded-full bg-[#FF9600] border-b-4 border-[#D97E00] text-white inline-flex items-center justify-center shadow-md active:translate-y-[2px] active:border-b-2 transition-all"
                >
                  <Volume2 size={34} />
                </button>
                <div className="text-xs font-bold text-slate-400">
                  {q.kind === 'minimal_pair' ? '点喇叭再听一次，选出你听到的词' : '点喇叭听单词，选出你听到的那一个'}
                </div>
              </div>
            )}

            {q.kind === 'picture_spell' && (
              <div>
                <button
                  onClick={() => q.speak && speakWord(q.speak, 0.72)}
                  className="inline-flex items-center gap-1 text-xs font-extrabold text-[#B85D00] bg-[#FFF1D6] border border-[#FFD07F] rounded-full px-3 py-1"
                >
                  <Volume2 size={14} /> 听发音
                </button>
              </div>
            )}

            {q.kind === 'spell_tiles' && (
              <div className="space-y-2">
                <div className="flex items-center justify-center gap-2">
                  <span className="text-4xl">{q.word.e}</span>
                  <span className="text-sm font-extrabold text-slate-500">{q.word.zh}</span>
                </div>
                <button
                  onClick={() => q.speak && speakWord(q.speak, 0.72)}
                  className="w-14 h-14 rounded-full bg-[#FF9600] border-b-4 border-[#D97E00] text-white inline-flex items-center justify-center shadow-md active:translate-y-[2px] active:border-b-2 transition-all"
                >
                  <Volume2 size={26} />
                </button>
              </div>
            )}

            <div className="text-xs font-bold text-slate-500">{q.prompt}</div>
          </div>

          {/* 作答区 */}
          {isChoice && (
            <div
              className={`grid gap-2.5 ${
                q.kind === 'sentence_cloze' || q.kind === 'picture_spell' || q.kind === 'odd_sound'
                  ? 'grid-cols-1'
                  : q.kind === 'fill_grapheme'
                    ? 'grid-cols-2'
                    : 'grid-cols-2'
              }`}
            >
              {q.options.map((opt) => {
                const isRight = opt === q.answer;
                const isChosen = picked === opt;
                const chunkInfo = q.optionChunks?.[opt];
                return (
                  <button
                    key={opt}
                    onClick={() => choose(opt)}
                    disabled={Boolean(result)}
                    className={`p-4 rounded-2xl border-2 font-black text-lg transition-all active:translate-y-[1px] ${optionClass(opt)}`}
                  >
                    {chunkInfo ? (
                      <ChunkedWord
                        chunks={chunkInfo.chunks}
                        focusIdx={chunkInfo.focusIdx}
                        className="text-xl"
                        focusClass={result && isRight ? 'text-[#317800]' : 'text-[#FF9600]'}
                      />
                    ) : (
                      <span>{opt}</span>
                    )}
                    {result && isRight && <Check size={16} className="inline ml-1.5" />}
                    {result && isChosen && !isRight && <X size={16} className="inline ml-1.5" />}
                  </button>
                );
              })}
            </div>
          )}

          {q.kind === 'spell_tiles' && q.tiles && (
            <div className="space-y-4">
              <div className="flex items-center justify-center gap-2">
                {Array.from({ length: q.answer.length }).map((_, i) => {
                  const tile = tilesPicked[i];
                  const isRight = result?.ok;
                  return (
                    <span
                      key={i}
                      className={`w-11 h-12 rounded-2xl border-2 border-b-4 flex items-center justify-center text-2xl font-black ${
                        result
                          ? isRight
                            ? 'bg-[#E9F9DB] border-[#58CC02] border-b-[#46A302] text-[#317800]'
                            : 'bg-[#FFE5E5] border-[#FF4B4B] border-b-[#D63636] text-[#B91C1C]'
                          : tile
                            ? 'bg-[#FFF1D6] border-[#FF9600] border-b-[#D97E00] text-[#B85D00]'
                            : 'bg-white border-dashed border-slate-300 border-b-slate-300 text-slate-300'
                      }`}
                    >
                      {tile ? tile.ch : '·'}
                    </span>
                  );
                })}
              </div>
              {!result && (
                <div className="flex flex-wrap justify-center gap-2">
                  {q.tiles.map((tile) => {
                    const used = tilesPicked.some((t) => t.id === tile.id);
                    return (
                      <button
                        key={tile.id}
                        onClick={() => tapTile(tile)}
                        disabled={used}
                        className={`w-11 h-12 rounded-2xl border-2 border-b-4 text-2xl font-black transition-all active:translate-y-[1px] ${
                          used
                            ? 'bg-slate-100 border-slate-200 border-b-slate-200 text-slate-300'
                            : 'bg-white border-slate-300 border-b-slate-400 text-slate-800 hover:border-[#FF9600]'
                        }`}
                      >
                        {tile.ch}
                      </button>
                    );
                  })}
                </div>
              )}
              {!result && tilesPicked.length > 0 && (
                <div className="flex justify-center gap-2">
                  <button
                    onClick={backspaceTile}
                    className="inline-flex items-center gap-1 text-xs font-extrabold text-slate-600 bg-slate-100 border border-slate-200 rounded-full px-3 py-1.5"
                  >
                    <Delete size={14} /> 退一格
                  </button>
                  <button
                    onClick={() => setTilesPicked([])}
                    className="text-xs font-extrabold text-slate-500 bg-slate-100 border border-slate-200 rounded-full px-3 py-1.5"
                  >
                    全部清空
                  </button>
                </div>
              )}
            </div>
          )}

          {/* 答题反馈 */}
          {result && (
            <div
              className={`rounded-2xl p-3.5 border-2 space-y-2 ${
                result.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              <div className="font-black text-sm">
                {result.ok
                  ? result.got > 0
                    ? `🎉 答对啦！+${result.got}⭐`
                    : '🎉 答对啦！今天这一格的星星已经拿满，继续练也能记住'
                  : `没关系，正确答案是「${q.answer}」`}
              </div>
              <div className="text-xs font-bold leading-relaxed">💡 {q.explain}</div>
              {q.kind === 'sentence_cloze' && q.sentence && (
                <button
                  onClick={() =>
                    speakWord(`${q.sentence!.before}${q.answer}${q.sentence!.after}`, 0.8)
                  }
                  className="inline-flex items-center gap-1 text-xs font-extrabold text-[#B85D00] bg-white border border-[#FFD07F] rounded-full px-3 py-1"
                >
                  <Volume2 size={14} /> 听整句
                </button>
              )}
              <Button variant="success" className="w-full" onClick={nextQuestion}>
                {qIdx + 1 < quiz.questions.length ? '下一题 →' : '看本轮结果'}
              </Button>
            </div>
          )}
        </Card>
      </div>
    );
  }

  /* ---------------- 单元学习页 ---------------- */
  if (selectedUnit) {
    const curWord = selectedUnit.words[wordIdx];
    const learnedCount = selectedUnit.words.filter(
      (w) => (getState()?.itemLog?.[`ph:${w.w}`]?.c ?? 0) > 0,
    ).length;

    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setSelectedUnit(null)}
            className="text-[#D97706] font-extrabold text-sm flex items-center gap-1"
          >
            <ChevronLeft size={16} /> 全部拼读课
          </button>
          <span className="text-xs font-extrabold text-slate-400">
            词卡 {wordIdx + 1} / {selectedUnit.words.length}
            {learnedCount > 0 ? ` · 已学 ${learnedCount}` : ''}
          </span>
        </div>

        {/* 规律卡 */}
        <Card className="p-3.5 bg-[#FFF8EB] border-[#FFD07F]">
          <div className="flex items-center gap-2.5">
            <MascotSVG mood="cheer" size={48} className="shrink-0" />
            <div>
              <div className="text-xs font-black text-[#B85D00]">{selectedUnit.pattern}</div>
              <div className="text-xs font-bold text-slate-600 leading-relaxed mt-0.5">
                {selectedUnit.ruleTip}
              </div>
            </div>
          </div>
        </Card>

        {/* 音素拼装互动卡 */}
        <Card className="p-5 text-center space-y-4">
          <div className="text-5xl">{curWord.e}</div>
          <div className="flex items-center justify-center gap-2 flex-wrap">
            {curWord.chunks.map((ch, idx) => {
              const isFocus = idx === curWord.focusIdx;
              return (
                <button
                  key={`${ch}-${idx}`}
                  onClick={() => speakWord(chunkSound(ch), 0.65)}
                  className={`min-w-[54px] px-3.5 py-2.5 rounded-2xl border-2 border-b-4 text-2xl font-black transition-all active:translate-y-[2px] ${
                    isFocus
                      ? 'bg-[#FFF1D6] border-[#FF9600] border-b-[#D97E00] text-[#B85D00]'
                      : 'bg-white border-slate-200 border-b-slate-300 text-slate-700 hover:border-[#1CB0F6]'
                  }`}
                >
                  {ch}
                </button>
              );
            })}
          </div>
          <div className="text-[11px] font-bold text-slate-400">
            点单个积木听这一块的读音，再点下面按钮把整词拼起来读
          </div>

          <div className="flex items-center justify-center gap-3">
            <Button variant="primary" onClick={() => speakWord(curWord.w, 0.72)}>
              <Volume2 size={18} className="mr-1.5" /> 拼在一起读：{curWord.w}
            </Button>
          </div>
          <div className="text-sm font-extrabold text-slate-500">中文意思：{curWord.zh}</div>

          <div className="flex items-center justify-between pt-1">
            <Button
              size="sm"
              variant="secondary"
              disabled={wordIdx === 0}
              onClick={() => setWordIdx((i) => Math.max(0, i - 1))}
            >
              上一个
            </Button>
            <div className="flex gap-1.5">
              {selectedUnit.words.map((w, i) => (
                <button
                  key={w.w}
                  onClick={() => setWordIdx(i)}
                  className={`w-2.5 h-2.5 rounded-full transition-all ${
                    i === wordIdx ? 'bg-[#FF9600] w-5' : 'bg-slate-200'
                  }`}
                />
              ))}
            </div>
            <Button
              size="sm"
              variant="secondary"
              disabled={wordIdx >= selectedUnit.words.length - 1}
              onClick={() =>
                setWordIdx((i) => Math.min(selectedUnit.words.length - 1, i + 1))
              }
            >
              下一个
            </Button>
          </div>
        </Card>

        {/* 词族换头魔法（如果有） */}
        {selectedUnit.familySuffix && selectedUnit.familyHeads && (
          <Card className="p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-[#0B6FA4] inline-flex items-center gap-1">
                <Sparkles size={13} /> 词族换头魔法（-{selectedUnit.familySuffix}）
              </span>
              <span className="text-[11px] font-bold text-slate-400">点首字母变出新词并朗读</span>
            </div>
            <div className="flex items-center justify-center gap-2 py-2 bg-[#F0FAFF] rounded-2xl border border-[#9ADCFB]">
              <span className="text-3xl font-black text-[#118BC6]">
                {familyHead ?? selectedUnit.familyHeads[0]}
              </span>
              <span className="text-3xl font-black text-[#FF9600]">
                + {selectedUnit.familySuffix}
              </span>
              <span className="text-2xl font-black text-slate-300">=</span>
              <button
                onClick={() =>
                  speakWord(
                    `${familyHead ?? selectedUnit.familyHeads![0]}${selectedUnit.familySuffix}`,
                    0.72,
                  )
                }
                className="px-4 py-1.5 rounded-2xl bg-white border-2 border-[#84D8FF] text-2xl font-black text-slate-800 inline-flex items-center gap-1.5"
              >
                {`${familyHead ?? selectedUnit.familyHeads[0]}${selectedUnit.familySuffix}`}
                <Volume2 size={16} className="text-[#1CB0F6]" />
              </button>
            </div>
            <div className="flex gap-2 justify-center">
              {selectedUnit.familyHeads.map((h) => (
                <button
                  key={h}
                  onClick={() => {
                    setFamilyHead(h);
                    speakWord(`${h}${selectedUnit.familySuffix}`, 0.72);
                  }}
                  className={`px-4 py-2 rounded-xl border-2 text-base font-black transition-all ${
                    familyHead === h
                      ? 'bg-[#1CB0F6] border-[#118BC6] text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-[#1CB0F6]'
                  }`}
                >
                  {h}
                </button>
              ))}
            </div>
          </Card>
        )}

        {/* 拼读小剧场：本课短句 */}
        <Card className="p-4 space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-black text-[#B85D00]">
            <BookOpen size={13} /> 拼读小剧场 · 把单词放进句子里读
          </div>
          <div className="space-y-2">
            {selectedUnit.sentences.map((s) => (
              <div
                key={s.text}
                className="flex items-center justify-between gap-2 bg-[#FFF8EB] border border-[#FFD07F] rounded-2xl px-3 py-2"
              >
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-slate-800 leading-snug">{s.text}</div>
                  <div className="text-[11px] font-bold text-slate-500">{s.zh}</div>
                </div>
                <button
                  onClick={() => speakWord(s.text, 0.78)}
                  className="shrink-0 w-9 h-9 rounded-full bg-white border-2 border-[#FFD07F] text-[#B85D00] inline-flex items-center justify-center"
                  aria-label="朗读句子"
                >
                  <Volume2 size={16} />
                </button>
              </div>
            ))}
          </div>
        </Card>

        <Button variant="success" size="lg" className="w-full" onClick={() => startUnitQuiz(selectedUnit)}>
          <RotateCcw size={16} className="mr-1.5" /> 练会了！开始本课闯关（8 题 · +⭐）
        </Button>
      </div>
    );
  }

  /* ---------------- 总览与选课页 ---------------- */
  const totalWords = allUnits.reduce((n, u) => n + u.words.length, 0);
  const totalPairs = allUnits.reduce((n, u) => n + u.minimalPairs.length, 0);
  const totalSentences = allUnits.reduce((n, u) => n + u.sentences.length, 0);

  // 今天自然拼读这一格的星星进度（只读展示，规则在 economy.ts，不动）
  const phonicsSlot = slotStarStatus(getState(), 'english').find((s) => s.key === 'phonics');
  const starEarned = phonicsSlot?.earned ?? 0;
  const starCap = phonicsSlot?.cap ?? 4;
  const starRemaining = phonicsSlot?.remaining ?? starCap;

  // 顶部大按钮的落点：第一课还没学完的课；全部学完就带第一课去复习
  const nextUnit = allUnits.find((u) => !isPhonicsUnitDone(u)) ?? null;
  const targetUnit = nextUnit ?? allUnits[0];
  const targetStage =
    PHONICS_STAGES.find((st) => st.units.some((u) => u.id === targetUnit.id)) ?? PHONICS_STAGES[0];

  return (
    <div className="space-y-3">
      {modeSwitch}

      {/* ① 唯一主入口：闯关得星。孩子第一眼看到的就是这里 */}
      <Card className="p-4 bg-gradient-to-br from-[#FFF8E1] via-[#FFFDF5] to-[#FFF1D6] border-[#FFC800] space-y-3">
        <div className="flex items-center gap-3">
          <MascotSVG
            mood={starRemaining > 0 ? 'cheer' : 'celebrate'}
            size={54}
            className="shrink-0"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-base font-black text-[#9A5B00] inline-flex items-center gap-1">
                <Star size={17} className="fill-[#FFC800] text-[#E4A100]" /> 闯关得星
              </span>
              <span className="shrink-0 text-xs font-black text-[#FF9600]">
                今天已拿 {starEarned}/{starCap} ⭐
              </span>
            </div>
            <div className="text-xs font-bold text-slate-600 mt-1">
              {starRemaining > 0
                ? `每课 8 道题，答对就 +⭐ · 今天还能拿 ${starRemaining} 颗`
                : `今天的 ${starCap} 颗星已经拿满啦，继续练也记得更牢`}
            </div>
          </div>
        </div>

        <div className="flex gap-1.5">
          {Array.from({ length: starCap }).map((_, i) => (
            <div
              key={i}
              className={`h-2 flex-1 rounded-full ${i < starEarned ? 'bg-[#FFC800]' : 'bg-[#FFE9B0]'}`}
            />
          ))}
        </div>

        <Button
          variant="success"
          size="lg"
          className="w-full"
          onClick={() => {
            setSelectedStageId(targetStage.id);
            openUnit(targetUnit);
          }}
        >
          <Star size={18} className="mr-1.5 fill-current" />
          {nextUnit
            ? `开始${targetStage.stageNum} · ${targetUnit.pattern} →`
            : `去复习：${targetUnit.pattern} →`}
        </Button>
      </Card>

      {/* ② 选阶段 */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {PHONICS_STAGES.map((st) => {
          const active = selectedStage.id === st.id;
          return (
            <button
              key={st.id}
              onClick={() => setSelectedStageId(st.id)}
              className={`px-3 py-2 rounded-2xl text-xs font-extrabold whitespace-nowrap transition-all ${
                active
                  ? `${st.badgeBg} text-white border-b-4 border-black/20`
                  : 'bg-white text-slate-600 border-2 border-slate-200'
              }`}
            >
              {st.stageNum}
            </button>
          );
        })}
      </div>

      {/* 当前阶段说明：压成两行小字，不再单独占一张大卡 */}
      <div className={`rounded-xl border px-3.5 py-2 ${selectedStage.color}`}>
        <div className="text-xs font-black">
          {selectedStage.stageNum} · {selectedStage.title}
        </div>
        <div className="text-[11px] font-bold opacity-80 mt-0.5">{selectedStage.subtitle}</div>
      </div>

      {/* ③ 课程单元列表：每一课都是一条得星路；未学排前，已学沉底可复习 */}
      {(() => {
        const indexed = selectedStage.units.map((u, idx) => ({
          u,
          idx,
          done: isPhonicsUnitDone(u),
        }));
        const todo = indexed.filter((x) => !x.done);
        const doneList = indexed.filter((x) => x.done);
        const renderUnit = ({ u, idx, done }: { u: PhonicsUnit; idx: number; done: boolean }) => {
          const mastered = u.words.filter(
            (w) => masteryOf(getState(), `ph:${w.w}`) === 'mastered',
          ).length;
          return (
            <button
              key={u.id}
              onClick={() => openUnit(u)}
              className={`w-full text-left p-4 rounded-2xl border-2 border-b-4 transition-all active:translate-y-[2px] active:border-b-2 ${
                done
                  ? 'border-slate-200 border-b-slate-300 bg-slate-50/90 opacity-85 hover:border-[#FF9600]'
                  : 'border-slate-200 border-b-slate-300 bg-white hover:border-[#FF9600] hover:bg-[#FFF8EB]'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`shrink-0 w-9 h-9 rounded-2xl text-sm font-black flex items-center justify-center ${
                      done ? 'bg-slate-200 text-slate-500' : `${selectedStage.badgeBg} text-white`
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`font-extrabold text-sm ${done ? 'text-slate-500' : 'text-slate-800'}`}
                      >
                        {u.pattern}
                      </span>
                      {done && (
                        <span className="shrink-0 inline-flex items-center gap-0.5 text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200">
                          <Check size={11} /> 已学
                        </span>
                      )}
                      {mastered > 0 && (
                        <span className="shrink-0 text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#FFF1D6] text-[#B85D00] border border-[#FFD07F]">
                          掌握 {mastered}/{u.words.length}
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-bold text-slate-400 mt-0.5 truncate">
                      例词：{u.words.slice(0, 4).map((w) => `${w.e} ${w.w}`).join(' · ')} ·{' '}
                      {u.words.length} 词
                    </div>
                  </div>
                </div>
                <span
                  className={`shrink-0 text-xs font-extrabold px-2.5 py-1 rounded-full ${
                    done
                      ? 'text-[#B85D00] bg-[#FFF1D6]'
                      : 'text-[#7A4400] bg-gradient-to-b from-[#FFD836] to-[#FFC800] border-2 border-[#E5A400] shadow-[0_2px_0_0_#E5A400]'
                  }`}
                >
                  {done ? '去复习 →' : '⭐ 闯关得星'}
                </span>
              </div>
            </button>
          );
        };
        return (
          <div className="space-y-2.5">
            {todo.map(renderUnit)}
            {todo.length > 0 && doneList.length > 0 && (
              <div className="flex items-center gap-2 pt-2 pb-1 text-xs font-bold text-slate-400">
                <div className="h-px flex-1 bg-slate-200" />
                <span>已学过 · 点击可复习（{doneList.length} 课）</span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>
            )}
            {doneList.map(renderUnit)}
          </div>
        );
      })()}

      {/* ③.5 本阶小故事：从「词」走到「一段话」 */}
      <PhonicsStoryCard key={selectedStage.id} stage={selectedStage} onEarn={onEarn} />

      {/* ④ 混合闯关：进阶得星路，放在课程列表下面 */}
      {learnedUnits.length >= 2 && (
        <Card className="p-3.5 bg-gradient-to-r from-[#F3E8FF] via-white to-white border-[#D8B4FE]">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-sm font-black text-[#6B21A8] flex items-center gap-1.5 flex-wrap">
                <span className="inline-flex items-center gap-1">
                  <Shuffle size={14} /> 混合闯关
                </span>
                <span className="text-[11px] font-extrabold text-[#7A4400] bg-[#FFE9B0] border border-[#FFD07F] px-1.5 py-0.5 rounded-full">
                  ⭐ 也拿星
                </span>
              </div>
              <div className="text-xs font-bold text-slate-500 mt-0.5">
                从学过的 {learnedUnits.length} 课里抽 8 题，题型混着来，不怕做腻
              </div>
            </div>
            <Button size="sm" onClick={() => startMixedQuiz(learnedUnits)}>
              开闯 →
            </Button>
          </div>
        </Card>
      )}

      {/* 课程信息与规则：压到最底部做小字 */}
      <div className="text-center text-[11px] font-bold text-slate-400 space-y-1 pt-1">
        <div>
          Phonics 3.0 · {totalWords} 个词 · {totalPairs} 组辨音对 · {totalSentences} 个拼读句 ·{' '}
          {PHONICS_QUIZ_KINDS.length} 种题型轮换
        </div>
        <div className="flex items-center justify-center gap-1.5">
          <Layers size={12} /> 每课闯关 8 题；再来一轮会换一批词和题型搭配
        </div>
      </div>
    </div>
  );
}
