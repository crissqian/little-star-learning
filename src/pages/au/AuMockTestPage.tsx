import { useEffect, useMemo, useState } from 'react';
import { Card, Button } from '@/components/ui';
import { PageBanner } from '@/components/PageBanner';
import { useAuBank, type AuBankData } from '@/lib/auBank';
import { recordAnswer } from '@/lib/useAppState';
import { speakText } from '@/lib/speech';
import { playCorrectSound, playWrongSound } from '@/lib/soundFx';
import { STAR_VALUE_MAIN } from '@/lib/economy';
import type { AppState } from '@/types';
import {
  Monitor,
  Flag,
  Clock,
  Eye,
  EyeOff,
  Grid,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Volume2,
  RotateCcw,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';

type MockDomain = 'language' | 'reading' | 'numeracy';
type MockLength = 'mini' | 'full';
type Phase = 'lobby' | 'testing' | 'review' | 'result';

interface MockQuestion {
  id: string;
  domain: MockDomain;
  subtag: string;
  /** Reading 专用左栏文章 */
  passageTitle?: string;
  passageGenre?: string;
  passageText?: string;
  /** 题干 */
  prompt: string;
  /** Spelling 机考支持键盘输入 */
  inputMode?: 'typing' | 'choice';
  wrongWord?: string;
  options: string[];
  answer: string;
  why: string;
  subjectKey: 'chinese' | 'reading' | 'math';
}

function buildMockQuestions(
  bank: AuBankData,
  domain: MockDomain,
  length: MockLength,
): MockQuestion[] {
  if (domain === 'language') {
    const spCount = length === 'mini' ? 6 : 15;
    const grCount = length === 'mini' ? 6 : 15;
    const spQs: MockQuestion[] = bank.spelling.slice(0, spCount).map((s) => ({
      id: s.id,
      domain: 'language',
      subtag: 'Spelling',
      prompt: s.sentence,
      inputMode: 'typing',
      wrongWord: s.wrong,
      options: s.o,
      answer: s.a,
      why: s.why,
      subjectKey: 'chinese',
    }));
    const grQs: MockQuestion[] = bank.grammar.slice(0, grCount).map((g) => ({
      id: g.id,
      domain: 'language',
      subtag: 'Grammar & Punctuation',
      prompt: g.q,
      inputMode: 'choice',
      options: g.o,
      answer: g.a,
      why: g.why,
      subjectKey: 'chinese',
    }));
    return [...spQs, ...grQs];
  }

  if (domain === 'reading') {
    const passages = length === 'mini' ? bank.reading.slice(0, 3) : bank.reading.slice(0, 6);
    const out: MockQuestion[] = [];
    for (const p of passages) {
      p.qs.forEach((q, qi) => {
        out.push({
          id: `${p.id}:${qi}`,
          domain: 'reading',
          subtag: p.genre,
          passageTitle: p.title,
          passageGenre: p.genre,
          passageText: p.text,
          prompt: q.q,
          inputMode: 'choice',
          options: q.o,
          answer: q.a,
          why: q.why,
          subjectKey: 'reading',
        });
      });
    }
    return out;
  }

  // numeracy
  const numCount = length === 'mini' ? 12 : 25;
  return bank.numeracy.slice(0, numCount).map((n) => ({
    id: n.id,
    domain: 'numeracy',
    subtag: n.topic,
    prompt: `${n.title}\n${n.text}`,
    inputMode: 'choice',
    options: n.o,
    answer: n.a,
    why: n.why,
    subjectKey: 'math',
  }));
}

function defaultDurationSec(domain: MockDomain, length: MockLength): number {
  if (length === 'mini') return 15 * 60; // 15 min eye-care friendly mock
  return domain === 'language' ? 40 * 60 : 45 * 60; // Official NAPLAN Year 3 timing
}

function formatClock(sec: number): string {
  const safe = Math.max(0, sec);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function renderSpellingHighlight(sentence: string) {
  const parts = sentence.split(/(\[[^\]]+\])/g);
  return parts.map((part, idx) => {
    if (part.startsWith('[') && part.endsWith(']')) {
      return (
        <span
          key={idx}
          className="mx-0.5 px-2 py-0.5 rounded-lg bg-rose-100 text-rose-700 font-black underline decoration-wavy decoration-rose-400"
        >
          {part.slice(1, -1)}
        </span>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function isAnswerCorrect(q: MockQuestion, raw: string | undefined): boolean {
  if (!raw) return false;
  return raw.trim().toLowerCase() === q.answer.trim().toLowerCase();
}

const DOMAIN_META: Record<
  MockDomain,
  { title: string; badge: string; desc: string; officialMin: number; accent: string }
> = {
  language: {
    title: 'Language Conventions',
    badge: 'Online Test · Typing + Choices',
    desc: 'Type the corrected spelling word (just like real NAPLAN Online!) + Grammar & Punctuation.',
    officialMin: 40,
    accent: 'border-sky-300 bg-sky-50/60',
  },
  reading: {
    title: 'Reading',
    badge: 'Online Test · iPad Split-Screen',
    desc: 'Reading Magazine on the left, questions on the right — practice scrolling and checking clues.',
    officialMin: 45,
    accent: 'border-emerald-300 bg-emerald-50/60',
  },
  numeracy: {
    title: 'Numeracy',
    badge: 'Online Test · Flag & Pacing',
    desc: 'Australian metric units, $AUD money, Chance & Data and word problems under gentle pacing.',
    officialMin: 45,
    accent: 'border-violet-300 bg-violet-50/60',
  },
};

export function AuMockTestPage({ state }: { state: AppState }) {
  const { data, loading, error } = useAuBank();
  const [domain, setDomain] = useState<MockDomain>('reading');
  const [length, setLength] = useState<MockLength>('mini');
  const [phase, setPhase] = useState<Phase>('lobby');
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [showNavGrid, setShowNavGrid] = useState(false);
  const [hideTimer, setHideTimer] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);
  const [totalDuration, setTotalDuration] = useState(15 * 60);
  const [typingFallbackChoice, setTypingFallbackChoice] = useState<Record<string, boolean>>({});
  const [earnedStars, setEarnedStars] = useState(0);

  const questions = useMemo(() => {
    if (!data) return [];
    return buildMockQuestions(data, domain, length);
  }, [data, domain, length]);

  // Countdown timer only during active test or pre-submit review
  useEffect(() => {
    if (phase !== 'testing' && phase !== 'review') return;
    if (secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, secondsLeft]);

  if (loading) {
    return <div className="py-20 text-center text-sm font-bold text-slate-400">Loading NAPLAN Online Simulator…</div>;
  }
  if (error || !data) {
    return <div className="py-20 text-center text-sm font-bold text-rose-500">{error || 'Failed to load bank'}</div>;
  }

  const startMock = (targetDomain: MockDomain, targetLength: MockLength) => {
    const dur = defaultDurationSec(targetDomain, targetLength);
    setDomain(targetDomain);
    setLength(targetLength);
    setIdx(0);
    setAnswers({});
    setFlagged({});
    setTypingFallbackChoice({});
    setShowNavGrid(false);
    setHideTimer(false);
    setTotalDuration(dur);
    setSecondsLeft(dur);
    setEarnedStars(0);
    setPhase('testing');
  };

  const finishAndGrade = () => {
    let gained = 0;
    let correctCount = 0;
    for (const q of questions) {
      const ok = isAnswerCorrect(q, answers[q.id]);
      if (ok) {
        correctCount += 1;
        gained += recordAnswer(true, STAR_VALUE_MAIN, q.subjectKey, { itemId: `mock:${q.id}` });
      } else {
        recordAnswer(false, 0, q.subjectKey, { itemId: `mock:${q.id}`, noPenalty: true });
      }
    }
    setEarnedStars(gained);
    if (correctCount * 2 >= questions.length) playCorrectSound();
    else playWrongSound();
    setPhase('result');
  };

  // ── 1. LOBBY ──
  if (phase === 'lobby') {
    return (
      <div className="space-y-4">
        <PageBanner
          title="NAPLAN Online Mock Test"
          subtitle="iPad Exam Simulator · Split-Screen · Flag for Review · Gentle Timer"
          theme="sky"
          mood="think"
          icon={<Monitor size={15} />}
          right={
            <div className="text-xs font-extrabold text-[#9A5B00] bg-[#FFF5CC] border-2 border-[#FFE066] rounded-full px-3 py-1">
              ⭐ {state.stars}
            </div>
          }
        />

        {/* Mode selector: 15-min eye-care mini mock vs official full length */}
        <Card className="p-4 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <div className="text-sm font-black text-slate-800">1. Choose Mock Length</div>
              <div className="text-xs text-slate-500">
                Start with a 15-minute Mini Mock to build iPad confidence without eye strain.
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setLength('mini')}
                className={`px-3.5 py-2 rounded-2xl text-xs font-extrabold border-2 transition-all ${
                  length === 'mini'
                    ? 'bg-[#1CB0F6] text-white border-[#118BC6] border-b-4'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                15-min Mini Mock (Recommended)
              </button>
              <button
                type="button"
                onClick={() => setLength('full')}
                className={`px-3.5 py-2 rounded-2xl text-xs font-extrabold border-2 transition-all ${
                  length === 'full'
                    ? 'bg-[#1CB0F6] text-white border-[#118BC6] border-b-4'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                Full NAPLAN Timing (40–45 min)
              </button>
            </div>
          </div>
        </Card>

        {/* Three online exam domains */}
        <div className="grid gap-3 md:grid-cols-3">
          {(['reading', 'language', 'numeracy'] as const).map((d) => {
            const meta = DOMAIN_META[d];
            const qCount = buildMockQuestions(data, d, length).length;
            const mins = length === 'mini' ? 15 : meta.officialMin;
            return (
              <Card key={d} className={`p-4 flex flex-col justify-between gap-3 border-2 ${meta.accent}`}>
                <div className="space-y-1.5">
                  <span className="inline-block text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-white text-slate-700 border border-slate-200">
                    {meta.badge}
                  </span>
                  <h3 className="text-base font-black text-slate-800">{meta.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{meta.desc}</p>
                </div>
                <div className="space-y-2 pt-2 border-t border-slate-200/70">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-600">
                    <span>{qCount} questions</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock size={13} /> {mins} min
                    </span>
                  </div>
                  <Button onClick={() => startMock(d, length)} size="sm" className="w-full">
                    Start {meta.title} Mock →
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>

        {/* Helpful Australian NAPLAN Year 3 parent note */}
        <Card className="p-4 bg-amber-50/60 border-amber-200 text-xs text-amber-900 space-y-1">
          <div className="font-black">Parent Tip · Real NAPLAN Year 3 Online Experience</div>
          <p className="leading-relaxed opacity-90">
            In Australia, Year 3 Reading, Language Conventions and Numeracy are completed online on iPads or computers,
            while Year 3 Writing is still done on paper (practise prompts in our Writing Workshop!). Kids can tap{' '}
            <strong>Flag</strong> to skip tricky questions, tap the timer to hide it if it feels stressful, and review
            all flagged answers before clicking <strong>Finish</strong>.
          </p>
        </Card>
      </div>
    );
  }

  // ── 2. TESTING SCREEN (iPad Exam Mode) ──
  if (phase === 'testing') {
    const q = questions[idx];
    if (!q) return null;
    const isFlagged = Boolean(flagged[q.id]);
    const currentAns = answers[q.id] ?? '';
    const answeredCount = questions.filter((item) => Boolean(answers[item.id]?.trim())).length;
    const flaggedCount = questions.filter((item) => Boolean(flagged[item.id])).length;
    const useChoiceForSpelling = Boolean(typingFallbackChoice[q.id]);

    return (
      <div className="space-y-3">
        {/* Official-style Exam Top Bar */}
        <div className="bg-slate-900 text-white rounded-2xl px-4 py-3 flex items-center justify-between gap-2 flex-wrap shadow-sm">
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-black px-2.5 py-1 rounded-lg bg-sky-500 text-white">
              NAPLAN Online
            </span>
            <div className="text-sm font-extrabold">
              {DOMAIN_META[domain].title} · Q{idx + 1}/{questions.length}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Hideable timer just like real NAPLAN Online */}
            <button
              type="button"
              onClick={() => setHideTimer((v) => !v)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-extrabold"
              title="Tap to show or hide timer"
            >
              <Clock size={13} className={secondsLeft < 180 ? 'text-amber-400' : 'text-sky-300'} />
              <span>{hideTimer ? 'Timer hidden' : formatClock(secondsLeft)}</span>
              {hideTimer ? <Eye size={12} /> : <EyeOff size={12} />}
            </button>

            <button
              type="button"
              onClick={() => setShowNavGrid((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-extrabold"
            >
              <Grid size={13} /> Grid ({answeredCount}/{questions.length})
            </button>

            <button
              type="button"
              onClick={() => setPhase('review')}
              className="px-3 py-1 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-xs font-black text-white"
            >
              Review &amp; Finish
            </button>
          </div>
        </div>

        {/* Question Navigator Drawer */}
        {showNavGrid && (
          <Card className="p-4 space-y-2.5 border-slate-300">
            <div className="flex items-center justify-between text-xs font-bold text-slate-600">
              <span>
                Answered: {answeredCount}/{questions.length} · Flagged: {flaggedCount}
              </span>
              <button
                type="button"
                onClick={() => setShowNavGrid(false)}
                className="text-sky-600 font-extrabold"
              >
                Close
              </button>
            </div>
            <div className="grid grid-cols-6 sm:grid-cols-10 gap-1.5">
              {questions.map((item, i) => {
                const isCur = i === idx;
                const isAns = Boolean(answers[item.id]?.trim());
                const isFlg = Boolean(flagged[item.id]);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setIdx(i);
                      setShowNavGrid(false);
                    }}
                    className={`relative py-2 rounded-xl text-xs font-black border-2 transition-all ${
                      isCur
                        ? 'bg-sky-500 text-white border-sky-600'
                        : isAns
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-sky-300'
                    }`}
                  >
                    {i + 1}
                    {isFlg && (
                      <span className="absolute -top-1 -right-1 text-[10px]" title="Flagged">
                        🚩
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </Card>
        )}

        {/* Main Exam Workspace: Split-Screen for Reading on iPad/Desktop */}
        <div className={domain === 'reading' ? 'grid gap-4 lg:grid-cols-2' : ''}>
          {domain === 'reading' && q.passageText && (
            <Card className="p-5 space-y-3 lg:max-h-[62vh] lg:overflow-y-auto border-2 border-emerald-200 bg-emerald-50/20">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    Reading Magazine · {q.passageGenre}
                  </span>
                  <h2 className="text-lg font-black text-slate-800 mt-1">{q.passageTitle}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => speakText(q.passageText ?? '', { lang: 'en' })}
                  className="shrink-0 inline-flex items-center gap-1 text-xs font-bold text-emerald-700"
                >
                  <Volume2 size={14} /> Read
                </button>
              </div>
              <div className="space-y-2.5 text-sm leading-relaxed text-slate-700">
                {q.passageText.split('\n').map((para, pi) => (
                  <p key={pi}>{para}</p>
                ))}
              </div>
            </Card>
          )}

          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                {q.subtag}
              </span>
              <button
                type="button"
                onClick={() => setFlagged((prev) => ({ ...prev, [q.id]: !prev[q.id] }))}
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-xl text-xs font-extrabold border-2 transition-all ${
                  isFlagged
                    ? 'bg-amber-100 border-amber-400 text-amber-800'
                    : 'bg-white border-slate-200 text-slate-500 hover:border-amber-300'
                }`}
              >
                <Flag size={13} /> {isFlagged ? 'Flagged for review' : 'Flag'}
              </button>
            </div>

            {/* Prompt */}
            <div className="bg-slate-50 border-2 border-slate-100 rounded-2xl p-4 space-y-2">
              {q.inputMode === 'typing' ? (
                <>
                  <div className="text-xs font-bold text-slate-500">
                    Type the correct Australian spelling of the highlighted word:
                  </div>
                  <div className="text-lg font-extrabold text-slate-800 leading-relaxed">
                    {renderSpellingHighlight(q.prompt)}
                  </div>
                </>
              ) : (
                <div className="text-base font-extrabold text-slate-800 whitespace-pre-line leading-relaxed">
                  {q.prompt}
                </div>
              )}
              <button
                type="button"
                onClick={() =>
                  speakText(
                    q.inputMode === 'typing'
                      ? q.prompt.replace(/\[[^\]]+\]/g, q.answer)
                      : q.prompt.replace(/___/g, 'blank'),
                    { lang: 'en' },
                  )
                }
                className="inline-flex items-center gap-1 text-xs font-bold text-sky-600 hover:text-sky-800"
              >
                <Volume2 size={14} /> Audio support
              </button>
            </div>

            {/* Answer area: Typing box for NAPLAN Spelling Online, or radio options */}
            {q.inputMode === 'typing' && !useChoiceForSpelling ? (
              <div className="space-y-2.5">
                <input
                  type="text"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  value={currentAns}
                  onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                  placeholder="Type the correct spelling here..."
                  className="w-full rounded-2xl border-2 border-sky-300 focus:border-sky-500 focus:outline-none px-4 py-3 text-lg font-extrabold text-slate-800"
                />
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>Spell-check is turned off, just like real NAPLAN Online.</span>
                  <button
                    type="button"
                    onClick={() => setTypingFallbackChoice((prev) => ({ ...prev, [q.id]: true }))}
                    className="font-extrabold text-sky-600 hover:underline"
                  >
                    Switch to 4 choices
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {q.options.map((opt) => {
                  const selected = currentAns === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                      className={`w-full text-left py-3 px-4 rounded-2xl text-sm font-extrabold border-2 transition-all flex items-center gap-3 ${
                        selected
                          ? 'bg-sky-50 border-sky-500 text-sky-900'
                          : 'bg-white border-slate-200 hover:border-sky-300 text-slate-800'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded-full border-2 shrink-0 flex items-center justify-center ${
                          selected ? 'border-sky-500 bg-sky-500' : 'border-slate-300'
                        }`}
                      >
                        {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        {/* Bottom Exam Bar */}
        <div className="flex items-center justify-between gap-2 bg-white border-2 border-slate-200 rounded-2xl px-4 py-3">
          <button
            type="button"
            disabled={idx === 0}
            onClick={() => setIdx((i) => Math.max(0, i - 1))}
            className="inline-flex items-center gap-1 px-4 py-2 rounded-xl text-sm font-extrabold border-2 border-slate-200 text-slate-700 disabled:opacity-40"
          >
            <ChevronLeft size={16} /> Back
          </button>

          <div className="text-xs font-bold text-slate-500 hidden sm:block">
            {answeredCount} of {questions.length} answered
          </div>

          {idx + 1 < questions.length ? (
            <Button onClick={() => setIdx((i) => i + 1)} size="sm">
              Next <ChevronRight size={15} className="inline ml-0.5" />
            </Button>
          ) : (
            <Button onClick={() => setPhase('review')} size="sm">
              Review &amp; Submit →
            </Button>
          )}
        </div>
      </div>
    );
  }

  // ── 3. PRE-SUBMIT REVIEW SCREEN (Exact NAPLAN Online Check Step) ──
  if (phase === 'review') {
    const unanswered = questions.filter((q) => !answers[q.id]?.trim()).length;
    const flaggedList = questions.filter((q) => flagged[q.id]).length;

    return (
      <Card className="p-6 space-y-5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h2 className="text-xl font-black text-slate-800">Check Your Answers Before Finishing</h2>
            <p className="text-xs text-slate-500">
              Tap any question number to go back and check or change your answer.
            </p>
          </div>
          <div className="text-xs font-extrabold px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700">
            Time left: {formatClock(secondsLeft)}
          </div>
        </div>

        {(unanswered > 0 || flaggedList > 0) && (
          <div className="flex items-start gap-2 rounded-2xl bg-amber-50 border-2 border-amber-200 p-3.5 text-xs font-bold text-amber-900">
            <AlertTriangle size={16} className="shrink-0 mt-0.5 text-amber-600" />
            <div>
              You have <strong>{unanswered}</strong> unanswered question(s) and <strong>{flaggedList}</strong> flagged
              question(s). In real NAPLAN Online, it is always smart to double-check flagged items!
            </div>
          </div>
        )}

        <div className="grid grid-cols-5 sm:grid-cols-8 gap-2">
          {questions.map((q, i) => {
            const isAns = Boolean(answers[q.id]?.trim());
            const isFlg = Boolean(flagged[q.id]);
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => {
                  setIdx(i);
                  setPhase('testing');
                }}
                className={`relative py-2.5 rounded-xl text-xs font-black border-2 transition-all ${
                  isAns
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-700'
                }`}
              >
                Q{i + 1}
                {isFlg && <span className="absolute -top-1 -right-1 text-[11px]">🚩</span>}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setPhase('testing')}
            className="px-4 py-2 rounded-xl text-sm font-extrabold border-2 border-slate-200 text-slate-600"
          >
            ← Keep Checking
          </button>
          <Button onClick={finishAndGrade}>Finish &amp; See Report 🎉</Button>
        </div>
      </Card>
    );
  }

  // ── 4. RESULTS & SKILL DIAGNOSTIC REPORT ──
  const correctTotal = questions.filter((q) => isAnswerCorrect(q, answers[q.id])).length;
  const pct = questions.length > 0 ? Math.round((correctTotal / questions.length) * 100) : 0;
  const usedSec = Math.max(1, totalDuration - secondsLeft);

  const byTag = new Map<string, { right: number; total: number }>();
  for (const q of questions) {
    const cell = byTag.get(q.subtag) ?? { right: 0, total: 0 };
    cell.total += 1;
    if (isAnswerCorrect(q, answers[q.id])) cell.right += 1;
    byTag.set(q.subtag, cell);
  }

  return (
    <div className="space-y-4">
      <Card className="p-6 text-center space-y-3 bg-gradient-to-b from-sky-50 to-white border-2 border-sky-200">
        <Sparkles size={30} className="mx-auto text-sky-500" />
        <div className="text-xs font-extrabold text-sky-700">
          NAPLAN Online Mock Report · {DOMAIN_META[domain].title}
        </div>
        <div className="text-4xl font-black text-slate-900">
          {correctTotal} / {questions.length}{' '}
          <span className="text-xl font-extrabold text-emerald-600">({pct}%)</span>
        </div>
        <div className="text-xs font-bold text-slate-500">
          Time taken: {formatClock(usedSec)} · Stars earned: +{earnedStars}⭐
        </div>
        <div className="pt-2 flex justify-center gap-2 flex-wrap">
          <Button onClick={() => setPhase('lobby')} size="sm">
            Try Another Mock
          </Button>
          <button
            type="button"
            onClick={() => startMock(domain, length)}
            className="inline-flex items-center gap-1 px-4 py-2 rounded-2xl text-xs font-extrabold border-2 border-slate-200 text-slate-600 hover:border-sky-300"
          >
            <RotateCcw size={13} /> Retake This Mock
          </button>
        </div>
      </Card>

      {/* Skill Breakdown */}
      <Card className="p-5 space-y-3">
        <div className="text-sm font-black text-slate-800">Skill Breakdown (Parent View)</div>
        <div className="space-y-2.5">
          {[...byTag.entries()].map(([tag, stat]) => {
            const rate = Math.round((stat.right / stat.total) * 100);
            return (
              <div key={tag} className="space-y-1">
                <div className="flex justify-between text-xs font-bold text-slate-700">
                  <span>{tag}</span>
                  <span>
                    {stat.right}/{stat.total} ({rate}%)
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${rate >= 80 ? 'bg-emerald-500' : rate >= 50 ? 'bg-amber-400' : 'bg-rose-400'}`}
                    style={{ width: `${rate}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Detailed Answer Review */}
      <Card className="p-5 space-y-3">
        <div className="text-sm font-black text-slate-800">Question-by-Question Review</div>
        <div className="space-y-2.5">
          {questions.map((q, i) => {
            const userAns = answers[q.id]?.trim() || '(No answer)';
            const ok = isAnswerCorrect(q, answers[q.id]);
            return (
              <div
                key={q.id}
                className={`rounded-2xl p-3.5 border-2 text-xs space-y-1 ${
                  ok ? 'bg-emerald-50/50 border-emerald-200' : 'bg-rose-50/50 border-rose-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2 font-extrabold text-slate-800">
                  <span>
                    Q{i + 1} · {q.subtag}
                  </span>
                  <span className={`inline-flex items-center gap-1 ${ok ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {ok ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                    {ok ? 'Correct' : 'Needs Review'}
                  </span>
                </div>
                <div className="text-slate-700 font-semibold whitespace-pre-line">{q.prompt}</div>
                <div className="flex flex-wrap gap-3 pt-1">
                  <span>
                    Your answer: <strong>{userAns}</strong>
                  </span>
                  {!ok && (
                    <span className="text-emerald-700">
                      Correct answer: <strong>{q.answer}</strong>
                    </span>
                  )}
                </div>
                <div className="text-slate-500 leading-relaxed">{q.why}</div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
