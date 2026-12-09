import { useState, useRef, useEffect } from 'react';
import type { AppState, JournalEntry, VoiceNote, Pet } from '@/types';
import { Card, Button, StarBadge } from '@/components/ui';
import { updateState } from '@/lib/syncEngine';
import { genId, weekLabel, todayStr } from '@/lib/defaultState';
import { VoiceRecorder, isRecordingSupported, type RecordingResult } from '@/lib/voiceUtils';
import { getPackByBreed, type Mood } from '@/lib/stickers';
import {
  JOURNAL_STAR_REWARD,
  JOURNAL_MIN_CHARS,
} from '@/lib/economy';
import { hasSubmittedJournalToday, grantSideIncome, revokeJournalIncome, sideQuotaLeft } from '@/lib/sideIncome';
import { PetSVG, getExpression, getMoodLabel } from '@/components/PetSVG';
import { BookText, Mic, Square, Save, Trash2, Play, Clock } from 'lucide-react';

interface JournalPageProps {
  state: AppState;
}

const moodEmojis = ['😄', '😊', '😐', '😢', '😡', '🤔', '😴', '🥳'];
// 周记是"口述一段话"，6 秒不够用；跟读才需要短。60 秒足够讲完一周的事。
const MAX_RECORD_MS = 60000;

/** 数「有效字数」：去掉所有空白再算，避免孩子拿空格凑数 */
function countChars(t: string): number {
  return t.replace(/\s/g, '').length;
}

