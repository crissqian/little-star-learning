import { useState, useRef, useEffect } from 'react';
import { Card, Button } from '@/components/ui';
import { VoiceRecorder, isRecordingSupported, type RecordingResult } from '@/lib/voiceUtils';
import { useBank } from '@/lib/bank';
import type { BankWord, BankSentence } from '@/lib/bank';
import { supabase } from '@/lib/supabaseClient';
import { recordAnswer } from '@/lib/useAppState';
import { scoreSpeech } from '@/lib/scoreUtils';
import { Languages, Mic, Square, Play, RotateCcw, Clock, Volume2, ChevronLeft, ChevronRight } from 'lucide-react';

const MAX_RECORD_MS = 6000;
const WORDS_PER_PAGE = 20;

export function EnglishPage() {
  const { data, loading, error } = useBank();
  const [tab, setTab] = useState<'words' | 'sentences'>('words');

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-gray-400 text-sm">题库加载中...</div>
      </div>
    );
  }
  if (error || !data) {
    return <div className="text-center py-20 text-rose-500 text-sm">{error || '题库加载失败'}</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Languages className="text-orange-500" size={24} />
        <h2 className="text-xl font-bold text-gray-800">英语</h2>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => setTab('words')}
          className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${tab === 'words' ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-500'}`}
        >单词</button>
        <button
          onClick={() => setTab('sentences')}
          className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${tab === 'sentences' ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-500'}`}
        >句型跟读</button>
      </div>

      {tab === 'words' && <WordsTab words={data.WORDS} />}
      {tab === 'sentences' && <SentencesTab sentences={data.SENTENCES} />}
    </div>
  );
}

function speak(text: string) {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = 0.8;
    window.speechSynthesis.speak(u);
  }
}

