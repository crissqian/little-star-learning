import { useMemo, useState } from 'react';
import { Card, Button } from '@/components/ui';
import { PageBanner } from '@/components/PageBanner';
import { useAuBank, type AuReadingPassage } from '@/lib/auBank';
import { recordAnswer } from '@/lib/useAppState';
import { speakText } from '@/lib/speech';
import { playCorrectSound, playWrongSound } from '@/lib/soundFx';
import { todayStr } from '@/lib/defaultState';
import { STAR_VALUE_MAIN } from '@/lib/economy';
import type { AppState } from '@/types';
import { BookText, ArrowLeft, Volume2, Check, X, Sparkles } from 'lucide-react';

type GenreFilter = 'All' | AuReadingPassage['genre'];

function splitEnglishSentences(text: string): string[] {
  return text
    .split(/\n+/)
    .flatMap((para) =>
      para
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter(Boolean),
    );
}

export function AuReadingPage({ state }: { state: AppState }) {
  const { data, loading, error } = useAuBank();
  const [genre, setGenre] = useState<GenreFilter>('All');
  const [active, setActive] = useState<AuReadingPassage | null>(null);

  if (loading) {
    return <div className="py-20 text-center text-sm font-bold text-slate-400">Loading Year 3 Reading Magazine…</div>;
  }
  if (error || !data) {
    return <div className="py-20 text-center text-sm font-bold text-rose-500">{error || 'Failed to load bank'}</div>;
  }

  const todayEarned = state.answerRecords.find((r) => r.date === todayStr())?.starsEarned ?? 0;
  const genres: GenreFilter[] = ['All', 'Narrative', 'Information Text', 'Persuasive Letter', 'Recount'];
  const filtered = genre === 'All' ? data.reading : data.reading.filter((p) => p.genre === genre);

  if (active) {
    return <PassageRunner passage={active} onBack={() => setActive(null)} />;
  }

  return (
    <div className="space-y-4">
      <PageBanner
        title="Reading Magazine"
        subtitle="Year 3 NAPLAN · Tap sentences to read carefully before answering"
        theme="emerald"
        mood="happy"
        icon={<BookText size={15} />}
        right={
          <div className="text-xs font-extrabold text-[#9A5B00] bg-[#FFF5CC] border-2 border-[#FFE066] rounded-full px-3 py-1">
            ⭐ {state.stars} · Today +{todayEarned}
          </div>
        }
      />

      <div className="flex gap-2 overflow-x-auto pb-1">
        {genres.map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setGenre(g)}
            className={`px-3.5 py-2 rounded-2xl text-xs font-extrabold whitespace-nowrap transition-all ${
              genre === g
                ? 'bg-[#58CC02] text-white border-b-4 border-[#46A302]'
                : 'bg-white text-slate-500 border-2 border-slate-200 hover:border-[#B6EC8B]'
            }`}
          >
            {g}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {filtered.map((p) => {
          const log = state.itemLog ?? {};
          const doneCount = p.qs.filter((_, idx) => Boolean(log[`${p.id}:${idx}`])).length;
          const allDone = doneCount === p.qs.length;
          return (
            <Card
              key={p.id}
              onClick={() => setActive(p)}
              className="p-4 cursor-pointer hover:border-emerald-300 transition-all space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {p.genre}
                </span>
                <span className={`text-[11px] font-bold ${allDone ? 'text-emerald-600' : 'text-slate-400'}`}>
                  {allDone ? '✓ Completed' : `${doneCount}/${p.qs.length} Qs`}
                </span>
              </div>
              <div className="text-base font-black text-slate-800">{p.title}</div>
              <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">{p.text}</p>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function PassageRunner({ passage, onBack }: { passage: AuReadingPassage; onBack: () => void }) {
  const sentences = useMemo(() => splitEnglishSentences(passage.text), [passage.text]);
  const [readSet, setReadSet] = useState<Set<number>>(() => new Set());
  const [qIdx, setQIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);

  const allRead = readSet.size >= sentences.length;
  const q = passage.qs[qIdx];

  const tapSentence = (i: number) => {
    setReadSet((prev) => {
      const next = new Set(prev);
      next.add(i);
      return next;
    });
    speakText(sentences[i], { lang: 'en' });
  };

  const choose = (opt: string) => {
    if (picked !== null || !q) return;
    setPicked(opt);
    const ok = opt === q.a;
    if (ok) {
      playCorrectSound();
      recordAnswer(true, STAR_VALUE_MAIN, 'reading', { itemId: `${passage.id}:${qIdx}` });
    } else {
      playWrongSound();
      recordAnswer(false, 0, 'reading', { itemId: `${passage.id}:${qIdx}` });
    }
  };

  const nextQ = () => {
    setPicked(null);
    if (qIdx + 1 < passage.qs.length) {
      setQIdx((i) => i + 1);
    } else {
      setFinished(true);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-extrabold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft size={16} /> Back to Magazine
        </button>
        <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
          {passage.genre}
        </span>
      </div>

      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-black text-slate-800">{passage.title}</h2>
          <button
            type="button"
            onClick={() => speakText(passage.text, { lang: 'en' })}
            className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 hover:text-emerald-800"
          >
            <Volume2 size={14} /> Read all
          </button>
        </div>

        <div className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
          {allRead
            ? '✓ Great reading! All sentences checked — answer the questions below.'
            : `Tap each sentence to read aloud (${readSet.size}/${sentences.length}) to unlock the questions:`}
        </div>

        <div className="space-y-2 leading-relaxed">
          {sentences.map((s, i) => {
            const done = readSet.has(i);
            return (
              <button
                key={i}
                type="button"
                onClick={() => tapSentence(i)}
                className={`block w-full text-left px-3 py-2 rounded-xl text-sm font-semibold transition-all border ${
                  done
                    ? 'bg-emerald-50/70 border-emerald-200 text-slate-800'
                    : 'bg-white border-slate-200 hover:border-emerald-300 text-slate-700'
                }`}
              >
                <span className="mr-2 text-[11px] font-extrabold text-emerald-600">{done ? '✓' : '🔊'}</span>
                {s}
              </button>
            );
          })}
        </div>
      </Card>

      {allRead && !finished && q && (
        <Card className="p-5 space-y-3">
          <div className="text-xs font-bold text-slate-500">
            Question {qIdx + 1} of {passage.qs.length}
          </div>
          <div className="text-base font-extrabold text-slate-800">{q.q}</div>

          <div className="space-y-2">
            {q.o.map((opt) => {
              const isCorrect = opt === q.a;
              const isPicked = picked === opt;
              let cls = 'bg-white border-2 border-slate-200 hover:border-emerald-300 text-slate-800';
              if (picked !== null) {
                if (isCorrect) cls = 'bg-emerald-50 border-2 border-emerald-500 text-emerald-800';
                else if (isPicked) cls = 'bg-rose-50 border-2 border-rose-400 text-rose-700';
                else cls = 'bg-slate-50 border-2 border-slate-100 text-slate-400';
              }
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={picked !== null}
                  onClick={() => choose(opt)}
                  className={`w-full text-left py-3 px-4 rounded-2xl text-sm font-extrabold transition-all flex items-center gap-2 ${cls}`}
                >
                  {picked !== null && isCorrect && <Check size={16} className="shrink-0" />}
                  {picked !== null && isPicked && !isCorrect && <X size={16} className="shrink-0" />}
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>

          {picked !== null && (
            <div className={`rounded-2xl p-3.5 text-sm ${picked === q.a ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900'}`}>
              <div className="font-extrabold mb-1">
                {picked === q.a ? 'Brilliant reading comprehension!' : 'Check the clue in the text:'}
              </div>
              <div className="text-xs leading-relaxed opacity-90">{q.why}</div>
              <div className="mt-3">
                <Button onClick={nextQ} size="sm">
                  {qIdx + 1 < passage.qs.length ? 'Next Question →' : 'Finish Passage 🎉'}
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      {finished && (
        <Card className="p-6 text-center space-y-3 bg-emerald-50/70 border-emerald-200">
          <Sparkles size={28} className="mx-auto text-emerald-600" />
          <div className="text-lg font-black text-emerald-900">Passage Complete!</div>
          <p className="text-xs text-emerald-800">You finished "{passage.title}". Ready for another story from the magazine?</p>
          <Button onClick={onBack} size="sm">Back to Reading Magazine</Button>
        </Card>
      )}
    </div>
  );
}
