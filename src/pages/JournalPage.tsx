import { useState, useRef, useEffect } from 'react';
import type { AppState, JournalEntry, VoiceNote, Pet } from '@/types';
import { Card, Button, StarBadge } from '@/components/ui';
import { updateState } from '@/lib/syncEngine';
import { genId, weekLabel } from '@/lib/defaultState';
import { VoiceRecorder, isRecordingSupported, type RecordingResult } from '@/lib/voiceUtils';
import { getPackByBreed, type Mood } from '@/lib/stickers';
import { PetSVG, getExpression, getMoodLabel } from '@/components/PetSVG';
import { BookText, Mic, Square, Save, Trash2, Play, Clock } from 'lucide-react';

interface JournalPageProps {
  state: AppState;
}

const moodEmojis = ['😄', '😊', '😐', '😢', '😡', '🤔', '😴', '🥳'];
const MAX_RECORD_MS = 6000;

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
  const recorderRef = useRef<VoiceRecorder | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const countdownTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!isRecordingSupported()) setUnsupported(true);
  }, []);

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
    if (!text.trim()) {
      setError('先写一点内容再保存吧～');
      return;
    }
    const clipDataUrl = journalClip?.dataUrl;
    updateState((s) => {
      const existing = s.journals.find((j) => j.weekLabel === weekLabel());
      if (existing) {
        existing.text = text;
        existing.mood = mood;
        existing.hasVoice = !!clipDataUrl;
      } else {
        s.journals.push({
          id: genId('journal'),
          weekLabel: weekLabel(),
          date: new Date().toISOString(),
          text,
          mood,
          hasVoice: !!clipDataUrl,
        });
      }
      s.stars += 3;

      if (clipDataUrl && journalClip) {
        const note: VoiceNote = {
          id: genId('voice'),
          word: `周记 ${weekLabel()}`,
          createdAt: new Date().toISOString(),
          durationMs: journalClip.durationMs,
          mime: journalClip.mime,
          dataUrl: journalClip.dataUrl,
        };
        s.voiceNotes = [note, ...s.voiceNotes].slice(0, 3);
      }
    });
    setEditing(null);
    setComposing(false);
    setText('');
    setJournalClip(null);
  };

  const deleteEntry = (id: string) => {
    updateState((s) => {
      s.journals = s.journals.filter((j) => j.id !== id);
    });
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
            placeholder="这周发生了什么有趣的事？"
            className="w-full p-3 rounded-xl border border-gray-200 text-base focus:border-teal-400 focus:outline-none min-h-[150px]"
          />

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
              <div className="text-sm text-gray-500">录音（最多6秒），保存后随周记一起上传</div>
            </div>
          )}

          {error && (
            <div className="mt-2 text-sm text-amber-600 bg-amber-50 rounded-lg p-2">{error}</div>
          )}

          <Button className="w-full mt-3" onClick={save}>
            <Save size={16} className="mr-1" /> 保存 (+3⭐)
          </Button>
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
    </div>
  );
}