function WeeklyPetStatusCard({ pets, stickers }: { pets: Pet[]; stickers: string[] }) {
  return (
    <Card className="p-4">
      <div className="font-bold text-gray-800 mb-3 text-sm">本周猫咪状态卡</div>
      <div className="space-y-3">
        {pets.map((pet) => {
          const mood = getExpression(pet) as Mood;
          const pack = getPackByBreed(pet.breed);
          const owned = pack ? stickers.includes(pack.id) : false;
          const stickerUrl = pack && owned ? pack.stickers.find((s) => s.mood === mood)?.url : undefined;
          return (
            <div key={pet.id} className="flex items-center gap-3 bg-gray-50 rounded-xl p-2">
              <div className="w-16 h-16 rounded-xl overflow-hidden flex items-center justify-center shrink-0">
                {stickerUrl ? (
                  <img
                    src={stickerUrl}
                    alt={`${pet.name} ${mood}`}
                    loading="lazy"
                    className="w-full h-full object-contain"
                    onError={(e) => {
                      const img = e.currentTarget as HTMLImageElement;
                      img.style.display = 'none';
                      const fallback = img.nextElementSibling as HTMLElement | null;
                      if (fallback) fallback.style.display = 'flex';
                    }}
                  />
                ) : null}
                <div
                  className="w-full h-full flex items-center justify-center"
                  style={stickerUrl ? { display: 'none' } : { display: 'flex' }}
                >
                  <PetSVG pet={pet} size={64} showAccessories={false} />
                </div>
              </div>
              <div>
                <div className="font-medium text-gray-700 text-sm">{pet.name}</div>
                <div className="text-xs text-gray-400">{getMoodLabel(pet)}</div>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

export function JournalPage({ state }: JournalPageProps) {
  // editing: 正在编辑的那条（本周已有的周记），可能为 null
  // composing: 是否处于「写周记」界面。必须单独用一个开关，
  //            不能靠 text 是否为空来判断 —— 否则本周第一次写周记时
  //            editing 为 null 且 text 为空，界面永远不切换，按钮就是死的。
  const [editing, setEditing] = useState<JournalEntry | null>(null);
  const [composing, setComposing] = useState(false);
  const [text, setText] = useState('');
  const [mood, setMood] = useState('😊');
  const [recording, setRecording] = useState(false);
  const [countdown, setCountdown] = useState(MAX_RECORD_MS / 1000);
  const [error, setError] = useState('');
  const [unsupported, setUnsupported] = useState(false);
  const [journalClip, setJournalClip] = useState<RecordingResult | null>(null);
  const [toast, setToast] = useState('');
  const recorderRef = useRef<VoiceRecorder | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const countdownTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!isRecordingSupported()) setUnsupported(true);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    return () => {
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
      if (recorderRef.current) recorderRef.current.cancel();
    };
  }, []);

  const startNew = () => {
    const existing = state.journals.find((j) => j.weekLabel === weekLabel());
    setEditing(existing || null);
    setText(existing?.text || '');
    setMood(existing?.mood || '😊');
    setError('');
    setJournalClip(null);
    setComposing(true);
  };

  const closeComposer = () => {
    setComposing(false);
    setEditing(null);
    setText('');
    setJournalClip(null);
    setError('');
  };

  const clearCountdown = () => {
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
  };

  const handleRecord = async () => {
    setError('');
    setJournalClip(null);

    const recorder = new VoiceRecorder();
    recorderRef.current = recorder;

    try {
      await recorder.start();
    } catch {
      setError('这个浏览器不支持录音，请用平板上的浏览器打开。');
      recorderRef.current = null;
      return;
    }

    setRecording(true);
    setCountdown(MAX_RECORD_MS / 1000);

    countdownTimerRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearCountdown();
          void stopAndSave();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const stopAndSave = async () => {
    clearCountdown();
    const recorder = recorderRef.current;
    if (!recorder) return;
    try {
      const result = await recorder.stop();
      setJournalClip(result);
      setRecording(false);
    } catch {
      setError('录音失败，请重试');
      setRecording(false);
    } finally {
      recorderRef.current = null;
    }
  };

  const handleStop = async () => {
    clearCountdown();
    const recorder = recorderRef.current;
    if (!recorder) {
      setRecording(false);
      return;
    }
    try {
      const result = await recorder.stop();
      setJournalClip(result);
      setRecording(false);
    } catch {
      setError('录音失败，请重试');
      setRecording(false);
    } finally {
      recorderRef.current = null;
    }
  };

  const handlePlayClip = () => {
    if (!journalClip || !audioRef.current) return;
    audioRef.current.src = journalClip.dataUrl;
    void audioRef.current.play();
  };

  const save = () => {
    const chars = countChars(text);
    if (chars === 0) {
      setError('先写一点内容再保存吧～');
      return;
    }
    if (chars < JOURNAL_MIN_CHARS) {
      setError(`再写 ${JOURNAL_MIN_CHARS - chars} 个字就能保存啦（至少要 ${JOURNAL_MIN_CHARS} 个字）`);
      return;
    }

    // 今天已经提交过了（哪怕后来删掉）—— 这条要挡在发星之前，
    // 否则「写—保存—删掉—再写」就是无限刷星的循环。
    if (hasSubmittedJournalToday(state)) {
      setError('今天已经写过周记啦，明天再来写吧～');
      return;
    }

    const clipDataUrl = journalClip?.dataUrl;
    let earned = 0;
    let quotaFull = false;

    updateState((s) => {
      const wk = weekLabel();
      const existing = s.journals.find((j) => j.weekLabel === weekLabel());
      if (existing) {
        // 本周已有周记：只更新内容，**不再发星**。
        // 以前这里无条件 s.stars += 3，改一个字保存一次就能刷一次。
        existing.text = text;
        existing.mood = mood;
        // 之前录过音、这次只改文字，不能把 hasVoice 抹掉
        existing.hasVoice = existing.hasVoice || !!clipDataUrl;
        earned = 0;
      } else {
        s.journals.push({
          id: genId('journal'),
          weekLabel: wk,
          date: new Date().toISOString(),
          text,
          mood,
          hasVoice: !!clipDataUrl,
        });

        // 走副业额度池：每周副业合计 100 星，写周记只是其中一项
        s.journalSubmittedDate = todayStr();
        earned = grantSideIncome(s, 'journal', JOURNAL_STAR_REWARD, `写周记 ${wk}`);
        if (earned === 0) quotaFull = true;
      }

      if (clipDataUrl && journalClip) {
        const label = `周记 ${wk}`;
        const note: VoiceNote = {
          id: genId('voice'),
          kind: 'journal',
          word: label,
          createdAt: new Date().toISOString(),
          durationMs: journalClip.durationMs,
          mime: journalClip.mime,
          dataUrl: journalClip.dataUrl,
        };
        // 同一周重录就替换旧那条；周记和英语跟读各留 3 条，互不挤占
        const kept = s.voiceNotes.filter((n) => !(n.kind === 'journal' && n.word === label));
        const journalNotes = [note, ...kept.filter((n) => n.kind === 'journal')].slice(0, 3);
        const repeatNotes = kept.filter((n) => n.kind !== 'journal').slice(0, 3);
        s.voiceNotes = [...journalNotes, ...repeatNotes];
      }
    });

    closeComposer();
    if (quotaFull) {
      setToast('周记保存好了！不过这周的副业星星已经赚满，这回没有加星');
    } else if (earned > 0) {
      setToast(`周记保存好了！+${earned}⭐`);
    } else {
      setToast('周记已经更新好啦（本周的星星之前已经拿过）');
    }
  };

  const deleteEntry = (id: string) => {
    let refunded = 0;
    updateState((s) => {
      const target = s.journals.find((j) => j.id === id);
      s.journals = s.journals.filter((j) => j.id !== id);
      // 删掉周记要把当周拿到的那几颗星一起退回，
      // 否则「写了拿星、删了再写」还是能刷。
      if (target) refunded = revokeJournalIncome(s, target.weekLabel);
    });
    if (refunded > 0) setToast(`周记已删除，同时退回了 ${refunded}⭐`);
  };

  if (composing) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <button onClick={closeComposer} className="text-teal-500 font-medium">
            ← 返回
          </button>
          <span className="text-sm text-gray-400">{editing ? '编辑本周周记' : '本周周记'}</span>
        </div>

        <Card className="p-4">
          <div className="text-sm text-gray-400 mb-2">{weekLabel()}</div>

          {/* Mood selector */}
          <div className="flex gap-2 mb-3">
            {moodEmojis.map((m) => (
              <button
                key={m}
                onClick={() => setMood(m)}
                className={`w-10 h-10 rounded-full text-xl flex items-center justify-center transition-all ${
                  mood === m ? 'bg-teal-100 scale-110' : 'bg-gray-50'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          {/* Text area */}
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={`这周发生了什么有趣的事？（至少写 ${JOURNAL_MIN_CHARS} 个字）`}
            className="w-full p-3 rounded-xl border border-gray-200 text-base focus:border-teal-400 focus:outline-none min-h-[150px]"
          />
          <div className="mt-1 flex items-center justify-between text-xs">
            <span className={countChars(text) >= JOURNAL_MIN_CHARS ? 'text-emerald-600' : 'text-gray-400'}>
              {countChars(text)} / {JOURNAL_MIN_CHARS} 字
            </span>
            {!editing && (
              <span className="text-gray-400">本周还剩 {sideQuotaLeft(state)} 颗副业星</span>
            )}
          </div>
          {editing && (
            <div className="mt-2 text-xs text-amber-600 bg-amber-50 rounded-lg p-2">
              本周的周记已经写过了，这次只更新内容，不会再重复加星。
            </div>
          )}

          {/* Voice recording */}
          {unsupported ? (
            <div className="mt-3 text-sm text-gray-400 bg-gray-50 rounded-lg p-2">
              这个浏览器不支持录音，请用平板上的浏览器打开。
            </div>
          ) : recording ? (
            <div className="mt-3 flex items-center gap-3">
              <button
                onClick={handleStop}
                className="w-12 h-12 rounded-full flex items-center justify-center bg-rose-500 animate-pulse text-white"
              >
                <Square size={20} />
              </button>
              <div className="flex items-center gap-1.5 text-rose-500 font-bold">
                <Clock size={16} />
                {countdown}s
              </div>
              <div className="text-sm text-gray-500">录音中，点击停止</div>
            </div>
          ) : journalClip ? (
            <div className="mt-3 flex items-center gap-3">
              <button
                onClick={handlePlayClip}
                className="w-12 h-12 rounded-full flex items-center justify-center bg-emerald-500 text-white"
              >
                <Play size={20} />
              </button>
              <div className="text-sm text-emerald-600">
                录音已保存（{Math.round(journalClip.durationMs / 1000)}秒）
              </div>
              <button
                onClick={() => setJournalClip(null)}
                className="text-sm text-orange-500 font-medium"
              >
                再录一次
              </button>
            </div>
          ) : (
            <div className="mt-3 flex items-center gap-3">
              <button
                onClick={handleRecord}
                className="w-12 h-12 rounded-full flex items-center justify-center bg-teal-500 hover:bg-teal-600 text-white"
              >
                <Mic size={20} />
              </button>
              <div className="text-sm text-gray-500">录音（最多60秒），可以念给爸爸妈妈听</div>
            </div>
          )}

          {error && (
            <div className="mt-2 text-sm text-amber-600 bg-amber-50 rounded-lg p-2">{error}</div>
          )}

          <Button className="w-full mt-3" onClick={save}>
            <Save size={16} className="mr-1" />{' '}
            {editing ? '保存修改' : `保存 (+${JOURNAL_STAR_REWARD}⭐)`}
          </Button>
          <div className="mt-2 text-[11px] text-gray-400 leading-relaxed">
            每周写一次，一次 {JOURNAL_STAR_REWARD} 颗。周记和花园、存款利息加起来，一周最多 100 颗。
          </div>
        </Card>

        <audio ref={audioRef} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BookText className="text-teal-500" size={24} />
          <h2 className="text-xl font-bold text-gray-800">周记</h2>
        </div>
        <StarBadge amount={state.stars} size="md" />
      </div>

      <Button className="w-full" onClick={startNew}>写本周周记</Button>

      <WeeklyPetStatusCard pets={state.pets} stickers={state.stickers} />

      {/* Past journals */}
      <div className="space-y-3">
        {state.journals.length === 0 && (
          <Card className="p-6 text-center text-gray-400 text-sm">
            还没有周记，快写下第一篇吧！
          </Card>
        )}
        {[...state.journals].reverse().map((j) => (
          <Card key={j.id} className="p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="text-2xl">{j.mood}</span>
                <div>
                  <div className="font-bold text-gray-800 text-sm">{j.weekLabel}</div>
                  <div className="text-xs text-gray-400">{new Date(j.date).toLocaleDateString('zh-CN')}</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {/* 只有本周的周记可以继续编辑 */}
                {j.weekLabel === weekLabel() && (
                  <button
                    onClick={startNew}
                    className="text-xs text-teal-500 font-medium"
                  >
                    编辑
                  </button>
                )}
                <button
                  onClick={() => {
                    if (window.confirm(`确定删除「${j.weekLabel}」的周记吗？`)) deleteEntry(j.id);
                  }}
                  className="text-gray-300 hover:text-rose-500"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
            <p className="text-sm text-gray-600 leading-relaxed line-clamp-4">{j.text}</p>
          </Card>
        ))}
      </div>

      {toast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 bg-gray-800 text-white px-4 py-2 rounded-xl text-sm z-40 max-w-[85%] text-center">
          {toast}
        </div>
      )}
    </div>
  );
}
