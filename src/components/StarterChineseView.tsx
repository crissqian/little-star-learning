import { useEffect, useMemo, useState } from 'react';
import { Card, Button } from '@/components/ui';
import { STARTER_CHARS, STARTER_TOPICS, type StarterChar, type StarterTopicId } from '@/lib/starterChinese';
import { speakText, stopSpeaking } from '@/lib/speech';
import { playCorrectSound, playWrongSound } from '@/lib/soundFx';
import { recordAnswer } from '@/lib/useAppState';
import { STAR_VALUE_MAIN } from '@/lib/economy';
import type { AppState } from '@/types';
import { Volume2, Check, X, Sparkles, Eye, EyeOff } from 'lucide-react';

type StarterMode = 'cards' | 'listen' | 'meaning';

function shufflePick<T>(arr: T[], count: number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

export function StarterChineseView({ state }: { state: AppState }) {
  const [mode, setMode] = useState<StarterMode>('cards');
  const [topic, setTopic] = useState<StarterTopicId>('numbers');

  useEffect(() => () => stopSpeaking(), []);

  const topicChars = useMemo(
    () => STARTER_CHARS.filter((c) => c.topic === topic),
    [topic],
  );

  const learnedCount = useMemo(
    () => STARTER_CHARS.filter((c) => Boolean(state.itemLog?.[`st:${c.z}`])).length,
    [state.itemLog],
  );

  return (
    <div className="space-y-4">
      {/* 进度与说明 */}
      <div className="bg-emerald-50/80 border-2 border-emerald-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-sm font-extrabold text-emerald-800">
            🌱 Starter Chinese · 零基础启蒙（60 Core Characters）
          </div>
          <div className="text-xs text-emerald-700/90">
            Tap any character to hear it · Picture clues + English meanings for home learning
          </div>
        </div>
        <div className="text-xs font-extrabold text-emerald-800 bg-white border border-emerald-200 rounded-full px-3 py-1">
          Learned {learnedCount} / {STARTER_CHARS.length}
        </div>
      </div>

      {/* 3 个轻模式：认字卡 / 听音找字 / 看英文找字 */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: 'cards', label: '🃏 Learn Cards · 认字卡' },
            { id: 'listen', label: '🔊 Listen & Tap · 听音找字' },
            { id: 'meaning', label: '💡 Match Meaning · 看英文找字' },
          ] as { id: StarterMode; label: string }[]
        ).map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => { stopSpeaking(); setMode(m.id); }}
            className={`px-4 py-2 rounded-2xl text-sm font-extrabold whitespace-nowrap transition-all ${
              mode === m.id
                ? 'bg-[#58CC02] text-white border-b-4 border-[#46A302]'
                : 'bg-white text-slate-500 border-2 border-slate-200 hover:border-emerald-300'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* 主题选择条 */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {STARTER_TOPICS.map((tp) => {
          const active = topic === tp.id;
          return (
            <button
              key={tp.id}
              type="button"
              onClick={() => { stopSpeaking(); setTopic(tp.id); }}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all ${
                active
                  ? 'bg-sky-100 text-sky-800 border-2 border-sky-400'
                  : 'bg-white text-slate-600 border-2 border-slate-200 hover:border-sky-200'
              }`}
            >
              {tp.emoji} {tp.titleEn} · {tp.titleZh}
            </button>
          );
        })}
      </div>

      {mode === 'cards' && <StarterCards chars={topicChars} state={state} />}
      {mode === 'listen' && <StarterQuiz chars={topicChars} kind="listen" />}
      {mode === 'meaning' && <StarterQuiz chars={topicChars} kind="meaning" />}
    </div>
  );
}

