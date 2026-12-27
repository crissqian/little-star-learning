import { useState, useRef, useEffect } from 'react';
import type { AppState, JournalEntry, VoiceNote, StudioStageType } from '@/types';
import { Card, Button, StarBadge } from '@/components/ui';
import { PageBanner } from '@/components/PageBanner';
import { updateState } from '@/lib/syncEngine';
import { genId, weekLabel, todayStr } from '@/lib/defaultState';
import { VoiceRecorder, isRecordingSupported, type RecordingResult } from '@/lib/voiceUtils';
import { startListening, isSpeechRecognitionSupported, type ListenHandle } from '@/lib/speechRecognition';
import { speakText, stopSpeaking } from '@/lib/speech';
import { playCelebrateSound } from '@/lib/soundFx';
import { MascotSVG } from '@/components/MascotSVG';
import { PetSVG } from '@/components/PetSVG';
import {
  STUDIO_STAGES,
  getStageMeta,
  getDailyPrompt,
  evaluateStudioPerformance,
  type StudioPrompt,
  type StudioEvaluation,
} from '@/lib/expressionStudio';
import {
  JOURNAL_STAR_MAX,
  JOURNAL_MIN_CHARS,
  journalStarsForScore,
} from '@/lib/economy';
import { hasSubmittedJournalToday, grantSideIncome, revokeJournalIncome, sideQuotaLeft } from '@/lib/sideIncome';
import { getUiLang, t, studioStageText, defaultVoiceLang, type VoiceLang } from '@/lib/i18n';
import {
  Mic,
  Square,
  Save,
  Trash2,
  Play,
  Pause,
  Volume2,
  RefreshCw,
  Radio,
  Sparkles,
  CheckCircle2,
  Clock,
} from 'lucide-react';

interface JournalPageProps {
  state: AppState;
}

const moodEmojis = ['😄', '🥳', '🤩', '😊', '🤔', '😮', '😌', '💪'];
const MAX_RECORD_MS = 60000;
const MIN_VOICE_ONLY_MS = 8000;

/** 数「有效字数」：去掉所有空白再算，避免孩子拿空格凑数 */
function countChars(t: string): number {
  return t.replace(/\s/g, '').length;
}

function findVoiceNoteForEntry(entry: JournalEntry, notes: VoiceNote[]): VoiceNote | undefined {
  if (entry.voiceNoteId) {
    const exact = notes.find((n) => n.id === entry.voiceNoteId);
    if (exact) return exact;
  }
  return notes.find((n) => n.kind === 'journal' && n.word.includes(entry.weekLabel));
}

