/**
 * 自然拼读（Phonics）2.0
 * ---------------------------------------------------------------------------
 * 内容层：5 阶 / 20 课 / 每课 6 词（120 词），每课配 3–4 组最小对立对 + 2 个拼读短句。
 * 题型层：7 种题型轮换，同一课每一轮抽 6 题、题型互不重复；另支持跨课「混合闯关」。
 *
 * 兼容约定：
 *  - itemId 仍然是 `ph:${word}`（与 1.0 的掌握度数据兼容，也保证星星归到「自然拼读」子项目）
 *  - 魔法 e 的音素块写作 a_e / i_e / o_e / u_e，还原单词时去下划线再补词尾 e
 */
import { shuffleWithSeed } from '@/lib/shuffle';

export interface PhonicsWord {
  w: string;
  zh: string;
  e: string;
  /** 音素切片，例如 ['c', 'a', 't'] 或 ['c', 'a_e', 'k'] */
  chunks: string[];
  /** 高亮核心规律所在下标 */
  focusIdx: number;
}

export interface PhonicsSentence {
  /** 完整英文短句，必须原样包含 target 这个单词 */
  text: string;
  zh: string;
  target: string;
}

export interface PhonicsUnit {
  id: string;
  pattern: string;
  ruleTip: string;
  familySuffix?: string;
  familyHeads?: string[];
  /** 本课所有词是否共享同一个目标音（false 的课不出「找不同音」题） */
  oddSoundEligible?: boolean;
  /** 最小对立对：只差一个音的两个词，用来练辨音 */
  minimalPairs: [string, string][];
  /** 可解码短句，用来练「拼读 → 理解」 */
  sentences: PhonicsSentence[];
  words: PhonicsWord[];
}

export interface PhonicsStage {
  id: string;
  stageNum: string;
  title: string;
  subtitle: string;
  color: string;
  badgeBg: string;
  units: PhonicsUnit[];
}