function StarterCards({ chars, state }: { chars: StarterChar[]; state: AppState }) {
  const [selected, setSelected] = useState<StarterChar | null>(null);
  const [learnedLocal, setLearnedLocal] = useState<Set<string>>(new Set());
  const [speaking, setSpeaking] = useState(false);

  // 切换主题时关闭详情卡
  useEffect(() => {
    setSelected(null);
  }, [chars]);

  const isLearned = (z: string) => learnedLocal.has(z) || Boolean(state.itemLog?.[`st:${z}`]);

  const speakChar = (c: StarterChar) => {
    setSpeaking(true);
    void speakText(`${c.z}，${c.word}`, { lang: 'zh', rate: 0.82 }).then(() => setSpeaking(false));
  };

  if (selected) {
    const done = isLearned(selected.z);
    return (
      <Card className="p-6 text-center space-y-4">
        <div className="text-4xl">{selected.emoji}</div>
        <div className="text-8xl font-black text-slate-800 leading-none">{selected.z}</div>
        <div className="space-y-1">
          <div className="text-2xl font-extrabold text-sky-600">{selected.p}</div>
          <div className="text-lg font-extrabold text-slate-700">{selected.en}</div>
        </div>

        <div className="bg-amber-50 border-2 border-amber-200 rounded-2xl p-3 max-w-md mx-auto text-sm text-amber-900 font-semibold">
          💡 {selected.cue}
        </div>

        <div className="bg-sky-50 border-2 border-sky-100 rounded-2xl p-3 max-w-md mx-auto">
          <div className="text-xs font-bold text-sky-600 mb-0.5">Everyday word · 常用词</div>
          <div className="text-xl font-black text-slate-800">{selected.word}</div>
          <div className="text-xs font-bold text-slate-500">
            {selected.wordPinyin} · {selected.wordEn}
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => speakChar(selected)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#1CB0F6] text-white font-extrabold text-sm border-b-4 border-[#118BC6] active:translate-y-[1px]"
          >
            <Volume2 size={16} className={speaking ? 'animate-pulse' : ''} />
            {speaking ? 'Speaking…' : 'Listen · 听发音'}
          </button>

          <Button
            variant={done ? 'secondary' : 'primary'}
            disabled={done}
            onClick={() => {
              setLearnedLocal((s) => new Set(s).add(selected.z));
              playCorrectSound();
              recordAnswer(true, STAR_VALUE_MAIN, 'chinese', { itemId: `st:${selected.z}` });
            }}
          >
            <Sparkles size={15} />
            {done ? 'Learned ✓ 已学会' : `I know it! (+${STAR_VALUE_MAIN}⭐)`}
          </Button>
        </div>

        <div>
          <button
            type="button"
            onClick={() => { stopSpeaking(); setSelected(null); }}
            className="text-xs font-bold text-slate-400 hover:text-slate-600 underline"
          >
            ← Back to list · 返回字表
          </button>
        </div>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
      {chars.map((c) => {
        const done = isLearned(c.z);
        return (
          <button
            key={c.id}
            type="button"
            onClick={() => {
              setSelected(c);
              speakChar(c);
            }}
            className={`relative p-4 rounded-2xl border-2 text-center transition-all hover:-translate-y-0.5 active:translate-y-0 ${
              done
                ? 'bg-emerald-50/70 border-emerald-300'
                : 'bg-white border-slate-200 hover:border-sky-300'
            }`}
          >
            {done && (
              <span className="absolute top-2 right-2 text-[11px] font-black text-emerald-600">✓</span>
            )}
            <div className="text-xl mb-1">{c.emoji}</div>
            <div className="text-4xl font-black text-slate-800">{c.z}</div>
            <div className="text-xs font-extrabold text-sky-600 mt-1">{c.p}</div>
            <div className="text-xs font-bold text-slate-500 truncate">{c.en}</div>
          </button>
        );
      })}
    </div>
  );
}

function StarterQuiz({ chars, kind }: { chars: StarterChar[]; kind: 'listen' | 'meaning' }) {
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [showPinyin, setShowPinyin] = useState(true);
  const [rightCount, setRightCount] = useState(0);

  useEffect(() => {
    setIdx(0);
    setPicked(null);
    setRightCount(0);
  }, [chars, kind]);

  const target = chars[idx % chars.length];

  const options = useMemo(() => {
    if (!target) return [];
    const pool = chars.filter((c) => c.id !== target.id);
    const distractors = shufflePick(pool, 3);
    return shufflePick([target, ...distractors], 4);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target?.id, idx]);

  if (!target) return null;

  const playTarget = () => {
    void speakText(`${target.z}，${target.word}`, { lang: 'zh', rate: 0.82 });
  };

  const choose = (opt: StarterChar) => {
    if (picked !== null) return;
    setPicked(opt.id);
    const ok = opt.id === target.id;
    if (ok) {
      playCorrectSound();
      setRightCount((n) => n + 1);
      recordAnswer(true, STAR_VALUE_MAIN, 'chinese', { itemId: `st:${target.z}` });
    } else {
      playWrongSound();
      recordAnswer(false, 0, 'chinese', { itemId: `st:${target.z}` });
    }
    void speakText(`${target.z}，${target.word}`, { lang: 'zh', rate: 0.85 });
  };

  const next = () => {
    stopSpeaking();
    setPicked(null);
    setIdx((i) => (i + 1) % chars.length);
  };

  return (
    <Card className="p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-500">
        <span>
          {(idx % chars.length) + 1} / {chars.length} · Score: <b className="text-emerald-600">{rightCount}</b>
        </span>
        <button
          type="button"
          onClick={() => setShowPinyin((v) => !v)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
        >
          {showPinyin ? <Eye size={13} /> : <EyeOff size={13} />}
          {showPinyin ? 'Pinyin ON' : 'Pinyin OFF'}
        </button>
      </div>

      {/* 题干区 */}
      <div className="bg-sky-50/80 border-2 border-sky-100 rounded-2xl p-5 text-center space-y-3">
        {kind === 'listen' ? (
          <>
            <div className="text-sm font-extrabold text-sky-700">
              Tap the speaker, then pick the matching character:
            </div>
            <button
              type="button"
              onClick={playTarget}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#1CB0F6] text-white font-extrabold text-base border-b-4 border-[#118BC6] active:translate-y-[1px]"
            >
              <Volume2 size={18} /> Listen · 听发音
            </button>
            <div className="text-xs font-bold text-slate-500">
              Hint: {target.emoji} {target.en}
            </div>
          </>
        ) : (
          <>
            <div className="text-sm font-extrabold text-sky-700">
              Which Chinese character means:
            </div>
            <div className="text-4xl">{target.emoji}</div>
            <div className="text-2xl font-black text-slate-800">{target.en}</div>
            <div className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5 inline-block">
              💡 {target.cue}
            </div>
          </>
        )}
      </div>

      {/* 4 个大按钮 */}
      <div className="grid grid-cols-2 gap-3">
        {options.map((opt) => {
          const isCorrect = opt.id === target.id;
          const isPicked = picked === opt.id;
          let cls = 'bg-white border-2 border-slate-200 hover:border-sky-300 text-slate-800';
          if (picked !== null) {
            if (isCorrect) cls = 'bg-emerald-50 border-2 border-emerald-500 text-emerald-800';
            else if (isPicked) cls = 'bg-rose-50 border-2 border-rose-400 text-rose-700';
            else cls = 'bg-slate-50 border-2 border-slate-100 text-slate-400';
          }
          return (
            <button
              key={opt.id}
              type="button"
              disabled={picked !== null}
              onClick={() => choose(opt)}
              className={`py-4 px-3 rounded-2xl transition-all flex flex-col items-center justify-center gap-1 ${cls}`}
            >
              <div className="text-4xl font-black flex items-center gap-1.5">
                {picked !== null && isCorrect && <Check size={20} />}
                {picked !== null && isPicked && !isCorrect && <X size={20} />}
                <span>{opt.z}</span>
              </div>
              {showPinyin && <div className="text-xs font-extrabold opacity-80">{opt.p}</div>}
            </button>
          );
        })}
      </div>

      {picked !== null && (
        <div
          className={`rounded-2xl p-3.5 text-sm ${
            picked === target.id ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900'
          }`}
        >
          <div className="font-extrabold">
            {picked === target.id
              ? `Awesome! ${target.z} (${target.p}) = ${target.en}`
              : `Good try! "${target.en}" is ${target.z} (${target.p})`}
          </div>
          <div className="text-xs opacity-90 mt-0.5">
            {target.word} ({target.wordPinyin}) · {target.wordEn}
          </div>
          <div className="mt-3">
            <Button onClick={next} size="sm">Next →</Button>
          </div>
        </div>
      )}
    </Card>
  );
}
