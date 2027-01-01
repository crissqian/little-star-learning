/**
 * 自然拼读内容校验：防止「词条写错、音素切错、同一课重复、重点标错」。
 * 跑法：npx tsx --tsconfig tsconfig.app.json scripts/test-phonics.ts
 */
import { PHONICS_STAGES, joinChunks } from '../src/lib/phonics';

let pass = 0;
let fail = 0;
const check = (name: string, ok: boolean, extra = '') => {
  console.log(`${ok ? '✅' : '❌'} ${name}${extra ? `  ${extra}` : ''}`);
  if (ok) pass += 1; else fail += 1;
};

const all = PHONICS_STAGES.flatMap((s) => s.units.flatMap((u) => u.words));
const units = PHONICS_STAGES.flatMap((s) => s.units.map((u) => ({ stage: s.stageNum, unit: u })));

check('5 个阶段', PHONICS_STAGES.length === 5, `得到 ${PHONICS_STAGES.length}`);
check('20 个单元', units.length === 20, `得到 ${units.length}`);
check('120 个词', all.length === 120, `得到 ${all.length}`);
check('每单元 6 个词', units.every(({ unit }) => unit.words.length === 6));

// focusIdx 必须在音素数组范围内
const badFocus = units.flatMap(({ unit }) =>
  unit.words.filter((w) => w.focusIdx < 0 || w.focusIdx >= w.chunks.length).map((w) => w.w),
);
check('所有重点下标都在音素范围内', badFocus.length === 0, badFocus.join(','));
check('没有空音素块', all.every((w) => w.chunks.every((c) => c.trim().length > 0)));

// 同一个词不能出现在两课里（否则她会在两处各领一次星）
const dup = all.map((w) => w.w).filter((w, i, arr) => arr.indexOf(w) !== i);
check('全库没有重复词条', dup.length === 0, [...new Set(dup)].join(','));

// 音素拼起来必须还原成这个单词
const mismatch = all.filter((w) => joinChunks(w.chunks) !== w.w);
check('音素拼装能还原单词', mismatch.length === 0, mismatch.map((w) => `${w.w}!=${w.chunks.join('+')}`).join(' '));

// 单词必须只用小写字母（TTS 和拼读展示都靠它）
check('词条全为小写字母', all.every((w) => /^[a-z]+$/.test(w.w)));
check('每个词都有中文释义', all.every((w) => w.zh.length > 0));

// 词族：首字母 + 后缀不能拼出带空格的怪词
const badFamily = units
  .filter(({ unit }) => unit.familySuffix && unit.familyHeads)
  .flatMap(({ unit }) => (unit.familyHeads ?? [])
    .map((h) => `${h}${unit.familySuffix}`)
    .filter((w) => !/^[a-z]+$/.test(w)));
check('词族拼出的都是合法字母串', badFamily.length === 0, badFamily.join(','));

check('第 1 阶 5 个短元音单元', PHONICS_STAGES[0].units.length === 5);

// 新增内容：辨音对 & 拼读短句
const badPairs = units.flatMap(({ unit }) => {
  const set = new Set(unit.words.map((w) => w.w));
  return unit.minimalPairs
    .filter(([a, b]) => a === b || !set.has(a) || !/^[a-z]+$/.test(a) || !/^[a-z]+$/.test(b))
    .map(([a, b]) => `${unit.id}:${a}/${b}`);
});
check('每课 ≥3 组辨音对且锚定本课词', units.every(({ unit }) => unit.minimalPairs.length >= 3) && badPairs.length === 0, badPairs.join(','));

const badSentences = units.flatMap(({ unit }) => {
  const set = new Set(unit.words.map((w) => w.w));
  return unit.sentences
    .filter((s) => !set.has(s.target) || !new RegExp(`\\b${s.target}\\b`).test(s.text))
    .map((s) => `${unit.id}:${s.text}`);
});
check('每课 ≥2 个短句且原样包含目标词', units.every(({ unit }) => unit.sentences.length >= 2) && badSentences.length === 0, badSentences.join(','));

console.log(`\n通过 ${pass} 项，失败 ${fail} 项`);
if (fail > 0) process.exit(1);