export const PHONICS_STAGES: PhonicsStage[] = [
  {
    id: 'cvc',
    stageNum: '第 1 阶',
    title: '短元音 CVC 拼读',
    subtitle: 'a / e / i / o / u 五个短元音基础拼读',
    color: 'border-[#58CC02] bg-[#E9F9DB] text-[#3B8C00]',
    badgeBg: 'bg-[#58CC02]',
    units: [
      {
        id: 'short-a',
        pattern: '短元音 a',
        ruleTip: 'a 在中间通常张大嘴发 /æ/，像「cat · hat · bat」这样一拼就会读！',
        familySuffix: 'at',
        familyHeads: ['c', 'h', 'b', 'm'],
        minimalPairs: [['cat', 'cut'], ['hat', 'hot'], ['bat', 'bit'], ['map', 'mop'], ['bag', 'big'], ['fan', 'fun']],
        sentences: [
          { text: 'The cat sat on the mat.', zh: '猫坐在垫子上。', target: 'cat' },
          { text: 'I can see a map.', zh: '我能看到一张地图。', target: 'map' },
        ],
        words: [
          { w: 'cat', zh: '猫', e: '🐱', chunks: ['c', 'a', 't'], focusIdx: 1 },
          { w: 'hat', zh: '帽子', e: '🎩', chunks: ['h', 'a', 't'], focusIdx: 1 },
          { w: 'bat', zh: '蝙蝠', e: '🦇', chunks: ['b', 'a', 't'], focusIdx: 1 },
          { w: 'map', zh: '地图', e: '🗺️', chunks: ['m', 'a', 'p'], focusIdx: 1 },
          { w: 'bag', zh: '书包', e: '🎒', chunks: ['b', 'a', 'g'], focusIdx: 1 },
          { w: 'fan', zh: '扇子', e: '🪭', chunks: ['f', 'a', 'n'], focusIdx: 1 },
        ],
      },
      {
        id: 'short-e',
        pattern: '短元音 e',
        ruleTip: 'e 在中间发扁扁的 /e/，试试把声母和 -ed / -en 拼在一起！',
        familySuffix: 'en',
        familyHeads: ['p', 'h', 't', 'm'],
        minimalPairs: [['bed', 'bad'], ['pen', 'pan'], ['ten', 'tin'], ['net', 'nut']],
        sentences: [
          { text: 'I have a red pen.', zh: '我有一支红笔。', target: 'pen' },
          { text: 'My bed is red.', zh: '我的床是红色的。', target: 'bed' },
        ],
        words: [
          { w: 'bed', zh: '床', e: '🛏️', chunks: ['b', 'e', 'd'], focusIdx: 1 },
          { w: 'red', zh: '红色', e: '🔴', chunks: ['r', 'e', 'd'], focusIdx: 1 },
          { w: 'pen', zh: '钢笔', e: '🖊️', chunks: ['p', 'e', 'n'], focusIdx: 1 },
          { w: 'hen', zh: '母鸡', e: '🐔', chunks: ['h', 'e', 'n'], focusIdx: 1 },
          { w: 'ten', zh: '十', e: '🔟', chunks: ['t', 'e', 'n'], focusIdx: 1 },
          { w: 'net', zh: '网', e: '🕸️', chunks: ['n', 'e', 't'], focusIdx: 1 },
        ],
      },
      {
        id: 'short-i',
        pattern: '短元音 i',
        ruleTip: 'i 在中间发短促的 /ɪ/，像小猪 pig、大大的 big！',
        familySuffix: 'ig',
        familyHeads: ['p', 'b', 'd', 'w'],
        minimalPairs: [['pig', 'peg'], ['big', 'bag'], ['dig', 'dog'], ['sit', 'set'], ['lip', 'lap']],
        sentences: [
          { text: 'The pig is big.', zh: '这只猪很大。', target: 'pig' },
          { text: 'The pig can dig.', zh: '小猪会挖土。', target: 'dig' },
        ],
        words: [
          { w: 'pig', zh: '小猪', e: '🐷', chunks: ['p', 'i', 'g'], focusIdx: 1 },
          { w: 'big', zh: '大的', e: '🐘', chunks: ['b', 'i', 'g'], focusIdx: 1 },
          { w: 'dig', zh: '挖土', e: '⛏️', chunks: ['d', 'i', 'g'], focusIdx: 1 },
          { w: 'win', zh: '赢了', e: '🏆', chunks: ['w', 'i', 'n'], focusIdx: 1 },
          { w: 'sit', zh: '坐', e: '🪑', chunks: ['s', 'i', 't'], focusIdx: 1 },
          { w: 'lip', zh: '嘴唇', e: '👄', chunks: ['l', 'i', 'p'], focusIdx: 1 },
        ],
      },
      {
        id: 'short-o',
        pattern: '短元音 o',
        ruleTip: 'o 在中间发圆圆的 /ɒ/，比如小狗 dog、青蛙 frog！',
        familySuffix: 'og',
        familyHeads: ['d', 'fr', 'l', 'f'],
        minimalPairs: [['dog', 'dig'], ['hot', 'hat'], ['pot', 'pet'], ['log', 'leg']],
        sentences: [
          { text: 'The dog is hot.', zh: '小狗觉得热。', target: 'dog' },
          { text: 'A frog is in the box.', zh: '一只青蛙在盒子里。', target: 'frog' },
        ],
        words: [
          { w: 'dog', zh: '小狗', e: '🐶', chunks: ['d', 'o', 'g'], focusIdx: 1 },
          { w: 'frog', zh: '青蛙', e: '🐸', chunks: ['fr', 'o', 'g'], focusIdx: 1 },
          { w: 'hot', zh: '热的', e: '🔥', chunks: ['h', 'o', 't'], focusIdx: 1 },
          { w: 'box', zh: '盒子', e: '📦', chunks: ['b', 'o', 'x'], focusIdx: 1 },
          { w: 'log', zh: '木头', e: '🪵', chunks: ['l', 'o', 'g'], focusIdx: 1 },
          { w: 'pot', zh: '锅', e: '🍲', chunks: ['p', 'o', 't'], focusIdx: 1 },
        ],
      },
      {
        id: 'short-u',
        pattern: '短元音 u',
        ruleTip: 'u 在中间发 /ʌ/，太阳 sun、跑步 run、小虫子 bug 都用它！',
        familySuffix: 'un',
        familyHeads: ['s', 'r', 'f', 'b'],
        minimalPairs: [['sun', 'son'], ['run', 'ran'], ['nut', 'net'], ['cup', 'cap'], ['bug', 'bag']],
        sentences: [
          { text: 'I run to the bus.', zh: '我跑向公交车。', target: 'bus' },
          { text: 'The sun is up.', zh: '太阳升起来了。', target: 'sun' },
        ],
        words: [
          { w: 'sun', zh: '太阳', e: '☀️', chunks: ['s', 'u', 'n'], focusIdx: 1 },
          { w: 'run', zh: '跑步', e: '🏃', chunks: ['r', 'u', 'n'], focusIdx: 1 },
          { w: 'bug', zh: '虫子', e: '🐞', chunks: ['b', 'u', 'g'], focusIdx: 1 },
          { w: 'cup', zh: '杯子', e: '🥤', chunks: ['c', 'u', 'p'], focusIdx: 1 },
          { w: 'bus', zh: '公交车', e: '🚌', chunks: ['b', 'u', 's'], focusIdx: 1 },
          { w: 'nut', zh: '坚果', e: '🥜', chunks: ['n', 'u', 't'], focusIdx: 1 },
        ],
      },
    ],
  },
  {
    id: 'digraphs',
    stageNum: '第 2 阶',
    title: '辅音好朋友（Digraphs）',
    subtitle: 'sh / ch / th：两个字母发一个音；bl / cl / sn / st：连起来滑着读',
    color: 'border-[#1CB0F6] bg-[#DFF5FF] text-[#0B6FA4]',
    badgeBg: 'bg-[#1CB0F6]',
    units: [
      {
        id: 'sh',
        pattern: '字母组合 sh',
        ruleTip: 's 和 h 牵手发 /ʃ/，就像小声「嘘——」，在词头词尾都会出现！',
        minimalPairs: [['ship', 'sheep'], ['shop', 'chop'], ['shell', 'sell'], ['wish', 'witch']],
        sentences: [
          { text: 'I see a big ship.', zh: '我看到一艘大轮船。', target: 'ship' },
          { text: 'The fish is on the dish.', zh: '鱼在盘子里。', target: 'fish' },
        ],
        words: [
          { w: 'ship', zh: '轮船', e: '🚢', chunks: ['sh', 'i', 'p'], focusIdx: 0 },
          { w: 'shop', zh: '商店', e: '🏪', chunks: ['sh', 'o', 'p'], focusIdx: 0 },
          { w: 'fish', zh: '鱼', e: '🐟', chunks: ['f', 'i', 'sh'], focusIdx: 2 },
          { w: 'dish', zh: '盘子', e: '🍽️', chunks: ['d', 'i', 'sh'], focusIdx: 2 },
          { w: 'shell', zh: '贝壳', e: '🐚', chunks: ['sh', 'e', 'll'], focusIdx: 0 },
          { w: 'wish', zh: '愿望', e: '🌠', chunks: ['w', 'i', 'sh'], focusIdx: 2 },
        ],
      },
      {
        id: 'ch',
        pattern: '字母组合 ch',
        ruleTip: 'c 和 h 牵手发 /tʃ/，像小火车「切切切」的声音！',
        minimalPairs: [['chin', 'shin'], ['chip', 'ship'], ['chick', 'thick'], ['chat', 'cat']],
        sentences: [
          { text: 'We chat at lunch.', zh: '我们吃午饭时聊天。', target: 'chat' },
          { text: 'The chick is in the box.', zh: '小鸡在盒子里。', target: 'chick' },
        ],
        words: [
          { w: 'chin', zh: '下巴', e: '🙂', chunks: ['ch', 'i', 'n'], focusIdx: 0 },
          { w: 'chip', zh: '薯片', e: '🍟', chunks: ['ch', 'i', 'p'], focusIdx: 0 },
          { w: 'chat', zh: '聊天', e: '💬', chunks: ['ch', 'a', 't'], focusIdx: 0 },
          { w: 'lunch', zh: '午餐', e: '🍱', chunks: ['l', 'u', 'n', 'ch'], focusIdx: 3 },
          { w: 'rich', zh: '富有的', e: '💰', chunks: ['r', 'i', 'ch'], focusIdx: 2 },
          { w: 'chick', zh: '小鸡', e: '🐤', chunks: ['ch', 'i', 'ck'], focusIdx: 0 },
        ],
      },
      {
        id: 'th',
        pattern: '字母组合 th',
        ruleTip: 't 和 h 牵手时，要记得轻轻咬住一点舌尖再吹气哦！',
        minimalPairs: [['thin', 'tin'], ['that', 'bat'], ['moth', 'moss'], ['bath', 'bat']],
        sentences: [
          { text: 'This is my math book.', zh: '这是我的数学书。', target: 'math' },
          { text: 'That moth is thin.', zh: '那只飞蛾很瘦小。', target: 'moth' },
        ],
        words: [
          { w: 'this', zh: '这个', e: '👇', chunks: ['th', 'i', 's'], focusIdx: 0 },
          { w: 'that', zh: '那个', e: '👉', chunks: ['th', 'a', 't'], focusIdx: 0 },
          { w: 'bath', zh: '洗澡', e: '🛁', chunks: ['b', 'a', 'th'], focusIdx: 2 },
          { w: 'math', zh: '数学', e: '🧮', chunks: ['m', 'a', 'th'], focusIdx: 2 },
          { w: 'thin', zh: '瘦的', e: '🧍', chunks: ['th', 'i', 'n'], focusIdx: 0 },
          { w: 'moth', zh: '飞蛾', e: '🦋', chunks: ['m', 'o', 'th'], focusIdx: 2 },
        ],
      },
      {
        id: 'blends',
        pattern: '连缀辅音 bl / sn / st',
        ruleTip: '两个辅音连在一起滑过去读，不要在中间多加元音！',
        oddSoundEligible: false,
        minimalPairs: [['blue', 'glue'], ['clap', 'clip'], ['snail', 'nail'], ['star', 'scar'], ['flag', 'flat'], ['crab', 'crib']],
        sentences: [
          { text: 'The blue star is big.', zh: '那颗蓝色的星星很大。', target: 'star' },
          { text: 'I clap for the crab.', zh: '我为螃蟹鼓掌。', target: 'crab' },
        ],
        words: [
          { w: 'blue', zh: '蓝色', e: '🔵', chunks: ['bl', 'ue'], focusIdx: 0 },
          { w: 'clap', zh: '拍手', e: '👏', chunks: ['cl', 'a', 'p'], focusIdx: 0 },
          { w: 'snail', zh: '蜗牛', e: '🐌', chunks: ['sn', 'ai', 'l'], focusIdx: 0 },
          { w: 'star', zh: '星星', e: '⭐', chunks: ['st', 'ar'], focusIdx: 0 },
          { w: 'flag', zh: '旗子', e: '🚩', chunks: ['fl', 'a', 'g'], focusIdx: 0 },
          { w: 'crab', zh: '螃蟹', e: '🦀', chunks: ['cr', 'a', 'b'], focusIdx: 0 },
        ],
      },
    ],
  },
  {
    id: 'magic-e',
    stageNum: '第 3 阶',
    title: '魔法 E 长元音（Magic-E）',
    subtitle: '末尾不发音的 e 会把前面元音变成字母本音！',
    color: 'border-[#CE82FF] bg-[#F3E8FF] text-[#6B21A8]',
    badgeBg: 'bg-[#CE82FF]',
    units: [
      {
        id: 'a-e',
        pattern: '魔法组合 a_e',
        ruleTip: '末尾的 e 施魔法后自己不发音，让前面的 a 读自己的字母名 /eɪ/！',
        familySuffix: 'ake',
        familyHeads: ['c', 'm', 'l', 'b'],
        minimalPairs: [['cake', 'cape'], ['make', 'mate'], ['lake', 'late'], ['gate', 'game'], ['name', 'same'], ['plane', 'plate']],
        sentences: [
          { text: 'I make a cake.', zh: '我做了一个蛋糕。', target: 'cake' },
          { text: 'The plane is at the gate.', zh: '飞机停在大门旁。', target: 'plane' },
        ],
        words: [
          { w: 'cake', zh: '蛋糕', e: '🎂', chunks: ['c', 'a_e', 'k'], focusIdx: 1 },
          { w: 'make', zh: '制作', e: '🛠️', chunks: ['m', 'a_e', 'k'], focusIdx: 1 },
          { w: 'lake', zh: '湖泊', e: '🏞️', chunks: ['l', 'a_e', 'k'], focusIdx: 1 },
          { w: 'gate', zh: '大门', e: '🚪', chunks: ['g', 'a_e', 't'], focusIdx: 1 },
          { w: 'name', zh: '名字', e: '🏷️', chunks: ['n', 'a_e', 'm'], focusIdx: 1 },
          { w: 'plane', zh: '飞机', e: '✈️', chunks: ['pl', 'a_e', 'n'], focusIdx: 1 },
        ],
      },
      {
        id: 'i-e',
        pattern: '魔法组合 i_e',
        ruleTip: '末尾的 e 让前面的 i 读字母名 /aɪ/，像骑车 bike、放风筝 kite！',
        familySuffix: 'ike',
        familyHeads: ['b', 'l', 'h', 'p'],
        minimalPairs: [['bike', 'bite'], ['like', 'line'], ['kite', 'kit'], ['five', 'fine'], ['nine', 'nice']],
        sentences: [
          { text: 'I like my bike.', zh: '我喜欢我的自行车。', target: 'bike' },
          { text: 'The kite is in the sky.', zh: '风筝在天上。', target: 'kite' },
        ],
        words: [
          { w: 'bike', zh: '自行车', e: '🚲', chunks: ['b', 'i_e', 'k'], focusIdx: 1 },
          { w: 'like', zh: '喜欢', e: '❤️', chunks: ['l', 'i_e', 'k'], focusIdx: 1 },
          { w: 'kite', zh: '风筝', e: '🪁', chunks: ['k', 'i_e', 't'], focusIdx: 1 },
          { w: 'five', zh: '五', e: '5️⃣', chunks: ['f', 'i_e', 'v'], focusIdx: 1 },
          { w: 'nine', zh: '九', e: '9️⃣', chunks: ['n', 'i_e', 'n'], focusIdx: 1 },
          { w: 'smile', zh: '微笑', e: '😊', chunks: ['sm', 'i_e', 'l'], focusIdx: 1 },
        ],
      },
      {
        id: 'o-e',
        pattern: '魔法组合 o_e',
        ruleTip: '末尾的 e 让前面的 o 读字母名 /əʊ/，比如回家 home、鼻子 nose！',
        minimalPairs: [['home', 'hope'], ['nose', 'note'], ['bone', 'cone'], ['rose', 'rope'], ['note', 'not']],
        sentences: [
          { text: 'I am at home.', zh: '我在家。', target: 'home' },
          { text: 'The stone is hot.', zh: '这块石头很烫。', target: 'stone' },
        ],
        words: [
          { w: 'home', zh: '家', e: '🏠', chunks: ['h', 'o_e', 'm'], focusIdx: 1 },
          { w: 'nose', zh: '鼻子', e: '👃', chunks: ['n', 'o_e', 's'], focusIdx: 1 },
          { w: 'bone', zh: '骨头', e: '🦴', chunks: ['b', 'o_e', 'n'], focusIdx: 1 },
          { w: 'rose', zh: '玫瑰', e: '🌹', chunks: ['r', 'o_e', 's'], focusIdx: 1 },
          { w: 'note', zh: '便条', e: '📝', chunks: ['n', 'o_e', 't'], focusIdx: 1 },
          { w: 'stone', zh: '石头', e: '🪨', chunks: ['st', 'o_e', 'n'], focusIdx: 1 },
        ],
      },
      {
        id: 'u-e',
        pattern: '魔法组合 u_e',
        ruleTip: '末尾的 e 让 u 读 /juː/ 或 /uː/，像可爱的 cute、正方体 cube！',
        minimalPairs: [['cute', 'cut'], ['cube', 'cub'], ['tube', 'tub'], ['mule', 'rule'], ['huge', 'hug']],
        sentences: [
          { text: 'The cute mule is huge.', zh: '这头可爱的骡子真大。', target: 'huge' },
          { text: 'I play the flute.', zh: '我吹长笛。', target: 'flute' },
        ],
        words: [
          { w: 'cute', zh: '可爱的', e: '🥰', chunks: ['c', 'u_e', 't'], focusIdx: 1 },
          { w: 'cube', zh: '正方体', e: '🧊', chunks: ['c', 'u_e', 'b'], focusIdx: 1 },
          { w: 'tube', zh: '管子', e: '🧪', chunks: ['t', 'u_e', 'b'], focusIdx: 1 },
          { w: 'mule', zh: '骡子', e: '🫏', chunks: ['m', 'u_e', 'l'], focusIdx: 1 },
          { w: 'huge', zh: '巨大的', e: '🐳', chunks: ['h', 'u_e', 'g'], focusIdx: 1 },
          { w: 'flute', zh: '长笛', e: '🪈', chunks: ['fl', 'u_e', 't'], focusIdx: 1 },
        ],
      },
    ],
  },
  {
    id: 'teams',
    stageNum: '第 4 阶',
    title: '元音好朋友（Vowel Teams）',
    subtitle: '两个元音走在一起常常读第一个字母的本音（oo 是例外，要看单词）',
    color: 'border-[#FF9600] bg-[#FFF1D6] text-[#B85D00]',
    badgeBg: 'bg-[#FF9600]',
    units: [
      {
        id: 'ai-ay',
        pattern: 'ai / ay 发音 /eɪ/',
        ruleTip: 'ai 常站在词中间（rain/snail），ay 喜欢站在词尾巴（play/day），都读 /eɪ/！',
        minimalPairs: [['rain', 'ran'], ['sail', 'sell'], ['hay', 'high']],
        sentences: [
          { text: 'I play in the rain.', zh: '我在雨中玩耍。', target: 'rain' },
          { text: 'I see a sail.', zh: '我看到一面帆。', target: 'sail' },
        ],
        words: [
          { w: 'rain', zh: '下雨', e: '🌧️', chunks: ['r', 'ai', 'n'], focusIdx: 1 },
          { w: 'train', zh: '火车', e: '🚂', chunks: ['tr', 'ai', 'n'], focusIdx: 1 },
          { w: 'play', zh: '玩耍', e: '⚽', chunks: ['pl', 'ay'], focusIdx: 1 },
          { w: 'day', zh: '白天', e: '🌞', chunks: ['d', 'ay'], focusIdx: 1 },
          { w: 'sail', zh: '帆', e: '⛵', chunks: ['s', 'ai', 'l'], focusIdx: 1 },
          { w: 'hay', zh: '干草', e: '🌾', chunks: ['h', 'ay'], focusIdx: 1 },
        ],
      },
      {
        id: 'ee-ea',
        pattern: 'ee / ea 发音 /iː/',
        ruleTip: '两个好朋友 ee 和 ea 在一起，通常像微笑一样发长音 /iː/！',
        minimalPairs: [['bee', 'bay'], ['tree', 'tray'], ['leaf', 'leap'], ['read', 'red'], ['sea', 'say'], ['sleep', 'slip']],
        sentences: [
          { text: 'I see a bee in the tree.', zh: '我看到树上有只蜜蜂。', target: 'bee' },
          { text: 'I read by the sea.', zh: '我在海边读书。', target: 'sea' },
        ],
        words: [
          { w: 'bee', zh: '蜜蜂', e: '🐝', chunks: ['b', 'ee'], focusIdx: 1 },
          { w: 'tree', zh: '大树', e: '🌳', chunks: ['tr', 'ee'], focusIdx: 1 },
          { w: 'leaf', zh: '树叶', e: '🍃', chunks: ['l', 'ea', 'f'], focusIdx: 1 },
          { w: 'read', zh: '阅读', e: '📖', chunks: ['r', 'ea', 'd'], focusIdx: 1 },
          { w: 'sea', zh: '大海', e: '🌊', chunks: ['s', 'ea'], focusIdx: 1 },
          { w: 'sleep', zh: '睡觉', e: '😴', chunks: ['sl', 'ee', 'p'], focusIdx: 1 },
        ],
      },
      {
        id: 'oa-ow',
        pattern: 'oa / ow 发音 /əʊ/',
        ruleTip: 'oa 常在中间（boat/coat），ow 常在结尾（snow），读起来像字母 O！',
        minimalPairs: [['coat', 'cot'], ['goat', 'got'], ['road', 'rod'], ['bowl', 'bull']],
        sentences: [
          { text: 'The goat is on the road.', zh: '山羊在马路上。', target: 'road' },
          { text: 'The snow is in the bowl.', zh: '雪在碗里。', target: 'bowl' },
        ],
        words: [
          { w: 'boat', zh: '小船', e: '⛵', chunks: ['b', 'oa', 't'], focusIdx: 1 },
          { w: 'coat', zh: '外套', e: '🧥', chunks: ['c', 'oa', 't'], focusIdx: 1 },
          { w: 'goat', zh: '山羊', e: '🐐', chunks: ['g', 'oa', 't'], focusIdx: 1 },
          { w: 'snow', zh: '雪', e: '❄️', chunks: ['sn', 'ow'], focusIdx: 1 },
          { w: 'road', zh: '马路', e: '🛣️', chunks: ['r', 'oa', 'd'], focusIdx: 1 },
          { w: 'bowl', zh: '碗', e: '🥣', chunks: ['b', 'ow', 'l'], focusIdx: 1 },
        ],
      },
      {
        id: 'oo',
        pattern: '双 o 组合 oo',
        ruleTip: 'oo 有时候发长音（moon 月亮），有时候发短音（book 书本），多读几遍记住它！',
        oddSoundEligible: false,
        minimalPairs: [['moon', 'moan'], ['spoon', 'spool'], ['book', 'back'], ['foot', 'fit']],
        sentences: [
          { text: 'I see the moon at the zoo.', zh: '我在动物园看到月亮。', target: 'moon' },
          { text: 'The cook has a book.', zh: '厨师有一本书。', target: 'cook' },
        ],
        words: [
          { w: 'moon', zh: '月亮', e: '🌙', chunks: ['m', 'oo', 'n'], focusIdx: 1 },
          { w: 'spoon', zh: '勺子', e: '🥄', chunks: ['sp', 'oo', 'n'], focusIdx: 1 },
          { w: 'book', zh: '书本', e: '📚', chunks: ['b', 'oo', 'k'], focusIdx: 1 },
          { w: 'foot', zh: '脚', e: '🦶', chunks: ['f', 'oo', 't'], focusIdx: 1 },
          { w: 'zoo', zh: '动物园', e: '🦒', chunks: ['z', 'oo'], focusIdx: 1 },
          { w: 'cook', zh: '厨师', e: '👨‍🍳', chunks: ['c', 'oo', 'k'], focusIdx: 1 },
        ],
      },
    ],
  },
  {
    id: 'r-dip',
    stageNum: '第 5 阶',
    title: 'R 控制元音与双元音',
    subtitle: 'ar / or / ir / ou / oi 进阶拼读，阅读科学词必备',
    color: 'border-[#FF4B4B] bg-[#FFE5E5] text-[#B91C1C]',
    badgeBg: 'bg-[#FF4B4B]',
    units: [
      {
        id: 'ar-or',
        pattern: 'Bossy R：ar / or',
        ruleTip: '调皮的 r 站在元音后面时，会把元音拉成卷舌音：ar（car）、or（fork）！',
        oddSoundEligible: false,
        minimalPairs: [['car', 'core'], ['park', 'pork'], ['fork', 'folk'], ['corn', 'cone'], ['shark', 'shock'], ['horse', 'house']],
        sentences: [
          { text: 'The car is by the park.', zh: '汽车停在公园旁边。', target: 'car' },
          { text: 'The horse has corn.', zh: '马有玉米。', target: 'horse' },
        ],
        words: [
          { w: 'car', zh: '汽车', e: '🚗', chunks: ['c', 'ar'], focusIdx: 1 },
          { w: 'park', zh: '公园', e: '🏞️', chunks: ['p', 'ar', 'k'], focusIdx: 1 },
          { w: 'fork', zh: '叉子', e: '🍴', chunks: ['f', 'or', 'k'], focusIdx: 1 },
          { w: 'corn', zh: '玉米', e: '🌽', chunks: ['c', 'or', 'n'], focusIdx: 1 },
          { w: 'shark', zh: '鲨鱼', e: '🦈', chunks: ['sh', 'ar', 'k'], focusIdx: 1 },
          { w: 'horse', zh: '马', e: '🐴', chunks: ['h', 'or', 'se'], focusIdx: 1 },
        ],
      },
      {
        id: 'ir-ur',
        pattern: 'ir / ur 发音 /ɜː/',
        ruleTip: 'ir 和 ur 常常发同一个卷舌长音，比如小鸟 bird、乌龟 turtle！',
        minimalPairs: [['bird', 'bed'], ['girl', 'gull'], ['burn', 'bun'], ['shirt', 'shut']],
        sentences: [
          { text: 'The girl has a shirt.', zh: '女孩有一件衬衫。', target: 'shirt' },
          { text: 'The nurse has a bird.', zh: '护士有一只小鸟。', target: 'nurse' },
        ],
        words: [
          { w: 'bird', zh: '小鸟', e: '🐦', chunks: ['b', 'ir', 'd'], focusIdx: 1 },
          { w: 'girl', zh: '女孩', e: '👧', chunks: ['g', 'ir', 'l'], focusIdx: 1 },
          { w: 'burn', zh: '燃烧', e: '🔥', chunks: ['b', 'ur', 'n'], focusIdx: 1 },
          { w: 'surf', zh: '冲浪', e: '🏄', chunks: ['s', 'ur', 'f'], focusIdx: 1 },
          { w: 'shirt', zh: '衬衫', e: '👕', chunks: ['sh', 'ir', 't'], focusIdx: 1 },
          { w: 'nurse', zh: '护士', e: '👩‍⚕️', chunks: ['n', 'ur', 'se'], focusIdx: 1 },
        ],
      },
      {
        id: 'ou-oi',
        pattern: '双元音 ou / oi',
        ruleTip: 'ou 常发「嗷」的音（cloud 云），oi 常发「奥伊」（coin 硬币、soil 土壤）！',
        oddSoundEligible: false,
        minimalPairs: [['cloud', 'clown'], ['house', 'horse'], ['coin', 'cone'], ['soil', 'sail'], ['mouse', 'mouth'], ['point', 'paint']],
        sentences: [
          { text: 'The mouse is in the house.', zh: '老鼠在房子里。', target: 'mouse' },
          { text: 'I point to the coin.', zh: '我指着那枚硬币。', target: 'point' },
        ],
        words: [
          { w: 'cloud', zh: '云朵', e: '☁️', chunks: ['cl', 'ou', 'd'], focusIdx: 1 },
          { w: 'house', zh: '房子', e: '🏡', chunks: ['h', 'ou', 'se'], focusIdx: 1 },
          { w: 'coin', zh: '硬币', e: '🪙', chunks: ['c', 'oi', 'n'], focusIdx: 1 },
          { w: 'soil', zh: '土壤', e: '🪴', chunks: ['s', 'oi', 'l'], focusIdx: 1 },
          { w: 'mouse', zh: '老鼠', e: '🐭', chunks: ['m', 'ou', 'se'], focusIdx: 1 },
          { w: 'point', zh: '指向', e: '👉', chunks: ['p', 'oi', 'nt'], focusIdx: 1 },
        ],
      },
    ],
  },
];

