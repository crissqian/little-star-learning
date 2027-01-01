/**
 * 自然拼读逻辑层（Phonics 3.0）
 * ---------------------------------------------------------------------------
 * 内容（词库 / 故事 / 高频词）全部在 phonics-content.ts，这里只放纯函数：
 *  - 音素块还原、题型定义、题目生成（7 种题型）
 *  - 单课闯关 / 跨课混合闯关
 *  - 高频词闯关（listen / meaning / cloze）
 *
 * 兼容约定：
 *  - itemId 仍然是 `ph:${word}`（与 1.0 的掌握度数据兼容）
 *  - 魔法 e 的音素块写作 a_e / i_e / o_e / u_e，还原单词时去下划线再补词尾 e
 */
import { shuffleWithSeed } from '@/lib/shuffle';
import { PHONICS_STAGES, SIGHT_WORDS } from '@/lib/phonics-content';
import type {
  PhonicsUnit,
  PhonicsWord,
  PhonicsStage,
  SightWord,
} from '@/lib/phonics-content';

export { PHONICS_STAGES, SIGHT_WORDS };
export type {
  PhonicsUnit,
  PhonicsWord,
  PhonicsStage,
  PhonicsSentence,
  PhonicsStory,
  PhonicsStoryQuestion,
  SightWord,
} from '@/lib/phonics-content';

/** 把音素块拼回单词（魔法 e 的 a_e 这类块还原时去掉下划线并补词尾 e） */
export function joinChunks(chunks: string[]): string {
  const magicE = chunks.some((c) => /_e$/.test(c));
  return chunks.map((c) => c.replace(/_e$/, '')).join('') + (magicE ? 'e' : '');
}

export function focusChunkOf(word: PhonicsWord): string {
  return word.chunks[word.focusIdx];
}

/** 拼写不同但发音相同的课组，「找不同音」题里不能互相拿来当干扰项 */
export const SAME_SOUND_UNIT_GROUPS: string[][] = [
  ['a-e', 'ai-ay'],
  ['o-e', 'oa-ow'],
];

export function isSameSoundUnit(a: string, b: string): boolean {
  return SAME_SOUND_UNIT_GROUPS.some((g) => g.includes(a) && g.includes(b));
}

export function allPhonicsUnits(stages: PhonicsStage[] = PHONICS_STAGES): PhonicsUnit[] {
  return stages.flatMap((s) => s.units);
}

export function allPhonicsWords(stages: PhonicsStage[] = PHONICS_STAGES): PhonicsWord[] {
  return allPhonicsUnits(stages).flatMap((u) => u.words);
}

/** 全部小故事（只为方便 UI 遍历，不含逻辑） */
export function allPhonicsStories(stages: PhonicsStage[] = PHONICS_STAGES) {
  return stages
    .filter((s) => Boolean(s.story))
    .map((s) => ({ stageId: s.id, stageNum: s.stageNum, story: s.story! }));
}

/** 某一阶里出现过的全部重点音素块（用来出「补字母组合」的干扰项） */
function focusPoolOfStage(stages: PhonicsStage[], unitId: string): string[] {
  const stage = stages.find((s) => s.units.some((u) => u.id === unitId));
  if (!stage) return [];
  const seen: string[] = [];
  for (const u of stage.units) {
    for (const w of u.words) {
      const fc = focusChunkOf(w);
      if (!seen.includes(fc)) seen.push(fc);
    }
  }
  return seen;
}

/**
 * 干扰项池：先用本阶的重点块；本阶不够（例如第 6 阶 -y 课只有「y」一种）时，
 * 再用全库重点块补齐，保证「补字母组合」始终有 4 个互不相同的选项。
 */