function WordsTab({ words }: { words: BankWord[] }) {
  const [page, setPage] = useState(0);
  const [speaking, setSpeaking] = useState<string | null>(null);

  const totalPages = Math.ceil(words.length / WORDS_PER_PAGE);
  const pageWords = words.slice(page * WORDS_PER_PAGE, (page + 1) * WORDS_PER_PAGE);

  const handleSpeak = (w: BankWord) => {
    speak(w.w);
    setSpeaking(w.w);
    setTimeout(() => setSpeaking((s) => (s === w.w ? null : s)), 1500);
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        {pageWords.map((w) => (
          <button
            key={w.w}
            onClick={() => handleSpeak(w)}
            className={`p-3 rounded-xl border-2 text-left transition-all ${speaking === w.w ? 'border-orange-300 bg-orange-50 scale-[1.02]' : 'border-gray-100 bg-white hover:bg-orange-50'}`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {w.e && <span className="text-xl">{w.e}</span>}
                <div>
                  <div className="font-bold text-gray-800 text-sm">{w.w}</div>
                  <div className="text-xs text-gray-400">{w.zh}</div>
                </div>
              </div>
              <Volume2 size={16} className={`shrink-0 ${speaking === w.w ? 'text-orange-500' : 'text-gray-300'}`} />
            </div>
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between">
        <button
          onClick={() => setPage((p) => Math.max(0, p - 1))}
          disabled={page === 0}
          className="p-2 rounded-lg disabled:opacity-30"
        >
          <ChevronLeft size={20} className="text-gray-500" />
        </button>
        <span className="text-sm text-gray-400">{page + 1} / {totalPages}（共{words.length}词）</span>
        <button
          onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
          disabled={page >= totalPages - 1}
          className="p-2 rounded-lg disabled:opacity-30"
        >
          <ChevronRight size={20} className="text-gray-500" />
        </button>
      </div>
    </div>
  );
}

function SentencesTab({ sentences }: { sentences: BankSentence[] }) {
  const [idx, setIdx] = useState(0);
  const [recording, setRecording] = useState(false);
  const [countdown, setCountdown] = useState(MAX_RECORD_MS / 1000);
  const [clip, setClip] = useState<RecordingResult | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [unsupported, setUnsupported] = useState(false);
  const [checking, setChecking] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [speechScore, setSpeechScore] = useState<number | null>(null);
  const recorderRef = useRef<VoiceRecorder | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const countdownTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const sentence = sentences[idx];

  useEffect(() => {
    if (!isRecordingSupported()) setUnsupported(true);
  }, []);

  useEffect(() => {
    return () => {
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
      if (recorderRef.current) recorderRef.current.cancel();
    };
  }, []);

  const clearCountdown = () => {
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
  };

  const transcribeAndCheck = async (result: RecordingResult) => {
    setChecking(true);
    setTranscript('');
    setSpeechScore(null);
    try {
      const audioBase64 = result.dataUrl.split(',')[1];
      if (!audioBase64) throw new Error('录音数据为空');
      const { data, error } = await supabase.functions.invoke('whisper-transcribe', {
        body: { audioBase64, mime: result.mime, language: 'en' },
      });
      if (error) throw error;
      const spoken = String(data?.transcript ?? '').trim();
      if (!spoken) throw new Error('没有识别到清楚的英文，请再试一次');
      const score = scoreSpeech(spoken, sentence.en);
      setTranscript(spoken);
      setSpeechScore(score);
      recordAnswer(score >= 75, score >= 75 ? 1 : 0, 'english', false);
    } catch (e) {
      setErrorMsg(e instanceof Error ? `识别失败：${e.message}` : '识别失败，请检查网络后重试');
    } finally {
      setChecking(false);
    }
  };

  const handleRecord = async () => {
    setErrorMsg('');
    setClip(null);
    const recorder = new VoiceRecorder();
    recorderRef.current = recorder;
    try {
      await recorder.start();
    } catch {
      setErrorMsg('这个浏览器不支持录音，请用平板上的浏览器打开。');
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
      setClip(result);
      setRecording(false);
      void transcribeAndCheck(result);
    } catch {
      setErrorMsg('录音失败，请重试');
      setRecording(false);
    } finally {
      recorderRef.current = null;
    }
  };

  const handleStop = async () => {
    clearCountdown();
    const recorder = recorderRef.current;
    if (!recorder) { setRecording(false); return; }
    try {
      const result = await recorder.stop();
      setClip(result);
      setRecording(false);
      void transcribeAndCheck(result);
    } catch {
      setErrorMsg('录音失败，请重试');
      setRecording(false);
    } finally {
      recorderRef.current = null;
    }
  };

  const handlePlay = () => {
    if (!clip || !audioRef.current) return;
    audioRef.current.src = clip.dataUrl;
    void audioRef.current.play();
  };

  const handleRerecord = () => {
    setClip(null);
    setTranscript('');
    setSpeechScore(null);
    setErrorMsg('');
    if (audioRef.current) { audioRef.current.pause(); audioRef.current.src = ''; }
  };

  const nextSentence = () => {
    setIdx((i) => (i + 1 < sentences.length ? i + 1 : 0));
    setClip(null);
    setErrorMsg('');
    handleRerecord();
  };

  return (
    <div className="space-y-3">
      <div className="text-sm text-gray-400 text-center">{idx + 1} / {sentences.length}</div>
      <Card className="p-5">
        <div className="text-center py-2">
          <div className="text-xl font-bold text-gray-800 mb-2">{sentence.en}</div>
          <div className="text-sm text-gray-400">{sentence.cn}</div>
          <button
            onClick={() => speak(sentence.en)}
            className="mt-3 inline-flex items-center gap-1 text-sm text-orange-500 font-medium"
          >
            <Volume2 size={16} /> 听原文
          </button>
        </div>

        {unsupported ? (
          <div className="mt-4 bg-amber-50 border border-amber-200 rounded-xl p-4 text-center text-sm text-amber-700">
            这个浏览器不支持录音，请用平板上的浏览器打开。
          </div>
        ) : recording ? (
          <div className="flex flex-col items-center gap-3 mt-4">
            <button
              onClick={handleStop}
              className="w-20 h-20 rounded-full flex items-center justify-center bg-rose-500 animate-pulse text-white shadow-lg active:scale-95 transition-all"
            >
              <Square size={28} />
            </button>
            <div className="flex items-center gap-1.5 text-rose-500 font-bold text-lg">
              <Clock size={18} />{countdown}s
            </div>
            <div className="text-sm text-gray-500">正在录音，点击停止或等待自动结束</div>
          </div>
        ) : clip ? (
          <div className="mt-4 space-y-3">
            <div className="flex items-center gap-3 justify-center">
              <button onClick={handlePlay} className="w-14 h-14 rounded-full flex items-center justify-center bg-emerald-500 text-white shadow-lg active:scale-95 transition-all">
                <Play size={24} />
              </button>
              <button onClick={handleRerecord} className="h-14 px-5 rounded-full flex items-center gap-2 bg-orange-100 text-orange-600 font-medium shadow-sm active:scale-95 transition-all">
                <RotateCcw size={20} />再录一次
              </button>
            </div>
            {checking ? (
              <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 text-center text-sm text-sky-700">正在识别并核对英文…</div>
            ) : speechScore !== null ? (
              <div className={`rounded-xl p-4 text-center border ${speechScore >= 75 ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'}`}>
                <div className={`text-sm font-bold mb-1 ${speechScore >= 75 ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {speechScore >= 75 ? '完成，获得 1 颗星 ⭐' : '再听一遍原文，试着重读一次'}
                </div>
                <div className="text-xs text-gray-600">识别到：{transcript}</div>
                <div className="text-xs text-gray-500 mt-1">文字匹配度 {speechScore}%</div>
                <div className="text-[11px] text-gray-400 mt-2">系统根据语音转写的文字与原句比对；不能准确判断发音口型或音素。</div>
              </div>
            ) : (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-center text-xs text-amber-700">正在准备核对。录音仅用于本次识别，不会保存在学习记录中。</div>
            )}
            <Button className="w-full" onClick={nextSentence}>下一句 →</Button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 mt-4">
            <button
              onClick={handleRecord}
              className="w-20 h-20 rounded-full flex items-center justify-center bg-orange-500 hover:bg-orange-600 text-white shadow-lg active:scale-95 transition-all"
            >
              <Mic size={28} />
            </button>
            <div className="text-sm text-gray-500">点击开始录音（最多6秒）</div>
            <div className="text-xs text-gray-400 text-center max-w-xs">录音会发送到 Supabase 并交由 OpenAI 转写核对；不会保存为录音档案。</div>
          </div>
        )}

        {errorMsg && (
          <div className="mt-3 bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm text-amber-700">{errorMsg}</div>
        )}
        <audio ref={audioRef} />
      </Card>

      <div className="flex justify-between">
        <Button variant="ghost" size="sm" onClick={() => { setIdx((i) => Math.max(0, i - 1)); handleRerecord(); setErrorMsg(''); }}>
          <ChevronLeft size={16} /> 上一句
        </Button>
        <Button variant="ghost" size="sm" onClick={nextSentence}>
          下一句 <ChevronRight size={16} />
        </Button>
      </div>
    </div>
  );
}
