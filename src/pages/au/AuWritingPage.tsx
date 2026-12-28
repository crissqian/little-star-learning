import { useState } from 'react';
import { Card, Button } from '@/components/ui';
import { PageBanner } from '@/components/PageBanner';
import { useAuBank, type AuWritingPrompt } from '@/lib/auBank';
import { recordAnswer } from '@/lib/useAppState';
import { speakText } from '@/lib/speech';
import { playCorrectSound } from '@/lib/soundFx';
import { todayStr } from '@/lib/defaultState';
import { STAR_VALUE_MAIN } from '@/lib/economy';
import type { AppState } from '@/types';
import { PenTool, Volume2, CheckCircle2, Sparkles, BookOpen } from 'lucide-react';

type FilterType = 'All' | 'Narrative' | 'Persuasive';

export function AuWritingPage({ state }: { state: AppState }) {
  const { data, loading, error } = useAuBank();
  const [filter, setFilter] = useState<FilterType>('All');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const [showModel, setShowModel] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  if (loading) {
    return <div className="py-20 text-center text-sm font-bold text-slate-400">Loading Year 3 Writing Workshop…</div>;
  }
  if (error || !data) {
    return <div className="py-20 text-center text-sm font-bold text-rose-500">{error || 'Failed to load bank'}</div>;
  }

  const todayEarned = state.answerRecords.find((r) => r.date === todayStr())?.starsEarned ?? 0;
  const list = filter === 'All' ? data.writing : data.writing.filter((w) => w.type === filter);
  const active: AuWritingPrompt =
    data.writing.find((w) => w.id === selectedId) ?? list[0] ?? data.writing[0];

  const wordCount = draft
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  const selectPrompt = (p: AuWritingPrompt) => {
    setSelectedId(p.id);
    setDraft('');
    setChecked({});
    setShowModel(false);
    setSavedMsg('');
  };

  const appendStarter = (s: string) => {
    setDraft((prev) => (prev.trim() ? `${prev.trim()}\n\n${s} ` : `${s} `));
  };

  const submitDraft = () => {
    if (wordCount < 20) {
      setSavedMsg(`Keep going! Try writing at least 20 words (currently ${wordCount} words).`);
      return;
    }
    playCorrectSound();
    const earned = recordAnswer(true, STAR_VALUE_MAIN * 2, 'english', {
      itemId: `${active.id}:${todayStr()}`,
    });
    setSavedMsg(
      earned > 0
        ? `Fantastic writing (${wordCount} words)! You earned +${earned}⭐!`
        : `Awesome writing (${wordCount} words) saved for today's practice!`,
    );
  };

  return (
    <div className="space-y-4">
      <PageBanner
        title="Writing Workshop"
        subtitle="Year 3 NAPLAN · Narrative & Persuasive · Plan · Draft · Edit"
        theme="amber"
        mood="happy"
        icon={<PenTool size={15} />}
        right={
          <div className="text-xs font-extrabold text-[#9A5B00] bg-[#FFF5CC] border-2 border-[#FFE066] rounded-full px-3 py-1">
            ⭐ {state.stars} · Today +{todayEarned}
          </div>
        }
      />

      <div className="flex gap-2 overflow-x-auto pb-1">
        {(['All', 'Narrative', 'Persuasive'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setFilter(t)}
            className={`px-4 py-2 rounded-2xl text-xs font-extrabold whitespace-nowrap transition-all ${
              filter === t
                ? 'bg-[#FF9600] text-white border-b-4 border-[#D97E00]'
                : 'bg-white text-slate-500 border-2 border-slate-200 hover:border-amber-300'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Prompt selector pills */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {list.map((p) => {
          const isCurrent = p.id === active.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => selectPrompt(p)}
              className={`px-3 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap border-2 transition-all ${
                isCurrent
                  ? 'bg-amber-50 border-amber-400 text-amber-900'
                  : 'bg-white border-slate-200 text-slate-600 hover:border-amber-200'
              }`}
            >
              <span className="opacity-70 mr-1">[{p.type}]</span>
              {p.title}
            </button>
          );
        })}
      </div>

      {/* Official NAPLAN-style Prompt Card */}
      <Card className="p-5 space-y-4 border-amber-200 bg-amber-50/40">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-block text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 mb-1.5">
              NAPLAN {active.type} Prompt
            </span>
            <h2 className="text-lg font-black text-slate-800">{active.title}</h2>
          </div>
          <button
            type="button"
            onClick={() => speakText(active.prompt, { lang: 'en' })}
            className="shrink-0 inline-flex items-center gap-1 text-xs font-bold text-amber-700 hover:text-amber-900"
          >
            <Volume2 size={14} /> Listen
          </button>
        </div>

        <p className="text-sm font-bold text-slate-700 leading-relaxed bg-white rounded-2xl p-3.5 border border-amber-100">
          {active.prompt}
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="bg-white rounded-2xl p-3.5 border border-slate-100 space-y-1.5">
            <div className="text-xs font-black text-amber-800">Think about:</div>
            <ul className="text-xs text-slate-600 space-y-1 list-disc pl-4">
              {active.thinkAbout.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </div>
          <div className="bg-white rounded-2xl p-3.5 border border-slate-100 space-y-1.5">
            <div className="text-xs font-black text-emerald-700">Remember to (Edit Checklist):</div>
            <div className="space-y-1">
              {active.rememberTo.map((line, i) => (
                <label key={i} className="flex items-start gap-2 text-xs text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(checked[i])}
                    onChange={(e) => setChecked((prev) => ({ ...prev, [i]: e.target.checked }))}
                    className="mt-0.5 accent-emerald-500"
                  />
                  <span className={checked[i] ? 'line-through text-slate-400' : ''}>{line}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* Sentence Starters + Draft Area */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-sm font-black text-slate-800">Your Draft</div>
          <span className="text-xs font-bold text-slate-500">{wordCount} words</span>
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] font-bold text-slate-500">Tap a sentence starter to spark ideas:</div>
          <div className="flex flex-wrap gap-1.5">
            {active.starters.map((s, i) => (
              <button
                key={i}
                type="button"
                onClick={() => appendStarter(s)}
                className="text-left text-xs font-semibold px-3 py-1.5 rounded-xl bg-sky-50 text-sky-800 border border-sky-200 hover:bg-sky-100"
              >
                + {s}
              </button>
            ))}
          </div>
        </div>

        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={7}
          placeholder="Start planning and writing your paragraphs here (at least 20 words to earn stars)..."
          className="w-full rounded-2xl border-2 border-slate-200 focus:border-amber-400 focus:outline-none p-3.5 text-sm leading-relaxed text-slate-800"
        />

        {savedMsg && (
          <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
            <CheckCircle2 size={15} /> {savedMsg}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={submitDraft} size="sm">
            <Sparkles size={14} className="inline mr-1" /> Submit Writing
          </Button>
          <button
            type="button"
            onClick={() => setShowModel((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-extrabold bg-violet-50 text-violet-700 border-2 border-violet-200 hover:bg-violet-100"
          >
            <BookOpen size={14} /> {showModel ? 'Hide High-Scoring Example' : 'See High-Scoring Example'}
          </button>
        </div>
      </Card>

      {/* Model Essay */}
      {showModel && (
        <Card className="p-5 space-y-3 bg-violet-50/50 border-violet-200">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-extrabold text-violet-600">Year 3 Model Example</div>
              <h3 className="text-base font-black text-slate-800">{active.modelEssay.title}</h3>
            </div>
            <button
              type="button"
              onClick={() => speakText(active.modelEssay.paragraphs.join(' '), { lang: 'en' })}
              className="inline-flex items-center gap-1 text-xs font-bold text-violet-700"
            >
              <Volume2 size={14} /> Listen
            </button>
          </div>
          <div className="space-y-2.5 bg-white rounded-2xl p-4 border border-violet-100 text-sm leading-relaxed text-slate-700">
            {active.modelEssay.paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          <div className="space-y-1">
            <div className="text-xs font-black text-violet-800">Why this scores well in NAPLAN:</div>
            <ul className="text-xs text-slate-600 space-y-1 list-disc pl-4">
              {active.modelEssay.highlights.map((h, i) => (
                <li key={i}>{h}</li>
              ))}
            </ul>
          </div>
        </Card>
      )}
    </div>
  );
}