function distractorPool(stages: PhonicsStage[], unitId: string, focus: string, size: number): string[] {
  const local = focusPoolOfStage(stages, unitId).filter((c) => c !== focus);
  if (local.length >= size) return local;
  const extra: string[] = [];
  for (const w of allPhonicsWords(stages)) {
    const fc = focusChunkOf(w);
    if (fc !== focus && !local.includes(fc) && !extra.includes(fc)) extra.push(fc);
  }
  return [...local, ...extra];
}

export type PhonicsQuizKind =
  | 'listen_pick'
  | 'fill_grapheme'
  | 'minimal_pair'
  | 'spell_tiles'
  | 'sentence_cloze'
  | 'picture_spell'
  | 'odd_sound';

export const PHONICS_QUIZ_KINDS: PhonicsQuizKind[] = [
  'listen_pick',
  'fill_grapheme',
  'minimal_pair',
  'spell_tiles',
  'sentence_cloze',
  'picture_spell',
  'odd_sound',
];

export const PHONICS_QUIZ_META: Record<PhonicsQuizKind, { label: string; hint: string }> = {
  listen_pick: { label: '听音选词', hint: '点喇叭听单词，选出你听到的那一个' },
  fill_grapheme: { label: '补字母组合', hint: '听一听，横线上缺的是哪一块拼读积木？' },
  minimal_pair: { label: '辨音二选一', hint: '两个词只差一个音，听清是哪一个' },
  spell_tiles: { label: '听音拼词', hint: '按顺序点字母，把听到的单词拼出来' },
  sentence_cloze: { label: '读句选词', hint: '读一读句子，选出最合适的单词' },
  picture_spell: { label: '看图选拼写', hint: '看图猜单词，选出拼写正确的那一个' },
  odd_sound: { label: '找不同音', hint: '哪个词里彩色字母的发音和其他两个不一样？' },
};

export interface PhonicsQuestion {
  id: string;
  kind: PhonicsQuizKind;
  unitId: string;
  word: PhonicsWord;
  prompt: string;
  /** 选择题选项；spell_tiles 时为空数组（字母块见 tiles） */
  options: string[];
  answer: string;
  explain: string;
  /** 进入这道题时自动朗读的文本（听力题） */
  autoSpeak?: string;
  /** 可点喇叭重听的内容（选择题用） */
  speak?: string;
  /** 句子题：空格前后的文本与中文 */
  sentence?: { before: string; after: string; zh: string };
  /** 选项对应的图片（答题后展示，或看图题使用） */
  optionEmojis?: Record<string, string>;
  /** 选项单词的音素块（「找不同音」高亮用） */
  optionChunks?: Record<string, { chunks: string[]; focusIdx: number }>;
  /** 看图题：图片 + 中文 */
  picture?: { e: string; zh: string };
  /** 拼词题：可点的字母块（带唯一 id，允许重复字母） */
  tiles?: { id: string; ch: string }[];
}

/** 某个词在某个单元里能不能出这种题 */
export function canBuildQuestion(kind: PhonicsQuizKind, unit: PhonicsUnit, word: PhonicsWord): boolean {
  if (kind === 'sentence_cloze') return unit.sentences.some((s) => s.target === word.w);
  if (kind === 'minimal_pair') return unit.minimalPairs.some((p) => p[0] === word.w);
  if (kind === 'odd_sound') return unit.oddSoundEligible !== false;
  if (kind === 'spell_tiles') return word.w.length >= 2 && word.w.length <= 8;
  return true;
}

function pickOne<T>(list: T[], seed: string): T {
  return shuffleWithSeed(list, seed)[0];
}

/** 把 focus 块换成同阶其他音素块，造一个错误拼写 */
function mutateFocusChunk(word: PhonicsWord, stages: PhonicsStage[], seed: string): string | null {
  const pool = distractorPool(stages, unitIdOfWord(word, stages), focusChunkOf(word), 1);
  if (pool.length === 0) return null;
  const alt = pickOne(pool, seed);
  const chunks = word.chunks.map((c, i) => (i === word.focusIdx ? alt : c));
  const candidate = joinChunks(chunks);
  return candidate !== word.w ? candidate : null;
}