/* ========================================================================== */
/* 纯函数：音素块还原 / 题型定义 / 题目生成                                      */
/* ========================================================================== */

/** 把音素块拼回单词（魔法 e 的 a_e 这类块还原时去掉下划线并补词尾 e） */
export function joinChunks(chunks: string[]): string {
  const magicE = chunks.some((c) => /_e$/.test(c));
  return chunks.map((c) => c.replace(/_e$/, '')).join('') + (magicE ? 'e' : '');
}

export function focusChunkOf(word: PhonicsWord): string {
  return word.chunks[word.focusIdx];
}

export function allPhonicsUnits(stages: PhonicsStage[] = PHONICS_STAGES): PhonicsUnit[] {
  return stages.flatMap((s) => s.units);
}

export function allPhonicsWords(stages: PhonicsStage[] = PHONICS_STAGES): PhonicsWord[] {
  return allPhonicsUnits(stages).flatMap((u) => u.words);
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
  const pool = focusPoolOfStage(stages, unitIdOfWord(word, stages)).filter(
    (c) => c !== focusChunkOf(word),
  );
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
      const pool = focusPoolOfStage(stages, unit.id).filter((c) => c !== focus);
      const distractors = shuffleWithSeed(pool, `${seed}:fg:${word.w}`).slice(0, 3);
      const options = shuffleWithSeed(
        [focus, ...distractors],
        `${seed}:fgo:${word.w}`,
      );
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
      const otherUnits = allPhonicsUnits(stages).filter((u) => u.id !== unit.id);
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

/** 给一组单词分配互不重复的题型（DFS 二分匹配，最多 8 个词，开销可忽略） */
function assignDistinctKinds(
  words: PhonicsWord[],
  kinds: PhonicsQuizKind[],
  unit: PhonicsUnit,
): PhonicsQuizKind[] {
  const used = new Set<number>();
  const result: PhonicsQuizKind[] = [];
  const dfs = (i: number): boolean => {
    if (i === words.length) return true;
    for (let k = 0; k < kinds.length; k += 1) {
      if (used.has(k)) continue;
      if (!canBuildQuestion(kinds[k], unit, words[i])) continue;
      used.add(k);
      result[i] = kinds[k];
      if (dfs(i + 1)) return true;
      used.delete(k);
    }
    return false;
  };
  if (dfs(0)) return result;
  // 理论上不会走到这里：退回听力题兜底
  return words.map(() => 'listen_pick' as PhonicsQuizKind);
}

/** 一课的闯关题：6 个词各 1 题，6 种不同题型；换 seed 就换一套题型搭配 */
export function buildUnitRound(
  unit: PhonicsUnit,
  stages: PhonicsStage[],
  seed: string,
  count = unit.words.length,
): PhonicsQuestion[] {
  const words = shuffleWithSeed(unit.words, `${seed}:words`).slice(0, count);
  const kinds = shuffleWithSeed(PHONICS_QUIZ_KINDS, `${seed}:kinds`);
  const assigned = assignDistinctKinds(words, kinds, unit);
  return words.map((w, i) => buildQuestion(assigned[i], unit, w, stages, `${seed}:q${i}`));
}

/** 跨课混合闯关：从学过的课里抽词，题型轮换、尽量不连着重复 */
export function buildMixedQuiz(
  units: PhonicsUnit[],
  stages: PhonicsStage[],
  seed: string,
  count = 8,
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