export function JournalPage({ state }: JournalPageProps) {
  const lang = getUiLang(state);
  const [voiceLang, setVoiceLang] = useState<VoiceLang>(() => defaultVoiceLang(lang));
  const [selectedStage, setSelectedStage] = useState<StudioStageType>('news');
  const [promptOffset, setPromptOffset] = useState(0);
  const currentPrompt: StudioPrompt = getDailyPrompt(selectedStage, promptOffset);
  const stageMeta = getStageMeta(selectedStage);
  const stageName = (m: { id: string; name: string }) => studioStageText(lang, m.id, 'name', m.name);
  const stageShort = (m: { id: string; shortName: string }) => studioStageText(lang, m.id, 'shortName', m.shortName);
  const stageTagline = (m: { id: string; tagline: string }) => studioStageText(lang, m.id, 'tagline', m.tagline);

  const [editing, setEditing] = useState<JournalEntry | null>(null);
  const [composing, setComposing] = useState(false);
  const [activePrompt, setActivePrompt] = useState<StudioPrompt>(currentPrompt);

  const [text, setText] = useState('');
  const [mood, setMood] = useState('😄');
  const [broadcasting, setBroadcasting] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [voiceOnlyMode, setVoiceOnlyMode] = useState(false);

  const [dictating, setDictating] = useState(false);
  const [dictateInterim, setDictateInterim] = useState('');
  const [journalClip, setJournalClip] = useState<RecordingResult | null>(null);

  const [playingId, setPlayingId] = useState<string | null>(null);
  const [speakingDirector, setSpeakingDirector] = useState(false);
  const [error, setError] = useState('');
  const [unsupported, setUnsupported] = useState(false);
  const [toast, setToast] = useState('');
  const [celebration, setCelebration] = useState<{
    evalRes: StudioEvaluation;
    earned: number;
    wantStars: number;
    quotaFull: boolean;
    stageName: string;
    promptTitle: string;
  } | null>(null);

  const recorderRef = useRef<VoiceRecorder | null>(null);
  const dictateRef = useRef<ListenHandle | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!isRecordingSupported()) setUnsupported(true);
  }, []);

  // 语音转写语言默认跟随界面语言（zh → zh-CN，en → en-AU）
  useEffect(() => {
    setVoiceLang(defaultVoiceLang(lang));
  }, [lang]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const audioEl = audioRef.current;
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      recorderRef.current?.cancel();
      dictateRef.current?.cancel();
      stopSpeaking();
      if (audioEl) {
        audioEl.pause();
        audioEl.src = '';
      }
    };
  }, []);

  const stopAudioPlayback = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setPlayingId(null);
  };

  const togglePlayDataUrl = (id: string, dataUrl: string) => {
    if (!audioRef.current) return;
    stopSpeaking();
    setSpeakingDirector(false);

    if (playingId === id) {
      stopAudioPlayback();
      return;
    }
    audioRef.current.src = dataUrl;
    audioRef.current.onended = () => setPlayingId(null);
    audioRef.current.onerror = () => {
      setPlayingId(null);
      setToast(t(lang, 'journal.errPlay'));
    };
    setPlayingId(id);
    void audioRef.current.play().catch(() => {
      setPlayingId(null);
      setToast(t(lang, 'journal.errAutoplay'));
    });
  };

  const speakDirectorBrief = async (prompt: StudioPrompt) => {
    stopAudioPlayback();
    if (speakingDirector) {
      stopSpeaking();
      setSpeakingDirector(false);
      return;
    }
    setSpeakingDirector(true);
    const script = `${getStageMeta(prompt.stage).name}开播啦！今天的通告是：${prompt.title}。${prompt.brief} 你可以照着三张提词卡来说：第一，${prompt.cueCards[0].replace(/^①\s*/, '')}；第二，${prompt.cueCards[1].replace(/^②\s*/, '')}；第三，${prompt.cueCards[2].replace(/^③\s*/, '')}。`;
    await speakText(script, { lang: 'zh', rate: 0.96 });
    setSpeakingDirector(false);
  };

  const openStudio = (promptToUse: StudioPrompt, editExisting = false) => {
    stopSpeaking();
    stopAudioPlayback();
    setSpeakingDirector(false);
    const existing = editExisting ? state.journals.find((j) => j.weekLabel === weekLabel()) || null : null;
    setEditing(existing);
    setActivePrompt(promptToUse);
    setText(existing?.text || '');
    setMood(existing?.mood || '😄');
    setError('');
    setJournalClip(null);
    setElapsedSec(0);
    setVoiceOnlyMode(false);
    setDictateInterim('');
    setCelebration(null);
    setComposing(true);
  };

  const closeStudio = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    recorderRef.current?.cancel();
    recorderRef.current = null;
    dictateRef.current?.cancel();
    dictateRef.current = null;
    stopSpeaking();
    stopAudioPlayback();
    setSpeakingDirector(false);
    setBroadcasting(false);
    setDictating(false);
    setDictateInterim('');
    setComposing(false);
    setEditing(null);
    setText('');
    setJournalClip(null);
    setError('');
  };

  const clearTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  /** 一键开播：同步启动真实录音 + 中文连续语音转字幕（任一受限时自动降级，不中断播报） */
  const startBroadcast = async () => {
    setError('');
    stopSpeaking();
    stopAudioPlayback();
    setSpeakingDirector(false);

    if (dictating && dictateRef.current) {
      dictateRef.current.cancel();
      dictateRef.current = null;
      setDictating(false);
    }

    setJournalClip(null);
    setDictateInterim('');
    setElapsedSec(0);
    setVoiceOnlyMode(false);

    let recorderStarted = false;
    if (isRecordingSupported()) {
      const recorder = new VoiceRecorder();
      recorderRef.current = recorder;
      try {
        await recorder.start();
        recorderStarted = true;
      } catch {
        recorderRef.current = null;
        setError(t(lang, 'journal.errMic'));
        return;
      }
    }

    // 同步尝试开启连续语音转文字（部分移动浏览器独占麦克风时自动平滑降级为纯录音）
    let sttStarted = false;
    if (isSpeechRecognitionSupported()) {
      const handle = startListening({
        lang: voiceLang,
        durationMs: MAX_RECORD_MS,
        continuous: true,
      });
      if (handle) {
        handle.onInterim = (t) => setDictateInterim(t);
        dictateRef.current = handle;
        sttStarted = true;
      }
    }

    if (!recorderStarted && !sttStarted) {
      setError(t(lang, 'journal.errUnsupported'));
      return;
    }

    setVoiceOnlyMode(recorderStarted && !sttStarted);
    setBroadcasting(true);

    timerRef.current = setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + 1;
        if (next >= MAX_RECORD_MS / 1000) {
          clearTimer();
          void stopBroadcast();
        }
        return next;
      });
    }, 1000);
  };

  const stopBroadcast = async () => {
    clearTimer();
    setBroadcasting(false);

    const recorder = recorderRef.current;
    recorderRef.current = null;
    const dictate = dictateRef.current;
    dictateRef.current = null;

    const [clipRes, sttRes] = await Promise.all([
      recorder
        ? recorder.stop().catch(() => null)
        : Promise.resolve(null),
      dictate
        ? dictate.stop().catch(() => null)
        : Promise.resolve(null),
    ]);

    setDictateInterim('');

    if (clipRes) {
      setJournalClip(clipRes);
    }

    if (sttRes && sttRes.ok && sttRes.transcript) {
      setText((prev) => {
        const base = prev.trim();
        const spoken = sttRes.transcript.trim();
        return base ? `${base}${lang === 'en' ? ', ' : '，'}${spoken}` : spoken;
      });
    } else if (clipRes && !sttRes?.ok) {
      setVoiceOnlyMode(true);
    }
  };

  /** 独立的「补充语音转文字」，不覆盖已录好的音频 */
  const toggleStandaloneDictate = async () => {
    if (broadcasting) return;
    stopSpeaking();
    stopAudioPlayback();

    if (dictating && dictateRef.current) {
      const handle = dictateRef.current;
      dictateRef.current = null;
      setDictating(false);
      const res = await handle.stop();
      setDictateInterim('');
      if (res.ok && res.transcript) {
        setText((prev) => {
          const base = prev.trim();
          const spoken = res.transcript.trim();
          return base ? `${base}${lang === 'en' ? ', ' : '，'}${spoken}` : spoken;
        });
      } else if (res.message) {
        setError(res.message);
      }
      return;
    }

    setError('');
    setDictateInterim('');
    const handle = startListening({ lang: voiceLang, durationMs: 45000, continuous: true });
    if (!handle) {
      setError(t(lang, 'journal.errNoStt'));
      return;
    }
    handle.onInterim = (t) => setDictateInterim(t);
    dictateRef.current = handle;
    setDictating(true);
  };

  const insertCueStarter = (starter: string) => {
    setText((prev) => {
      const base = prev.trim();
      if (!base) return starter;
      if (base.includes(starter)) return prev;
      return `${base}\n${starter}`;
    });
  };

  const saveBroadcast = () => {
    if (broadcasting) {
      setError(t(lang, 'journal.errStopFirst'));
      return;
    }

    const chars = countChars(text);
    const hasValidAudio = !!journalClip && journalClip.durationMs >= MIN_VOICE_ONLY_MS;
    const audioSec = journalClip ? Math.max(1, Math.round(journalClip.durationMs / 1000)) : 0;

    if (chars < JOURNAL_MIN_CHARS && !hasValidAudio) {
      if (chars === 0 && !journalClip) {
        setError(t(lang, 'journal.errEmpty'));
      } else if (journalClip && !hasValidAudio) {
        setError(t(lang, 'journal.errTooShortAudio', { s: audioSec, min: JOURNAL_MIN_CHARS }));
      } else {
        setError(t(lang, 'journal.errTooShortText', { n: JOURNAL_MIN_CHARS - chars }));
      }
      return;
    }

    if (!editing && hasSubmittedJournalToday(state)) {
      setError(t(lang, 'journal.errAlready'));
      return;
    }

    const stageInfo = getStageMeta(activePrompt.stage);
    const finalText =
      chars > 0
        ? text.trim()
        : `【${stageInfo.name} · ${activePrompt.title}】语音播报 ${audioSec} 秒（点击回听我的声音！）`;

    const evalRes = evaluateStudioPerformance(finalText, audioSec);
    const wantStars = journalStarsForScore(evalRes.finalScore);
    let earned = 0;
    let quotaFull = false;

    const voiceNoteId = journalClip ? genId('voice') : undefined;

    updateState((s) => {
      const wk = weekLabel();
      const existing = s.journals.find((j) => j.weekLabel === wk);
      if (existing) {
        existing.text = finalText;
        existing.mood = mood;
        existing.hasVoice = existing.hasVoice || !!journalClip;
        existing.stageType = activePrompt.stage;
        existing.promptTitle = activePrompt.title;
        if (voiceNoteId) existing.voiceNoteId = voiceNoteId;
        if (audioSec > 0) existing.audioDurationSec = audioSec;
        earned = 0;
      } else {
        s.journals.push({
          id: genId('journal'),
          weekLabel: wk,
          date: new Date().toISOString(),
          text: finalText,
          mood,
          hasVoice: !!journalClip,
          stageType: activePrompt.stage,
          promptTitle: activePrompt.title,
          voiceNoteId,
          audioDurationSec: audioSec || undefined,
        });

        s.journalSubmittedDate = todayStr();
        earned = grantSideIncome(s, 'journal', wantStars, `星光演播厅 ${wk}`);
        if (earned === 0) quotaFull = true;
      }

      if (journalClip && voiceNoteId) {
        const label = `演播厅 ${wk} · ${activePrompt.title}`;
        const note: VoiceNote = {
          id: voiceNoteId,
          kind: 'journal',
          word: label,
          createdAt: new Date().toISOString(),
          durationMs: journalClip.durationMs,
          mime: journalClip.mime,
          dataUrl: journalClip.dataUrl,
        };
        const kept = s.voiceNotes.filter((n) => !(n.kind === 'journal' && n.word.includes(wk)));
        const journalNotes = [note, ...kept.filter((n) => n.kind === 'journal')].slice(0, 3);
        const repeatNotes = kept.filter((n) => n.kind !== 'journal').slice(0, 3);
        s.voiceNotes = [...journalNotes, ...repeatNotes];
      }
    });

    playCelebrateSound();
    closeStudio();
    setCelebration({
      evalRes,
      earned,
      wantStars,
      quotaFull,
      stageName: stageInfo.name,
      promptTitle: activePrompt.title,
    });
  };

  const deleteEntry = (id: string) => {
    let refunded = 0;
    updateState((s) => {
      const target = s.journals.find((j) => j.id === id);
      s.journals = s.journals.filter((j) => j.id !== id);
      if (target) refunded = revokeJournalIncome(s, target.weekLabel);
    });
    if (refunded > 0) setToast(t(lang, 'journal.toastDeleted', { n: refunded }));
  };

  // ==================== 演播中界面 ====================
  if (composing) {
    const activeStageMeta = getStageMeta(activePrompt.stage);
    const liveAudioSec = journalClip ? Math.round(journalClip.durationMs / 1000) : elapsedSec;
    const liveEval = countChars(text) >= 10 || liveAudioSec >= 8
      ? evaluateStudioPerformance(text, liveAudioSec)
      : null;

    // 决定当前哪张提词卡发光
    const activeCueIdx = broadcasting
      ? elapsedSec < 12
        ? 0
        : elapsedSec < 26
          ? 1
          : 2
      : -1;

    const liveAudienceMsg = broadcasting
      ? elapsedSec >= 25
        ? t(lang, 'journal.audGold')
        : elapsedSec >= 10
          ? t(lang, 'journal.audGood')
          : t(lang, 'journal.audListen')
      : journalClip
        ? t(lang, 'journal.audDone', { s: Math.round(journalClip.durationMs / 1000) })
        : t(lang, 'journal.audReady');

    return (
      <div className="space-y-4 pb-24">
        <div className="flex items-center justify-between">
          <button onClick={closeStudio} className="text-sm font-extrabold text-teal-600">
            {t(lang, 'journal.backLobby')}
          </button>
          <span className={`text-xs font-extrabold px-2.5 py-1 rounded-full border ${activeStageMeta.badgeColor}`}>
            {activeStageMeta.emoji} {stageName(activeStageMeta)}
          </span>
        </div>

        {/* 通告单 + 星宝念通告 */}
        <Card className={`p-4 bg-gradient-to-br ${activeStageMeta.bgGradient} border-2 ${activeStageMeta.borderColor}`}>
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[11px] font-extrabold text-slate-500">{t(lang, 'journal.todayPrompt')}</div>
              <div className="text-base font-black text-slate-800 mt-0.5">{activePrompt.title}</div>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">{activePrompt.brief}</p>
            </div>
            <button
              onClick={() => void speakDirectorBrief(activePrompt)}
              className={`shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-extrabold border transition-all ${
                speakingDirector
                  ? 'bg-rose-500 text-white border-rose-600 animate-pulse'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-teal-400'
              }`}
            >
              <Volume2 size={14} />
              {speakingDirector ? t(lang, 'journal.stopRead') : t(lang, 'journal.hearStar')}
            </button>
          </div>
        </Card>

        {/* 台下观众席（星宝 + 团团 + 蓝蓝） */}
        <div className="rounded-3xl p-4 bg-slate-900 text-white shadow-md">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
              <Radio size={14} className={broadcasting ? 'animate-pulse text-rose-400' : ''} />
              {broadcasting ? t(lang, 'journal.onAir', { s: elapsedSec }) : t(lang, 'journal.audience')}
            </div>
            {broadcasting && (
              <span className="text-[11px] font-bold text-rose-300 flex items-center gap-1">
                <Clock size={12} /> {t(lang, 'journal.leftSec', { s: Math.max(0, 60 - elapsedSec) })}
              </span>
            )}
          </div>
          <div className="flex items-end justify-around py-1">
            <div className={`flex flex-col items-center transition-transform ${broadcasting ? 'scale-105' : ''}`}>
              <MascotSVG mood={broadcasting && elapsedSec >= 10 ? 'celebrate' : 'cheer'} size={52} />
              <span className="text-[11px] text-slate-200 font-bold mt-1">{t(lang, 'journal.director')}</span>
            </div>
            {state.pets.slice(0, 2).map((pet) => (
              <div key={pet.id} className={`flex flex-col items-center transition-transform ${broadcasting ? 'animate-bounce' : ''}`}>
                <PetSVG pet={pet} size={50} showAccessories={false} />
                <span className="text-[11px] text-slate-200 font-bold mt-1">{pet.name}</span>
              </div>
            ))}
          </div>
          <div className="mt-2.5 text-center text-xs font-bold text-amber-200 bg-white/10 rounded-xl py-2 px-3">
            {liveAudienceMsg}
          </div>
        </div>

        {/* 3 张发光提词卡（可点击直接插入开头句） */}
        <div className="space-y-2">
          <div className="text-xs font-extrabold text-slate-600 flex items-center justify-between">
            <span>{t(lang, 'journal.cueTitle')}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {activePrompt.cueCards.map((cue, idx) => {
              const lit = activeCueIdx === idx || text.includes(activePrompt.cueStarters[idx].slice(0, 4));
              return (
                <button
                  key={cue}
                  type="button"
                  onClick={() => insertCueStarter(activePrompt.cueStarters[idx])}
                  className={`text-left p-2.5 rounded-2xl border-2 transition-all active:scale-[0.98] ${
                    lit
                      ? 'bg-amber-50 border-amber-400 shadow-sm'
                      : 'bg-white border-slate-200 hover:border-teal-300'
                  }`}
                >
                  <div className="text-xs font-black text-slate-800">{cue}</div>
                  <div className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                    “{activePrompt.cueStarters[idx]}…”
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 核心：一键打通录音 + 实时字幕 */}
        <Card className="p-4 space-y-3">
          {unsupported && !isSpeechRecognitionSupported() ? (
            <div className="text-xs text-amber-700 bg-amber-50 rounded-xl p-2.5">
              {t(lang, 'journal.unsupportedMic')}
            </div>
          ) : broadcasting ? (
            <div className="flex flex-col items-center gap-2 py-2">
              <button
                onClick={() => void stopBroadcast()}
                className="w-full py-3.5 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-black text-base flex items-center justify-center gap-2 shadow-md animate-pulse"
              >
                <Square size={18} />
                {t(lang, 'journal.stopBroadcast', { s: elapsedSec })}
              </button>
              {voiceOnlyMode && (
                <div className="text-[11px] font-bold text-slate-500">
                  {t(lang, 'journal.voiceOnly')}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              {/* 语音转写语言切换：默认跟随界面语言，说中文选普通话、说英文选 English */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-bold text-slate-500">{t(lang, 'journal.voiceLangLabel')}</span>
                <div className="flex gap-1.5">
                  {(
                    [
                      ['zh-CN', t(lang, 'journal.voiceLangZh')],
                      ['en-AU', t(lang, 'journal.voiceLangEn')],
                    ] as const
                  ).map(([code, label]) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setVoiceLang(code)}
                      disabled={dictating}
                      aria-pressed={voiceLang === code}
                      className={`px-3 py-1 rounded-full text-[11px] font-extrabold border-2 transition-all ${
                        voiceLang === code
                          ? 'bg-teal-500 text-white border-teal-600'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-teal-300'
                      } ${dictating ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="text-[10px] text-slate-400 leading-relaxed">{t(lang, 'journal.voiceLangNote')}</div>
              <button
                onClick={() => void startBroadcast()}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-rose-500 to-orange-500 hover:from-rose-600 hover:to-orange-600 text-white font-black text-base flex items-center justify-center gap-2 shadow-md border-b-4 border-rose-700 active:translate-y-[1px]"
              >
                <Mic size={20} />
                {journalClip ? t(lang, 'journal.startAgain') : t(lang, 'journal.startBroadcast')}
              </button>

              {journalClip && (
                <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-2xl px-3.5 py-2.5">
                  <div className="flex items-center gap-2.5">
                    <button
                      onClick={() => togglePlayDataUrl('preview', journalClip.dataUrl)}
                      className="w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0"
                    >
                      {playingId === 'preview' ? <Pause size={18} /> : <Play size={18} />}
                    </button>
                    <div>
                      <div className="text-xs font-black text-emerald-800">
                        {t(lang, 'journal.clipReady', { s: Math.max(1, Math.round(journalClip.durationMs / 1000)) })}
                      </div>
                      <div className="text-[11px] text-emerald-600">
                        {t(lang, 'journal.clipHint')}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      stopAudioPlayback();
                      setJournalClip(null);
                    }}
                    className="text-xs font-bold text-rose-500"
                  >
                    {t(lang, 'journal.clear')}
                  </button>
                </div>
              )}
            </div>
          )}

          {dictateInterim && (
            <div className="text-xs font-bold text-sky-700 bg-sky-50 border border-sky-200 rounded-xl px-3 py-2">
              {t(lang, 'journal.liveCaption', { text: dictateInterim })}
            </div>
          )}

          {/* 播报文稿区（可自动识别也可手动微调） */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-extrabold text-slate-600">{t(lang, 'journal.scriptTitle')}</span>
              {isSpeechRecognitionSupported() && !broadcasting && (
                <button
                  onClick={() => void toggleStandaloneDictate()}
                  className={`text-[11px] font-extrabold px-2.5 py-1 rounded-full ${
                    dictating
                      ? 'bg-rose-500 text-white animate-pulse'
                      : 'bg-sky-100 text-sky-700'
                  }`}
                >
                  {dictating ? t(lang, 'journal.stopDictate') : t(lang, 'journal.startDictate')}
                </button>
              )}
            </div>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={t(lang, 'journal.scriptPh')}
              className="w-full p-3 rounded-2xl border-2 border-slate-200 text-sm focus:border-teal-500 focus:outline-none min-h-[110px]"
            />
            <div className="mt-1 flex items-center justify-between text-xs">
              <span
                className={
                  countChars(text) >= JOURNAL_MIN_CHARS || (journalClip && journalClip.durationMs >= MIN_VOICE_ONLY_MS)
                    ? 'text-emerald-600 font-bold'
                    : 'text-slate-400'
                }
              >
                {journalClip && journalClip.durationMs >= MIN_VOICE_ONLY_MS
                  ? t(lang, 'journal.charOk', { s: Math.round(journalClip.durationMs / 1000), c: countChars(text) })
                  : t(lang, 'journal.charHint', { c: countChars(text), min: JOURNAL_MIN_CHARS })}
              </span>
              {!editing && (
                <span className="text-slate-400">{t(lang, 'journal.sideLeft', { n: sideQuotaLeft(state) })}</span>
              )}
            </div>
          </div>

          {/* 心情小表情 */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs font-bold text-slate-500 mr-1">{t(lang, 'journal.moodLabel')}</span>
            {moodEmojis.map((m) => (
              <button
                key={m}
                onClick={() => setMood(m)}
                className={`w-8 h-8 rounded-full text-lg flex items-center justify-center transition-all ${
                  mood === m ? 'bg-amber-100 ring-2 ring-amber-400 scale-110' : 'bg-slate-50'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          {/* 实时 4 维表达徽章预览 */}
          {liveEval && (
            <div className="rounded-2xl border-2 border-teal-200 bg-teal-50/70 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-teal-800">{liveEval.headline}</span>
                <span className="text-xs font-extrabold text-teal-600">
                  {t(lang, 'journal.estStars', { n: journalStarsForScore(liveEval.finalScore) })}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {liveEval.badges.map((b) => (
                  <div
                    key={b.id}
                    className={`rounded-xl py-1.5 px-1 text-center border text-[11px] font-extrabold ${
                      b.earned
                        ? 'bg-white border-teal-300 text-teal-800'
                        : 'bg-white/50 border-slate-200 text-slate-400'
                    }`}
                  >
                    <div className="text-base">{b.icon}</div>
                    <div>{b.label}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div className="text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
              {error}
            </div>
          )}

          <Button className="w-full" onClick={saveBroadcast}>
            <Save size={16} className="mr-1.5" />
            {editing ? t(lang, 'journal.updateBtn') : t(lang, 'journal.publishBtn')}
          </Button>
          <div className="text-[11px] text-slate-400 leading-relaxed">
            {t(lang, 'journal.footNote', { max: JOURNAL_STAR_MAX })}
          </div>
        </Card>

        <audio ref={audioRef} />
      </div>
    );
  }

  // ==================== 演播厅大厅 ====================
  return (
    <div className="space-y-4">
      <PageBanner
        title={t(lang, 'journal.title')}
        subtitle={t(lang, 'journal.subtitle')}
        theme="teal"
        mood="celebrate"
        icon={<Radio size={15} />}
        right={<StarBadge amount={state.stars} size="md" />}
      />

      {/* 发布成功喝彩卡 */}
      {celebration && (
        <Card className="p-4 bg-gradient-to-br from-amber-50 to-orange-50 border-2 border-amber-300 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles size={18} className="text-amber-500" />
              <span className="font-black text-amber-900">
                {t(lang, 'journal.published', { h: celebration.evalRes.headline })}
              </span>
            </div>
            <button
              onClick={() => setCelebration(null)}
              className="text-xs font-bold text-amber-600"
            >
              {t(lang, 'journal.collapse')}
            </button>
          </div>
          <div className="text-xs font-bold text-amber-800">
            《{celebration.stageName} · {celebration.promptTitle}》
            {celebration.quotaFull
              ? t(lang, 'journal.celQuota', { n: celebration.wantStars })
              : celebration.earned > 0
                ? t(lang, 'journal.celEarned', { n: celebration.earned })
                : t(lang, 'journal.celUpdated')}
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {celebration.evalRes.badges.map((b) => (
              <div
                key={b.id}
                className={`rounded-xl py-1.5 px-1 text-center border text-[11px] font-extrabold ${
                  b.earned
                    ? 'bg-white border-amber-300 text-amber-900'
                    : 'bg-white/40 border-amber-100 text-slate-400'
                }`}
              >
                <div className="text-base">{b.icon}</div>
                <div>{b.label}</div>
              </div>
            ))}
          </div>
          <div className="space-y-1.5 bg-white/80 rounded-xl p-2.5">
            {celebration.evalRes.audienceCheers.map((c) => (
              <div key={c.speaker} className="text-xs text-slate-700">
                <span className="font-black text-teal-700">{c.speaker}{lang === 'en' ? ': ' : '：'}</span>
                {c.text}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* 4 大舞台切换 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {STUDIO_STAGES.map((st) => {
          const active = selectedStage === st.id;
          return (
            <button
              key={st.id}
              onClick={() => {
                setSelectedStage(st.id);
                setPromptOffset(0);
              }}
              className={`p-2.5 rounded-2xl border-2 text-left transition-all ${
                active
                  ? `bg-gradient-to-br ${st.bgGradient} ${st.borderColor} shadow-sm scale-[1.01]`
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="text-lg">{st.emoji}</div>
              <div className="text-xs font-black text-slate-800 mt-0.5">{stageName(st)}</div>
              <div className="text-[10px] font-bold text-slate-500 mt-0.5 line-clamp-1">{stageShort(st)}</div>
            </button>
          );
        })}
      </div>

      {/* 今日通告单 */}
      <Card className={`p-4 bg-gradient-to-br ${stageMeta.bgGradient} border-2 ${stageMeta.borderColor} space-y-3`}>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <MascotSVG mood="cheer" size={48} />
            <div>
              <div className="text-[11px] font-extrabold text-slate-500">
                {stageMeta.emoji} {stageName(stageMeta)} · {stageTagline(stageMeta)}
              </div>
              <div className="text-base font-black text-slate-900 mt-0.5">{currentPrompt.title}</div>
            </div>
          </div>
          <button
            onClick={() => setPromptOffset((n) => n + 1)}
            className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-extrabold text-slate-600 hover:border-teal-400"
          >
            <RefreshCw size={13} />
            {t(lang, 'journal.changePrompt')}
          </button>
        </div>

        <p className="text-xs text-slate-700 leading-relaxed">{currentPrompt.brief}</p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
          {currentPrompt.cueCards.map((c) => (
            <div key={c} className="bg-white/85 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-700 border border-white">
              {c}
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2 pt-1">
          <Button
            variant="success"
            className="flex-1"
            onClick={() => openStudio(currentPrompt, false)}
          >
            <Mic size={16} className="mr-1.5" />
            {t(lang, 'journal.enterStudio')}
          </Button>
          <button
            onClick={() => void speakDirectorBrief(currentPrompt)}
            className={`px-3.5 py-2.5 rounded-2xl border-2 text-xs font-extrabold flex items-center gap-1 ${
              speakingDirector
                ? 'bg-rose-500 text-white border-rose-600'
                : 'bg-white text-slate-700 border-slate-200'
            }`}
          >
            <Volume2 size={15} />
            {speakingDirector ? t(lang, 'journal.stop') : t(lang, 'journal.listenPrompt')}
          </button>
        </div>
      </Card>

      {/* 我的电台档案（兼容老周记 + 支持一键回听声音） */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <div className="text-sm font-black text-slate-800">{t(lang, 'journal.archive', { n: state.journals.length })}</div>
          <div className="text-[11px] font-bold text-slate-400">{t(lang, 'journal.archiveHint')}</div>
        </div>

        {state.journals.length === 0 && (
          <Card className="p-6 text-center text-slate-400 text-sm">
            {t(lang, 'journal.empty')}
          </Card>
        )}

        {[...state.journals].reverse().map((j) => {
          const ev = evaluateStudioPerformance(j.text, j.audioDurationSec || 0);
          const meta = j.stageType ? getStageMeta(j.stageType) : null;
          const note = findVoiceNoteForEntry(j, state.voiceNotes);
          const earnedBadges = ev.badges.filter((b) => b.earned);

          return (
            <Card key={j.id} className="p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{j.mood}</span>
                  <div>
                    <div className="font-bold text-slate-800 text-sm flex flex-wrap items-center gap-1.5">
                      <span>{j.promptTitle || j.weekLabel}</span>
                      {meta ? (
                        <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${meta.badgeColor}`}>
                          {meta.emoji} {stageName(meta)}
                        </span>
                      ) : (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-teal-100 text-teal-800">
                          {t(lang, 'journal.growthTag')}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {new Date(j.date).toLocaleDateString(lang === 'en' ? 'en-AU' : 'zh-CN')} · {ev.headline}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  {j.weekLabel === weekLabel() && (
                    <button
                      onClick={() => openStudio(currentPrompt, true)}
                      className="text-xs text-teal-600 font-bold"
                    >
                      {t(lang, 'journal.edit')}
                    </button>
                  )}
                  <button
                    onClick={() => {
                      if (window.confirm(t(lang, 'journal.confirmDelete', { name: j.promptTitle || j.weekLabel }))) {
                        deleteEntry(j.id);
                      }
                    }}
                    className="text-slate-300 hover:text-rose-500"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">{j.text}</p>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap gap-1">
                  {earnedBadges.map((b) => (
                    <span
                      key={b.id}
                      className="inline-flex items-center gap-0.5 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600"
                    >
                      <CheckCircle2 size={10} className="text-teal-500" />
                      {b.icon} {b.label}
                    </span>
                  ))}
                </div>

                {note && (
                  <button
                    onClick={() => togglePlayDataUrl(j.id, note.dataUrl)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold transition-all ${
                      playingId === j.id
                        ? 'bg-rose-500 text-white'
                        : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                    }`}
                  >
                    {playingId === j.id ? <Pause size={12} /> : <Play size={12} />}
                    {playingId === j.id
                      ? t(lang, 'journal.stopPlay')
                      : t(lang, 'journal.replay', { s: Math.max(1, Math.round(note.durationMs / 1000)) })}
                  </button>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      <audio ref={audioRef} />

      {toast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 bg-slate-800 text-white px-4 py-2 rounded-xl text-sm z-40 max-w-[85%] text-center">
          {toast}
        </div>
      )}
    </div>
  );
}