function unitIdOfWord(word: PhonicsWord, stages: PhonicsStage[]): string {
  for (const s of stages) {
    for (const u of s.units) {
      if (u.words.includes(word)) return u.id;
    }
  }
  return '';
}

function swapLetter(word: string, seed: string): string {
  if (word.length < 2) return word;
  const pairs: [number, number][] = [];
  for (let i = 0; i < word.length - 1; i += 1) pairs.push([i, i + 1]);
  const [a, b] = pickOne(pairs, seed);
  const chars = word.split('');
  [chars[a], chars[b]] = [chars[b], chars[a]];
  return chars.join('');
}

export function buildQuestion(
  kind: PhonicsQuizKind,
  unit: PhonicsUnit,
  word: PhonicsWord,
  stages: PhonicsStage[],
  seed: string,
): PhonicsQuestion {
  const id = `${kind}:${unit.id}:${word.w}:${seed}`;
  const focus = focusChunkOf(word);
  const chunksText = word.chunks.join(' + ');

  switch (kind) {
    case 'listen_pick': {
      const others = shuffleWithSeed(
        unit.words.filter((x) => x.w !== word.w),
        `${seed}:lp:${word.w}`,
      ).slice(0, 3);
      const options = shuffleWithSeed(
        [word.w, ...others.map((x) => x.w)],
        `${seed}:lpo:${word.w}`,
      );
      return {
        id,
        kind,
        unitId: unit.id,
        word,
        prompt: PHONICS_QUIZ_META.listen_pick.hint,
        options,
        answer: word.w,
        autoSpeak: word.w,
        speak: word.w,
        explain: `${chunksText} → ${word.w}（${word.zh}）`,
      };
    }

    case 'fill_grapheme': {
      const pool = distractorPool(stages, unit.id, focus, 3);
      const distractors = shuffleWithSeed(pool, `${seed}:fg:${word.w}`).slice(0, 3);
      const options = shuffleWithSeed([focus, ...distractors], `${seed}:fgo:${word.w}`);
      return {
        id,
        kind,
        unitId: unit.id,
        word,
        prompt: PHONICS_QUIZ_META.fill_grapheme.hint,
        options,
        answer: focus,
        autoSpeak: word.w,
        speak: word.w,
        explain: `${word.w} = ${chunksText}，重点积木是「${focus}」`,
      };
    }

    case 'minimal_pair': {
      const anchored = unit.minimalPairs.filter((p) => p[0] === word.w);
      const pair = pickOne(anchored.length ? anchored : unit.minimalPairs, `${seed}:mp:${word.w}`);
      const spoken = pickOne(pair, `${seed}:mpp:${word.w}`);
      const options = shuffleWithSeed(pair, `${seed}:mpo:${word.w}`);
      const other = pair[0] === spoken ? pair[1] : pair[0];
      return {
        id,
        kind,
        unitId: unit.id,
        word,
        prompt: PHONICS_QUIZ_META.minimal_pair.hint,
        options,
        answer: spoken,
        autoSpeak: spoken,
        speak: spoken,
        explain: `听到的是 ${spoken}。${pair[0]} 和 ${pair[1]} 只差一个音，要听清「${focus}」的发音哦（${other} 是另一个）`,
      };
    }

    case 'spell_tiles': {
      const letters = word.w.split('');
      const extras = shuffleWithSeed(
        'abcdefghijklmnopqrstuvwxyz'.split('').filter((ch) => !letters.includes(ch)),
        `${seed}:ste:${word.w}`,
      ).slice(0, 2);
      const shuffled = shuffleWithSeed([...letters, ...extras], `${seed}:st:${word.w}`);
      const tiles = shuffled.map((ch, i) => ({ id: `${i}-${ch}`, ch }));
      return {
        id,
        kind,
        unitId: unit.id,
        word,
        prompt: PHONICS_QUIZ_META.spell_tiles.hint,
        options: [],
        answer: word.w,
        autoSpeak: word.w,
        speak: word.w,
        explain: `${chunksText} → ${word.w}（${word.zh}）`,
        tiles,
      };
    }

    case 'sentence_cloze': {
      const candidates = unit.sentences.filter((s) => s.target === word.w);
      const sent = pickOne(candidates.length ? candidates : unit.sentences, `${seed}:sc:${word.w}`);
      const target = sent.target;
      const idx = sent.text.indexOf(target);
      const before = sent.text.slice(0, idx);
      const after = sent.text.slice(idx + target.length);
      const others = shuffleWithSeed(
        unit.words.filter((x) => x.w !== target),
        `${seed}:sco:${word.w}`,
      ).slice(0, 2);
      const options = shuffleWithSeed(
        [target, ...others.map((x) => x.w)],
        `${seed}:scol:${word.w}`,
      );
      const targetWord = unit.words.find((x) => x.w === target) ?? word;
      return {
        id,
        kind,
        unitId: unit.id,
        word: targetWord,
        prompt: PHONICS_QUIZ_META.sentence_cloze.hint,
        options,
        answer: target,
        sentence: { before, after, zh: sent.zh },
        explain: `${sent.text}（${sent.zh}）`,
      };
    }

    case 'picture_spell': {
      const wrongSet = new Set<string>();
      const fromFocus = mutateFocusChunk(word, stages, `${seed}:ps1:${word.w}`);
      if (fromFocus) wrongSet.add(fromFocus);
      const swapped = swapLetter(word.w, `${seed}:ps2:${word.w}`);
      if (swapped !== word.w) wrongSet.add(swapped);
      // 不够 2 个错误项时，用同课另一个词补位
      for (const other of shuffleWithSeed(unit.words, `${seed}:ps3:${word.w}`)) {
        if (wrongSet.size >= 2) break;
        if (other.w !== word.w) wrongSet.add(other.w);
      }
      const options = shuffleWithSeed(
        [word.w, ...Array.from(wrongSet).slice(0, 2)],
        `${seed}:pso:${word.w}`,
      );
      return {
        id,
        kind,
        unitId: unit.id,
        word,
        prompt: PHONICS_QUIZ_META.picture_spell.hint,
        options,
        answer: word.w,
        speak: word.w,
        picture: { e: word.e, zh: word.zh },
        explain: `${chunksText} → ${word.w}（${word.zh}）`,
      };
    }

    case 'odd_sound': {
      const sameUnit = shuffleWithSeed(
        unit.words.filter((x) => x.w !== word.w),
        `${seed}:os:${word.w}`,
      ).slice(0, 1);
      const otherUnits = allPhonicsUnits(stages).filter(
        (u) => u.id !== unit.id && u.oddSoundEligible !== false && !isSameSoundUnit(u.id, unit.id),
      );
      const otherWords = shuffleWithSeed(
        otherUnits.flatMap((u) => u.words),
        `${seed}:osw:${word.w}`,
      );
      const used = new Set([word.w, ...sameUnit.map((x) => x.w)]);
      const odd = otherWords.find((x) => !used.has(x.w)) ?? otherWords[0];
      const all = [word, ...sameUnit, odd];
      const options = shuffleWithSeed(
        all.map((x) => x.w),
        `${seed}:oso:${word.w}`,
      );
      const optionChunks: Record<string, { chunks: string[]; focusIdx: number }> = {};
      for (const x of all) optionChunks[x.w] = { chunks: x.chunks, focusIdx: x.focusIdx };
      return {
        id,
        kind,
        unitId: unit.id,
        word,
        prompt: PHONICS_QUIZ_META.odd_sound.hint,
        options,
        answer: odd.w,
        optionChunks,
        explain: `${odd.w} 里的「${focusChunkOf(odd)}」发音和另外两个不一样；${word.w}、${sameUnit[0].w} 里的「${focus}」才是同一课的音。`,
      };
    }
  }
}

