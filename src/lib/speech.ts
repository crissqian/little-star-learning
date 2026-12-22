/**
 * 跨平台语音朗读工具
 *
 * 为什么不再直接用 window.speechSynthesis.speak()：
 *  - WKWebView（Mac App）与部分安卓/鸿蒙内核里，getVoices() 首次返回空数组，
 *    此时直接 speak() 会静默失败，完全没声音也不报错。
 *  - 必须等 voices 加载完（voiceschanged 事件），并显式指定一个英语 voice。
 *  - 部分内核还要求 speak 发生在用户手势的同步调用栈里，否则被静音。
 */

type SpeakOptions = {
  lang?: 'en' | 'zh';
  rate?: number;
};

export type SpeakResult = {
  ok: boolean;
  reason?: 'unsupported' | 'no_voice' | 'error';
  message?: string;
};

const isBrowser = typeof window !== 'undefined';

// ---------- 语音列表就绪 ----------

let cachedVoices: SpeechSynthesisVoice[] = [];
let voicesReady: Promise<SpeechSynthesisVoice[]> | null = null;

/** 等到语音列表真正可用；超时就返回当前拿到的（可能是空） */
export function primeVoices(timeoutMs = 2500): Promise<SpeechSynthesisVoice[]> {
  if (!isBrowser || !('speechSynthesis' in window)) {
    return Promise.resolve([]);
  }
  if (voicesReady) return voicesReady;

  voicesReady = new Promise<SpeechSynthesisVoice[]>((resolve) => {
    const synth = window.speechSynthesis;
    const immediate = synth.getVoices();
    if (immediate.length > 0) {
      cachedVoices = immediate;
      resolve(immediate);
      return;
    }

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      const list = synth.getVoices();
      cachedVoices = list;
      synth.removeEventListener('voiceschanged', onChange);
      resolve(list);
    };
    const onChange = () => {
      if (window.speechSynthesis.getVoices().length > 0) finish();
    };

    synth.addEventListener('voiceschanged', onChange);
    // 保险：某些内核不触发 voiceschanged，直接轮询几次
    const started = Date.now();
    const poll = window.setInterval(() => {
      if (window.speechSynthesis.getVoices().length > 0) {
        window.clearInterval(poll);
        finish();
      } else if (Date.now() - started > timeoutMs) {
        window.clearInterval(poll);
        finish();
      }
    }, 200);
    // 硬超时
    window.setTimeout(() => {
      window.clearInterval(poll);
      finish();
    }, timeoutMs);
  });

  return voicesReady;
}

/** 从语音列表里挑一个最合适的 */
function pickVoice(voices: SpeechSynthesisVoice[], lang: 'en' | 'zh'): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;
  const prefix = lang === 'en' ? 'en' : 'zh';
  const pool = voices.filter((v) => v.lang.toLowerCase().startsWith(prefix));
  if (pool.length === 0) return null;

  // 评分：优先 en-US/zh-CN，其次本地语音（离线可用），再避开系统「特效语音」
  const whitelist =
    lang === 'en'
      ? ['en-US', 'en_US', 'en-GB', 'en_GB']
      : ['zh-CN', 'zh_CN', 'zh-HK', 'zh_HK', 'zh-TW', 'zh_TW', 'zh-SG'];
  const score = (v: SpeechSynthesisVoice) => {
    let s = 0;
    const tag = `${v.lang}`.replace('_', '-').toLowerCase();
    if (whitelist.some((w) => tag === w.replace('_', '-').toLowerCase())) s += 100;
    if (v.localService) s += 30;
    // 特效语音名字（Bells/Bubbles/Boing…）扣分
    if (/^(Bells|Bubbles|Boing|Cellos|Wobble|Albert|Bad News|Good News|Bahh|Jester|Organ|Superstar|Trinoids|Whisper|Zarvox)$/i.test(v.name)) {
      s -= 50;
    }
    // 常见优质语音名加分
    if (/^(Samantha|Alex|Ava|Allison|Susan|Tom|Karen|Daniel|Moira|Tessa|Ting-?Ting|Sin-?Ji|Mei-?Jia|Xiaoxiao|Yunxi|Huihui|Yaoyao|Kangkang)$/i.test(v.name)) s += 40;
    if (lang === 'zh' && /普通话|中文|Mandarin|Chinese/i.test(v.name)) s += 25;
    return s;
  };

  return pool.slice().sort((a, b) => score(b) - score(a))[0];
}

// ---------- 播放 ----------

let currentAudio: HTMLAudioElement | null = null;

function stopAudio() {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.src = '';
    currentAudio = null;
  }
}

/** 用 <audio> 播放一段音频（用于云端 TTS） */
export function playAudioUrl(url: string): Promise<void> {
  stopAudio();
  return new Promise((resolve, reject) => {
    const audio = new Audio(url);
    audio.preload = 'auto';
    currentAudio = audio;
    audio.onended = () => resolve();
    audio.onerror = () => reject(new Error('音频播放失败'));
    void audio.play().catch(reject);
  });
}

/** 有道词典发声地址：不依赖设备语音包 */
function youdaoUrl(text: string): string {
  return `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(text)}&type=2`;
}

