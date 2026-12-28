export interface StarterChar {
  id: string;
  z: string;
  p: string;
  en: string;
  emoji: string;
  cue: string;
  word: string;
  wordPinyin: string;
  wordEn: string;
  topic: StarterTopicId;
}

export type StarterTopicId = 'numbers' | 'family' | 'nature' | 'body' | 'animals' | 'daily';

export interface StarterTopic {
  id: StarterTopicId;
  emoji: string;
  titleEn: string;
  titleZh: string;
}

export const STARTER_TOPICS: StarterTopic[] = [
  { id: 'numbers', emoji: '🔢', titleEn: 'Numbers 1–10', titleZh: '数字 1–10' },
  { id: 'family', emoji: '👨‍👩‍👧', titleEn: 'Family & Me', titleZh: '家人与我' },
  { id: 'nature', emoji: '🌞', titleEn: 'Nature', titleZh: '大自然' },
  { id: 'body', emoji: '🖐️', titleEn: 'Body & Size', titleZh: '身体与大小' },
  { id: 'animals', emoji: '🐱', titleEn: 'Animals & Food', titleZh: '动物与食物' },
  { id: 'daily', emoji: '💬', titleEn: 'Everyday Words', titleZh: '日常常用词' },
];

export const STARTER_CHARS: StarterChar[] = [
  // 1. Numbers 1–10
  { id: 'st-yi', z: '一', p: 'yī', en: 'one', emoji: '1️⃣', cue: 'One single straight line.', word: '一个', wordPinyin: 'yī gè', wordEn: 'one (thing)', topic: 'numbers' },
  { id: 'st-er', z: '二', p: 'èr', en: 'two', emoji: '2️⃣', cue: 'Two flat lines stacked up.', word: '二月', wordPinyin: 'èr yuè', wordEn: 'February', topic: 'numbers' },
  { id: 'st-san', z: '三', p: 'sān', en: 'three', emoji: '3️⃣', cue: 'Three flat lines stacked up.', word: '三个', wordPinyin: 'sān gè', wordEn: 'three (things)', topic: 'numbers' },
  { id: 'st-si', z: '四', p: 'sì', en: 'four', emoji: '4️⃣', cue: 'A little box with two curtains inside.', word: '四岁', wordPinyin: 'sì suì', wordEn: 'four years old', topic: 'numbers' },
  { id: 'st-wu', z: '五', p: 'wǔ', en: 'five', emoji: '5️⃣', cue: 'Looks like a little chair with 5 corners.', word: '五个', wordPinyin: 'wǔ gè', wordEn: 'five (things)', topic: 'numbers' },
  { id: 'st-liu', z: '六', p: 'liù', en: 'six', emoji: '6️⃣', cue: 'A little roof with two legs standing under it.', word: '六点', wordPinyin: 'liù diǎn', wordEn: 'six o’clock', topic: 'numbers' },
  { id: 'st-qi', z: '七', p: 'qī', en: 'seven', emoji: '7️⃣', cue: 'Looks like an upside-down number 7!', word: '七天', wordPinyin: 'qī tiān', wordEn: 'seven days', topic: 'numbers' },
  { id: 'st-ba', z: '八', p: 'bā', en: 'eight', emoji: '8️⃣', cue: 'Two strokes opening wide like a slide.', word: '八岁', wordPinyin: 'bā suì', wordEn: 'eight years old', topic: 'numbers' },
  { id: 'st-jiu', z: '九', p: 'jiǔ', en: 'nine', emoji: '9️⃣', cue: 'A bent arm hooking up to the right.', word: '九点', wordPinyin: 'jiǔ diǎn', wordEn: 'nine o’clock', topic: 'numbers' },
  { id: 'st-shi', z: '十', p: 'shí', en: 'ten', emoji: '🔟', cue: 'A neat plus sign (+) for ten.', word: '十个', wordPinyin: 'shí gè', wordEn: 'ten (things)', topic: 'numbers' },

  // 2. Family & Me
  { id: 'st-wo', z: '我', p: 'wǒ', en: 'I / me', emoji: '🙋', cue: 'Point to yourself and say “wǒ”!', word: '我们', wordPinyin: 'wǒ men', wordEn: 'we / us', topic: 'family' },
  { id: 'st-ni', z: '你', p: 'nǐ', en: 'you', emoji: '👉', cue: 'Has the “person” stroke on the left.', word: '你好', wordPinyin: 'nǐ hǎo', wordEn: 'hello', topic: 'family' },
  { id: 'st-ta', z: '他', p: 'tā', en: 'he / him', emoji: '👦', cue: 'Person on the left — a boy or man.', word: '他们', wordPinyin: 'tā men', wordEn: 'they / them', topic: 'family' },
  { id: 'st-ba2', z: '爸', p: 'bà', en: 'dad', emoji: '👨', cue: 'Top says “father”, bottom sounds like “ba”.', word: '爸爸', wordPinyin: 'bà ba', wordEn: 'Dad', topic: 'family' },
  { id: 'st-ma', z: '妈', p: 'mā', en: 'mum', emoji: '👩', cue: 'Left side is “woman” 女, right sounds like “ma”.', word: '妈妈', wordPinyin: 'mā ma', wordEn: 'Mum', topic: 'family' },
  { id: 'st-jia', z: '家', p: 'jiā', en: 'home / family', emoji: '🏠', cue: 'A roof on top with a cosy pig underneath!', word: '回家', wordPinyin: 'huí jiā', wordEn: 'go home', topic: 'family' },
  { id: 'st-ye', z: '爷', p: 'yé', en: 'grandpa', emoji: '👴', cue: 'Same “father” top as Dad (爸).', word: '爷爷', wordPinyin: 'yé ye', wordEn: 'Grandpa', topic: 'family' },
  { id: 'st-nai', z: '奶', p: 'nǎi', en: 'grandma / milk', emoji: '👵', cue: 'Starts with “woman” 女 on the left.', word: '奶奶', wordPinyin: 'nǎi nai', wordEn: 'Grandma', topic: 'family' },
  { id: 'st-ge', z: '哥', p: 'gē', en: 'older brother', emoji: '🧑', cue: 'Two “可” stacked up — big brother is tall!', word: '哥哥', wordPinyin: 'gē ge', wordEn: 'older brother', topic: 'family' },
  { id: 'st-jie', z: '姐', p: 'jiě', en: 'older sister', emoji: '👧', cue: '“Woman” 女 on the left — older sister.', word: '姐姐', wordPinyin: 'jiě jie', wordEn: 'older sister', topic: 'family' },

  // 3. Nature
  { id: 'st-ri', z: '日', p: 'rì', en: 'sun / day', emoji: '☀️', cue: 'A window looking right at the bright sun.', word: '生日', wordPinyin: 'shēng rì', wordEn: 'birthday', topic: 'nature' },
  { id: 'st-yue', z: '月', p: 'yuè', en: 'moon / month', emoji: '🌙', cue: 'Curved like a crescent moon in the night sky.', word: '月亮', wordPinyin: 'yuè liang', wordEn: 'moon', topic: 'nature' },
  { id: 'st-shui', z: '水', p: 'shuǐ', en: 'water', emoji: '💧', cue: 'Looks like a flowing river with splashes.', word: '喝水', wordPinyin: 'hē shuǐ', wordEn: 'drink water', topic: 'nature' },
  { id: 'st-huo', z: '火', p: 'huǒ', en: 'fire', emoji: '🔥', cue: 'Looks like bright flames leaping upwards!', word: '大火', wordPinyin: 'dà huǒ', wordEn: 'big fire', topic: 'nature' },
  { id: 'st-shan', z: '山', p: 'shān', en: 'mountain', emoji: '⛰️', cue: 'Three tall mountain peaks standing side by side.', word: '大山', wordPinyin: 'dà shān', wordEn: 'big mountain', topic: 'nature' },
  { id: 'st-mu', z: '木', p: 'mù', en: 'tree / wood', emoji: '🌳', cue: 'A tree trunk with branches and roots.', word: '木头', wordPinyin: 'mù tou', wordEn: 'wood', topic: 'nature' },
  { id: 'st-tian', z: '天', p: 'tiān', en: 'sky / day', emoji: '🌤️', cue: 'A big person (大) with the sky right above their head.', word: '今天', wordPinyin: 'jīn tiān', wordEn: 'today', topic: 'nature' },
  { id: 'st-yun', z: '云', p: 'yún', en: 'cloud', emoji: '☁️', cue: 'Fluffy cloud curling gently in the sky.', word: '白云', wordPinyin: 'bái yún', wordEn: 'white cloud', topic: 'nature' },
  { id: 'st-yu', z: '雨', p: 'yǔ', en: 'rain', emoji: '🌧️', cue: 'Four little raindrops falling inside a window!', word: '下雨', wordPinyin: 'xià yǔ', wordEn: 'raining', topic: 'nature' },
  { id: 'st-hua', z: '花', p: 'huā', en: 'flower', emoji: '🌸', cue: 'Grass crown (艹) on top — flowers grow on plants.', word: '小花', wordPinyin: 'xiǎo huā', wordEn: 'little flower', topic: 'nature' },

  // 4. Body & Size
  { id: 'st-ren', z: '人', p: 'rén', en: 'person', emoji: '🚶', cue: 'Two legs walking forward!', word: '大人', wordPinyin: 'dà rén', wordEn: 'grown-up', topic: 'body' },
  { id: 'st-kou', z: '口', p: 'kǒu', en: 'mouth', emoji: '👄', cue: 'A square open mouth saying “ahhh”!', word: '一口', wordPinyin: 'yī kǒu', wordEn: 'one bite', topic: 'body' },
  { id: 'st-shou', z: '手', p: 'shǒu', en: 'hand', emoji: '✋', cue: 'Fingers spread out on a waving hand.', word: '小手', wordPinyin: 'xiǎo shǒu', wordEn: 'little hand', topic: 'body' },
  { id: 'st-zu', z: '足', p: 'zú', en: 'foot', emoji: '🦶', cue: 'A foot kicking a soccer ball!', word: '足球', wordPinyin: 'zú qiú', wordEn: 'soccer / football', topic: 'body' },
  { id: 'st-mu2', z: '目', p: 'mù', en: 'eye', emoji: '👀', cue: 'An eye standing up with two lines inside.', word: '目光', wordPinyin: 'mù guāng', wordEn: 'gaze / look', topic: 'body' },
  { id: 'st-er2', z: '耳', p: 'ěr', en: 'ear', emoji: '👂', cue: 'Shaped like an ear listening closely.', word: '耳朵', wordPinyin: 'ěr duo', wordEn: 'ear', topic: 'body' },
  { id: 'st-tou', z: '头', p: 'tóu', en: 'head', emoji: '🙂', cue: 'Two dots on top like hair on a head.', word: '头发', wordPinyin: 'tóu fa', wordEn: 'hair', topic: 'body' },
  { id: 'st-xin', z: '心', p: 'xīn', en: 'heart', emoji: '❤️', cue: 'A curved bowl with three heartbeats.', word: '开心', wordPinyin: 'kāi xīn', wordEn: 'happy', topic: 'body' },
  { id: 'st-da', z: '大', p: 'dà', en: 'big', emoji: '🐘', cue: 'A person stretching both arms wide: “SO BIG!”', word: '大象', wordPinyin: 'dà xiàng', wordEn: 'elephant', topic: 'body' },
  { id: 'st-xiao', z: '小', p: 'xiǎo', en: 'small', emoji: '🐣', cue: 'Tucking arms in close to look tiny.', word: '小孩', wordPinyin: 'xiǎo hái', wordEn: 'kid / child', topic: 'body' },

  // 5. Animals & Food
  { id: 'st-mao', z: '猫', p: 'māo', en: 'cat', emoji: '🐱', cue: 'Animal side (犭) + “miao” sound like meow!', word: '小猫', wordPinyin: 'xiǎo māo', wordEn: 'kitten', topic: 'animals' },
  { id: 'st-gou', z: '狗', p: 'gǒu', en: 'dog', emoji: '🐶', cue: 'Animal side (犭) on the left — a friendly puppy.', word: '小狗', wordPinyin: 'xiǎo gǒu', wordEn: 'puppy', topic: 'animals' },
  { id: 'st-niao', z: '鸟', p: 'niǎo', en: 'bird', emoji: '🐦', cue: 'Has a little dot for the bird’s eye!', word: '小鸟', wordPinyin: 'xiǎo niǎo', wordEn: 'little bird', topic: 'animals' },
  { id: 'st-yu2', z: '鱼', p: 'yú', en: 'fish', emoji: '🐟', cue: 'Fish head on top, scales in the middle, tail at bottom.', word: '小鱼', wordPinyin: 'xiǎo yú', wordEn: 'little fish', topic: 'animals' },
  { id: 'st-niu', z: '牛', p: 'niú', en: 'cow', emoji: '🐄', cue: 'Looks like a cow’s head with horns on top!', word: '牛奶', wordPinyin: 'niú nǎi', wordEn: 'milk', topic: 'animals' },
  { id: 'st-yang', z: '羊', p: 'yáng', en: 'sheep', emoji: '🐑', cue: 'Two little horns at the top of a sheep’s face.', word: '小羊', wordPinyin: 'xiǎo yáng', wordEn: 'little sheep', topic: 'animals' },
  { id: 'st-ma2', z: '马', p: 'mǎ', en: 'horse', emoji: '🐴', cue: 'Looks like a horse galloping with a flowing tail.', word: '小马', wordPinyin: 'xiǎo mǎ', wordEn: 'pony', topic: 'animals' },
  { id: 'st-mi', z: '米', p: 'mǐ', en: 'rice', emoji: '🍚', cue: 'Grains of rice scattered around a cross.', word: '米饭', wordPinyin: 'mǐ fàn', wordEn: 'cooked rice', topic: 'animals' },
  { id: 'st-guo', z: '果', p: 'guǒ', en: 'fruit', emoji: '🍎', cue: 'A round fruit sitting on top of a tree (木)!', word: '水果', wordPinyin: 'shuǐ guǒ', wordEn: 'fruit', topic: 'animals' },
  { id: 'st-dan', z: '蛋', p: 'dàn', en: 'egg', emoji: '🥚', cue: 'Yummy breakfast egg.', word: '鸡蛋', wordPinyin: 'jī dàn', wordEn: 'chicken egg', topic: 'animals' },

  // 6. Everyday Words
  { id: 'st-kan', z: '看', p: 'kàn', en: 'look / watch', emoji: '👁️', cue: 'A hand (手) shading your eye (目) to look far away!', word: '看书', wordPinyin: 'kàn shū', wordEn: 'read a book', topic: 'daily' },
  { id: 'st-ting', z: '听', p: 'tīng', en: 'listen', emoji: '🎧', cue: 'Starts with a mouth (口) — listen to someone talk.', word: '听歌', wordPinyin: 'tīng gē', wordEn: 'listen to music', topic: 'daily' },
  { id: 'st-shuo', z: '说', p: 'shuō', en: 'speak / say', emoji: '🗣️', cue: 'Speech radical (讠) on the left means talking.', word: '说话', wordPinyin: 'shuō huà', wordEn: 'talk / speak', topic: 'daily' },
  { id: 'st-chi', z: '吃', p: 'chī', en: 'eat', emoji: '🍽️', cue: 'Mouth (口) on the left — open wide to eat!', word: '吃饭', wordPinyin: 'chī fàn', wordEn: 'eat a meal', topic: 'daily' },
  { id: 'st-he', z: '喝', p: 'hē', en: 'drink', emoji: '🥤', cue: 'Mouth (口) on the left — sip a cool drink!', word: '喝水', wordPinyin: 'hē shuǐ', wordEn: 'drink water', topic: 'daily' },
  { id: 'st-lai', z: '来', p: 'lái', en: 'come', emoji: '🏃', cue: '“Come here!” — sounds like “lie”.', word: '过来', wordPinyin: 'guò lái', wordEn: 'come over', topic: 'daily' },
  { id: 'st-qu', z: '去', p: 'qù', en: 'go', emoji: '🚶‍♀️', cue: 'Time to go out and play!', word: '出去', wordPinyin: 'chū qù', wordEn: 'go out', topic: 'daily' },
  { id: 'st-hao', z: '好', p: 'hǎo', en: 'good', emoji: '👍', cue: 'Woman (女) + child (子) together = GOOD!', word: '很好', wordPinyin: 'hěn hǎo', wordEn: 'very good', topic: 'daily' },
  { id: 'st-ai', z: '爱', p: 'ài', en: 'love', emoji: '💖', cue: 'A warm hand holding a friend with love.', word: '爱你', wordPinyin: 'ài nǐ', wordEn: 'love you', topic: 'daily' },
  { id: 'st-bu', z: '不', p: 'bù', en: 'no / not', emoji: '🙅', cue: 'Shake your head and say “bù”!', word: '不要', wordPinyin: 'bù yào', wordEn: 'don’t want', topic: 'daily' },
];