/**
 * 给一组单词分配题型：优先「本轮题型互不重复」，
 * 词数多于题型数（7 种）时，第二轮再重复，但不会连着两题同型。
 */
function assignKinds(words: PhonicsWord[], kinds: PhonicsQuizKind[], unit: PhonicsUnit): PhonicsQuizKind[] {
  const usedThisCycle = new Set<PhonicsQuizKind>();
  const result: PhonicsQuizKind[] = [];
  for (const w of words) {
    const last = result.length ? result[result.length - 1] : null;
    let pick = kinds.find((k) => !usedThisCycle.has(k) && canBuildQuestion(k, unit, w));
    if (!pick) {
      usedThisCycle.clear();
      pick = kinds.find((k) => k !== last && canBuildQuestion(k, unit, w));
    }
    if (!pick) pick = kinds.find((k) => canBuildQuestion(k, unit, w)) ?? 'listen_pick';
    usedThisCycle.add(pick);
    result.push(pick);
  }
  return result;
}

/** 一课的闯关题：默认抽 8 题，题型尽量不重复；换 seed 就换一套题型搭配 */
export function buildUnitRound(
  unit: PhonicsUnit,
  stages: PhonicsStage[],
  seed: string,
  count = 8,
): PhonicsQuestion[] {
  const words = shuffleWithSeed(unit.words, `${seed}:words`).slice(0, Math.min(count, unit.words.length));
  const kinds = shuffleWithSeed(PHONICS_QUIZ_KINDS, `${seed}:kinds`);
  const assigned = assignKinds(words, kinds, unit);
  return words.map((w, i) => buildQuestion(assigned[i], unit, w, stages, `${seed}:q${i}`));
}