/**
 * 播放云端音频，只等到「真的开始出声」就返回，不等播完。
 * 为什么要这么写：鸿蒙平板上 getVoices() 是 0，系统 TTS 一句也不出，
 * 而 Mac 上有语音包所以能响 —— 同一份代码两种表现。云端音频是唯一通吃的路。
 */
function playAudioStarted(url: string, waitMs = 1600): Promise<void> {
  stopAudio();
  return new Promise((resolve, reject) => {
    const audio = new Audio(url);
    audio.preload = 'auto';
    currentAudio = audio;
    let settled = false;
    const finish = (err?: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (err) reject(err);
      else resolve();
    };
    const timer = setTimeout(() => {
      if (audio.readyState >= 2) finish();
      else finish(new Error('音频加载超时'));
    }, waitMs);
    audio.onplaying = () => finish();
    audio.onended = () => finish();
    audio.onerror = () => finish(new Error('音频加载失败'));
    void audio.play().catch((e) => finish(e as Error));
  });
}

async function tryCloudSpeech(text: string, lang: 'en' | 'zh'): Promise<boolean> {
  if (lang !== 'en') return false; // 目前只有英文音源稳定
  if (!text.trim()) return false;
  try {
    await playAudioStarted(youdaoUrl(text));
    return true;
  } catch {
    return false;
  }
}

function synthSpeak(text: string, opts: SpeakOptions): Promise<SpeakResult> {
  const synth = window.speechSynthesis;
  const lang = opts.lang ?? 'en';
  const voice = pickVoice(cachedVoices, lang);

  return new Promise((resolve) => {
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang === 'en' ? 'en-US' : 'zh-CN';
    utter.rate = opts.rate ?? 0.85;
    utter.pitch = 1;
    utter.volume = 1;
    if (voice) utter.voice = voice;

    let done = false;
    let started = false;
    const settle = (r: SpeakResult) => {
      if (done) return;
      done = true;
      resolve(r);
    };

    utter.onstart = () => {
      started = true;
    };
    utter.onend = () => settle({ ok: true });
    utter.onerror = (e) => {
      settle({
        ok: false,
        reason: 'error',
        message: (e as SpeechSynthesisErrorEvent)?.error || 'speak error',
      });
    };

    try {
      if (synth.speaking || synth.pending) {
        synth.cancel();
      }
      if (synth.paused) {
        synth.resume();
      }
      synth.speak(utter);
    } catch (err) {
      settle({ ok: false, reason: 'error', message: String(err) });
      return;
    }

    // 没 voice 时大概率会静默失败，2 秒内没有 onstart 就判定失败
    if (!voice) {
      window.setTimeout(() => {
        if (!started) {
          settle({ ok: false, reason: 'no_voice', message: '没有可用的语音包' });
        }
      }, 2000);
    }
  });
}

/**
 * 朗读一段文字。
 * 必须在用户点击的同步调用栈里调用（不要在 await 之后才调），否则部分内核会拒绝发声。
 */
export async function speakText(text: string, opts: SpeakOptions = {}): Promise<SpeakResult> {
  if (!isBrowser) {
    return { ok: false, reason: 'unsupported', message: '当前环境不支持语音朗读' };
  }

  stopAudio();

  const lang = opts.lang ?? 'en';
  const hasSynth = 'speechSynthesis' in window;
  if (hasSynth && cachedVoices.length === 0) {
    const imm = window.speechSynthesis.getVoices();
    if (imm.length > 0) cachedVoices = imm;
  }

  // 1) 若设备支持系统语音，必须在点击的同步调用栈内直接发起 speechSynthesis.speak()；
  //    不能先 await 云端音频，否则一旦云端超时或 500（如长句），Safari/iPad 会静音拦截！
  if (hasSynth) {
    const first = await synthSpeak(text, opts);
    if (first.ok) return first;

    await primeVoices(2000);
    if (pickVoice(cachedVoices, lang)) {
      const second = await synthSpeak(text, opts);
      if (second.ok) return second;
    }
  }

  // 2) 设备无系统语音（如部分鸿蒙平板）或系统朗读失败时，降级走云端音频
  if (await tryCloudSpeech(text, lang)) {
    return { ok: true };
  }

  if (!hasSynth) {
    return { ok: false, reason: 'unsupported', message: '当前环境不支持语音朗读' };
  }

  return {
    ok: false,
    reason: 'no_voice',
    message: '设备上没有可用的英语语音包，请在系统设置中安装英文语音',
  };
}

/** 停止当前朗读 */
export function stopSpeaking() {
  stopAudio();
  if (isBrowser && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

/** 供 UI 显示：当前设备是否装了英语语音 */
export async function hasEnglishVoice(): Promise<boolean> {
  if (!isBrowser || !('speechSynthesis' in window)) return false;
  const voices = await primeVoices(2000);
  return pickVoice(voices, 'en') !== null;
}

/** 供 UI 显示：当前选中的英语语音名 */
export async function currentEnglishVoiceName(): Promise<string | null> {
  if (!isBrowser || !('speechSynthesis' in window)) return null;
  const voices = await primeVoices(2000);
  return pickVoice(voices, 'en')?.name ?? null;
}
