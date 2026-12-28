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
  accent?: 'en-AU' | 'en-US' | 'en-GB';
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
let voicesPrimed = false;
let voicesReady: Promise<SpeechSynthesisVoice[]> | null = null;

/** 等到语音列表真正可用；超时就返回当前拿到的（可能是空） */
export function primeVoices(timeoutMs = 2500): Promise<SpeechSynthesisVoice[]> {
  if (!isBrowser || !('speechSynthesis' in window)) {
    voicesPrimed = true;
    return Promise.resolve([]);
  }
  if (voicesReady) return voicesReady;

  voicesReady = new Promise<SpeechSynthesisVoice[]>((resolve) => {
    const synth = window.speechSynthesis;
    const immediate = synth.getVoices();
    if (immediate.length > 0) {
      cachedVoices = immediate;
      voicesPrimed = true;
      resolve(immediate);
      return;
    }

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      const list = synth.getVoices();
      cachedVoices = list;
      voicesPrimed = true;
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
function pickVoice(
  voices: SpeechSynthesisVoice[],
  lang: 'en' | 'zh',
  accent?: 'en-AU' | 'en-US' | 'en-GB',
): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;
  const prefix = lang === 'en' ? 'en' : 'zh';
  const pool = voices.filter((v) => v.lang.toLowerCase().startsWith(prefix));
  if (pool.length === 0) return null;

  // 评分：优先 en-AU/en-US/en-GB 或 zh-CN，其次本地语音（离线可用），再避开系统「特效语音」
  const whitelist =
    lang === 'en'
      ? ['en-AU', 'en_AU', 'en-US', 'en_US', 'en-GB', 'en_GB']
      : ['zh-CN', 'zh_CN', 'zh-HK', 'zh_HK', 'zh-TW', 'zh_TW', 'zh-SG'];
  const preferredAccent = accent?.toLowerCase();
  const score = (v: SpeechSynthesisVoice) => {
    let s = 0;
    const tag = `${v.lang}`.replace('_', '-').toLowerCase();
    if (whitelist.some((w) => tag === w.replace('_', '-').toLowerCase())) s += 100;
    if (preferredAccent && tag === preferredAccent) s += 80;
    if (v.localService) s += 200;
    // 在线 Google 语音在国内网络下常挂死且不触发 onerror
    if (!v.localService && /^Google/i.test(v.name)) s -= 150;
    // 特效语音名字（Bells/Bubbles/Boing…）扣分
    if (/^(Bells|Bubbles|Boing|Cellos|Wobble|Albert|Bad News|Good News|Bahh|Jester|Organ|Superstar|Trinoids|Whisper|Zarvox)$/i.test(v.name)) {
      s -= 50;
    }
    // 常见优质语音名加分（含澳洲 Karen / Catherine / Gordon）
    if (/^(Samantha|Alex|Ava|Allison|Susan|Tom|Karen|Catherine|Gordon|Daniel|Moira|Tessa|Ting-?Ting|Sin-?Ji|Mei-?Jia|Xiaoxiao|Yunxi|Huihui|Yaoyao|Kangkang)$/i.test(v.name)) s += 40;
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

/** 有道词典发声地址：仅单词稳定，句子常返回 500 */
function youdaoUrl(text: string): string {
  return `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(text)}&type=2`;
}

/** 百度翻译 TTS：国内/鸿蒙平板直连支持整句中英文（配合 index.html no-referrer） */
function baiduTtsUrl(text: string, lang: 'en' | 'zh'): string {
  const lan = lang === 'en' ? 'en' : 'zh';
  const spd = lang === 'en' ? 3 : 4;
  return `https://fanyi.baidu.com/gettts?lan=${lan}&text=${encodeURIComponent(text)}&spd=${spd}&source=web`;
}

/** Google 翻译 TTS：海外/澳洲网络备用（支持 en-AU） */
function googleTtsUrl(text: string, lang: 'en' | 'zh', accent?: 'en-AU' | 'en-US' | 'en-GB'): string {
  const tl = lang === 'en' ? (accent ?? 'en') : 'zh-CN';
  return `https://translate.google.com/translate_tts?ie=UTF-8&tl=${encodeURIComponent(tl)}&client=tw-ob&q=${encodeURIComponent(text)}`;
}

/**
 * 播放云端音频，只等到「真的开始出声」就返回，不等播完。
 * 为什么要这么写：鸿蒙平板上 getVoices() 是 0，系统 TTS 一句也不出，
 * 而 Mac 上有语音包所以能响 —— 同一份代码两种表现。云端音频是唯一通吃的路。
 */
function playAudioStarted(url: string, waitMs = 2200): Promise<void> {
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

function splitSpeechChunks(text: string, maxLen = 100): string[] {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) return [];
  const sentences = normalized
    .split(/(?<=[。！？；!?])\s*|(?<=[.,;:])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const chunks: string[] = [];
  for (const s of sentences) {
    if (s.length <= maxLen) {
      chunks.push(s);
    } else if (/\s/.test(s)) {
      const words = s.split(/\s+/);
      let buf = '';
      for (const w of words) {
        if (buf && buf.length + 1 + w.length > maxLen) {
          chunks.push(buf);
          buf = w;
        } else {
          buf = buf ? `${buf} ${w}` : w;
        }
      }
      if (buf) chunks.push(buf);
    } else {
      // 中文等无空格长句按字符切分
      for (let i = 0; i < s.length; i += maxLen) {
        chunks.push(s.slice(i, i + maxLen));
      }
    }
  }
  return chunks.length > 0 ? chunks : [normalized.slice(0, maxLen)];
}

async function playChunkList(urls: string[]): Promise<boolean> {
  if (urls.length === 0) return false;
  try {
    if (urls.length === 1) {
      await playAudioStarted(urls[0]);
      return true;
    }
    for (const url of urls) {
      await playAudioUrl(url);
    }
    return true;
  } catch {
    return false;
  }
}

async function tryCloudSpeech(
  text: string,
  lang: 'en' | 'zh',
  accent?: 'en-AU' | 'en-US' | 'en-GB',
): Promise<boolean> {
  const clean = text.trim();
  if (!clean) return false;
  const chunks = splitSpeechChunks(clean, 100);

  // 1) 百度 TTS：国内鸿蒙平板 & 海外均可直连，且稳定支持整句中英文
  if (await playChunkList(chunks.map((c) => baiduTtsUrl(c, lang)))) {
    return true;
  }

  // 2) 单个英文词可回退到有道词典发音（有道对多词句子会返回 500）
  if (lang === 'en' && !/\s/.test(clean)) {
    if (await playChunkList([youdaoUrl(clean)])) {
      return true;
    }
  }

  // 3) 海外/澳洲网络兜底：Google TTS（支持 en-AU）
  if (await playChunkList(chunks.map((c) => googleTtsUrl(c, lang, accent)))) {
    return true;
  }

  return false;
}

function synthSpeak(text: string, opts: SpeakOptions): Promise<SpeakResult> {
  const synth = window.speechSynthesis;
  const lang = opts.lang ?? 'en';
  const voice = pickVoice(cachedVoices, lang, opts.accent);

  return new Promise((resolve) => {
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = opts.accent ?? (lang === 'en' ? 'en-US' : 'zh-CN');
    utter.rate = opts.rate ?? 0.85;
    utter.pitch = 1;
    utter.volume = 1;
    if (voice) utter.voice = voice;

    let done = false;
    let started = false;
    let startTimer: number | null = null;
    const settle = (r: SpeakResult) => {
      if (done) return;
      done = true;
      if (startTimer !== null) {
        window.clearTimeout(startTimer);
        startTimer = null;
      }
      resolve(r);
    };

    utter.onstart = () => {
      started = true;
      if (startTimer !== null) {
        window.clearTimeout(startTimer);
        startTimer = null;
      }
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

    // 无论有没有 voice，若 1.2 秒内没有真正开始出声，立刻超时释放并走云端降级
    startTimer = window.setTimeout(() => {
      if (!started) {
        try {
          synth.cancel();
        } catch {
          /* ignore */
        }
        settle({
          ok: false,
          reason: voice ? 'error' : 'no_voice',
          message: voice ? '语音引擎无响应' : '没有可用的语音包',
        });
      }
    }, 1200);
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

  const knownVoice = hasSynth && cachedVoices.length > 0 ? pickVoice(cachedVoices, lang, opts.accent) : null;
  // 包含两种情况：1) 语音列表已加载但无该语言；2) 已预热完毕但列表仍为空（如鸿蒙平板 getVoices()===0）
  const knownNoVoice = hasSynth && ((cachedVoices.length > 0 && !knownVoice) || (voicesPrimed && cachedVoices.length === 0));

  // 若已知设备没有对应语言的本地语音包，直接同步走云端音频，避免等待超时后被 Safari/iPad/鸿蒙拦截手势
  if (knownNoVoice && (await tryCloudSpeech(text, lang, opts.accent))) {
    return { ok: true };
  }

  // 1) 若设备支持系统语音，必须在点击的同步调用栈内直接发起 speechSynthesis.speak()；
  //    不能先 await 云端音频，否则一旦云端超时，Safari/iPad 会静音拦截！
  if (hasSynth && !knownNoVoice) {
    const first = await synthSpeak(text, opts);
    if (first.ok) return first;

    await primeVoices(1500);
    if (pickVoice(cachedVoices, lang, opts.accent)) {
      const second = await synthSpeak(text, opts);
      if (second.ok) return second;
    }
  }

  // 2) 设备无系统语音（如部分鸿蒙平板）或系统朗读失败时，降级走云端音频
  if (await tryCloudSpeech(text, lang, opts.accent)) {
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