/** 跨课混合闯关：从学过的课里抽词，题型轮换、尽量不连着重复 */
export function buildMixedQuiz(
  units: PhonicsUnit[],
  stages: PhonicsStage[],
  seed: string,
  count = 10,
): PhonicsQuestion[] {
  const pool = units.flatMap((u) => u.words.map((w) => ({ unit: u, word: w })));
  if (pool.length === 0) return [];
  const picked = shuffleWithSeed(pool, `${seed}:mixed`).slice(0, Math.min(count, pool.length));
  const kinds = shuffleWithSeed(PHONICS_QUIZ_KINDS, `${seed}:mkinds`);
  const out: PhonicsQuestion[] = [];
  let lastKind: PhonicsQuizKind | null = null;
  picked.forEach(({ unit, word }, i) => {
    let chosen: PhonicsQuizKind | null = null;
    for (let k = 0; k < kinds.length; k += 1) {
      const kind = kinds[(i + k) % kinds.length];
      if (kind === lastKind) continue;
      if (!canBuildQuestion(kind, unit, word)) continue;
      chosen = kind;
      break;
    }
    if (!chosen) {
      chosen = kinds.find((k) => canBuildQuestion(k, unit, word)) ?? 'listen_pick';
    }
    lastKind = chosen;
    out.push(buildQuestion(chosen, unit, word, stages, `${seed}:mq${i}`));
  });
  return out;
}

/* ========================================================================== */
/* 高频词（Sight Words）闯关                                                     */
/* ========================================================================== */

export type SightQuizKind = 'listen' | 'meaning' | 'cloze';

export const SIGHT_QUIZ_KINDS: SightQuizKind[] = ['listen', 'meaning', 'cloze'];

export const SIGHT_QUIZ_META: Record<SightQuizKind, { label: string; hint: string }> = {
  listen: { label: '听词选词', hint: '点喇叭听单词，选出你听到的那一个' },
  meaning: { label: '看词选意思', hint: '选出这个词的中文意思' },
  cloze: { label: '读句填词', hint: '读一读句子，选出横线上该放哪个词' },
};

export interface SightQuestion {
  id: string;
  kind: SightQuizKind;
  word: SightWord;
  prompt: string;
  options: string[];
  answer: string;
  speak: string;
  explain: string;
  /** 填进空格时展示的原句写法（保大小写） */
  fill?: string;
  sentence?: { before: string; after: string; zh: string };
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** 把句子里的目标词挖空（大小写不敏感，The / the 都算） */
export function blankOutSentence(
  text: string,
  target: string,
): { before: string; after: string; match: string } | null {
  const m = new RegExp(`\\b${escapeRe(target)}\\b`, 'i').exec(text);
  if (!m) return null;
  return {
    before: text.slice(0, m.index),
    after: text.slice(m.index + m[0].length),
    // 原句里的大小写要保留：句首的 She / The 不能填成小写
    match: m[0],
  };
}

/** 句子里已经出现过的词不能当干扰项，否则一道题会出现两个都对的答案 */
function wordsInSentence(text: string, words: SightWord[]): string[] {
  return words
    .filter((x) => new RegExp(`\\b${escapeRe(x.w)}\\b`, 'i').test(text))
    .map((x) => x.w);
}

/** 高频词一轮：默认 6 题，听词 / 看词选意 / 读句填词轮着来 */
export function buildSightRound(seed: string, count = 6, pool: SightWord[] = SIGHT_WORDS): SightQuestion[] {
  const picked = shuffleWithSeed(pool, `${seed}:pick`).slice(0, Math.min(count, pool.length));
  return picked.map((word, i) => {
    const kind = SIGHT_QUIZ_KINDS[i % SIGHT_QUIZ_KINDS.length];
    const id = `${kind}:${word.w}:${seed}:${i}`;

    if (kind === 'listen') {
      const others = shuffleWithSeed(
        SIGHT_WORDS.filter((x) => x.w !== word.w),
        `${seed}:lo:${word.w}`,
      ).slice(0, 3);
      return {
        id,
        kind,
        word,
        prompt: SIGHT_QUIZ_META.listen.hint,
        options: shuffleWithSeed([word.w, ...others.map((x) => x.w)], `${seed}:loo:${word.w}`),
        answer: word.w,
        speak: word.w,
        explain: `${word.w} = ${word.zh}；例：${word.sentence}`,
      };
    }

    if (kind === 'meaning') {
      const others: SightWord[] = [];
      for (const x of shuffleWithSeed(SIGHT_WORDS.filter((y) => y.w !== word.w), `${seed}:mo:${word.w}`)) {
        if (others.length >= 3) break;
        if (x.zh !== word.zh && !others.some((o) => o.zh === x.zh)) others.push(x);
      }
      return {
        id,
        kind,
        word,
        prompt: SIGHT_QUIZ_META.meaning.hint,
        options: shuffleWithSeed([word.zh, ...others.map((x) => x.zh)], `${seed}:moo:${word.w}`),
        answer: word.zh,
        speak: word.w,
        explain: `${word.w} = ${word.zh}；例：${word.sentence}（${word.sentenceZh}）`,
      };
    }

    const blank = blankOutSentence(word.sentence, word.w);
    const banned = new Set(wordsInSentence(word.sentence, SIGHT_WORDS));
    const others: SightWord[] = [];
    for (const x of shuffleWithSeed(SIGHT_WORDS.filter((y) => y.w !== word.w), `${seed}:co:${word.w}`)) {
      if (others.length >= 2) break;
      if (!banned.has(x.w)) others.push(x);
    }
    return {
      id,
      kind,
      word,
      prompt: SIGHT_QUIZ_META.cloze.hint,
      options: shuffleWithSeed([word.w, ...others.map((x) => x.w)], `${seed}:coo:${word.w}`),
      answer: word.w,
      speak: word.w,
      fill: blank?.match ?? word.w,
      sentence: { before: blank?.before ?? '', after: blank?.after ?? '', zh: word.sentenceZh },
      explain: `${word.sentence}（${word.sentenceZh}）`,
    };
  });
}
