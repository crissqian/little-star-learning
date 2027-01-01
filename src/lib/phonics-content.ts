/**
 * 自然拼读内容层（Phonics 3.0）
 * ---------------------------------------------------------------------------
 * 6 阶 / 25 课 / 每课 8–12 词 / 共 280 词，另配 32 个高频词（Sight Words）与 6 篇可解码小故事。
 * 内容只放数据，出题与判分逻辑全部在 phonics.ts，避免内容与规则互相牵动。
 *
 * 兼容约定：
 *  - itemId 仍是 `ph:${word}`；高频词用 `sw:${word}`；故事用 `ph:story:${stageId}:${题号}`
 *  - 魔法 e 的音素块写作 a_e / i_e / o_e / u_e，还原单词时去下划线再补词尾 e
 */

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

export interface PhonicsStoryQuestion {
  q: string;
  options: string[];
  answer: string;
  explain?: string;
}

/** 一阶一篇的可解码小故事（只考理解，不考拼写） */
export interface PhonicsStory {
  title: string;
  titleZh: string;
  text: string;
  zh: string;
  questions: PhonicsStoryQuestion[];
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
  /** 本阶读完的小故事 */
  story?: PhonicsStory;
  units: PhonicsUnit[];
}

/** 高频词：不能靠拼读规则解码，只能整体认读 */
export interface SightWord {
  w: string;
  zh: string;
  /** 含这个词的例词句，题里会把词挖空 */
  sentence: string;
  sentenceZh: string;
}

export const PHONICS_STAGES: PhonicsStage[] = [
  {
    id: 'cvc',
    stageNum: '第 1 阶',
    title: '短元音 CVC 拼读',
    subtitle: 'a / e / i / o / u 五个短元音基础拼读，每课 12 词',
    color: 'border-[#58CC02] bg-[#E9F9DB] text-[#3B8C00]',
    badgeBg: 'bg-[#58CC02]',
    story: {
      title: 'The Fat Cat',
      titleZh: '胖胖的猫',
      text: 'The cat is fat. The cat sits on a mat. A bug is in the bag. The cat can see the bug. The cat runs to the bag. The bug is not in the bag!',
      zh: '这只猫很胖。它坐在垫子上。书包里有一只小虫。猫看见了小虫，就跑到书包那儿。可小虫已经不在书包里了！',
      questions: [
        { q: '猫坐在哪里？', options: ['垫子上', '书包里', '公交车里'], answer: '垫子上' },
        { q: '书包里有什么？', options: ['一只小虫', '一个杯子', '一顶帽子'], answer: '一只小虫' },
        { q: '最后猫抓到小虫了吗？', options: ['抓到了', '没有', '不知道'], answer: '没有' },
      ],
    },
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
          { text: 'The rat is in the van.', zh: '老鼠在货车里。', target: 'rat' },
        ],
        words: [
          { w: 'cat', zh: '猫', e: '🐱', chunks: ['c', 'a', 't'], focusIdx: 1 },
          { w: 'hat', zh: '帽子', e: '🎩', chunks: ['h', 'a', 't'], focusIdx: 1 },
          { w: 'bat', zh: '蝙蝠', e: '🦇', chunks: ['b', 'a', 't'], focusIdx: 1 },
          { w: 'map', zh: '地图', e: '🗺️', chunks: ['m', 'a', 'p'], focusIdx: 1 },
          { w: 'bag', zh: '书包', e: '🎒', chunks: ['b', 'a', 'g'], focusIdx: 1 },
          { w: 'fan', zh: '扇子', e: '🪭', chunks: ['f', 'a', 'n'], focusIdx: 1 },
          { w: 'tap', zh: '水龙头', e: '🚰', chunks: ['t', 'a', 'p'], focusIdx: 1 },
          { w: 'sad', zh: '难过的', e: '😢', chunks: ['s', 'a', 'd'], focusIdx: 1 },
          { w: 'jam', zh: '果酱', e: '🍯', chunks: ['j', 'a', 'm'], focusIdx: 1 },
          { w: 'van', zh: '货车', e: '🚐', chunks: ['v', 'a', 'n'], focusIdx: 1 },
          { w: 'nap', zh: '小睡', e: '😴', chunks: ['n', 'a', 'p'], focusIdx: 1 },
          { w: 'rat', zh: '老鼠', e: '🐀', chunks: ['r', 'a', 't'], focusIdx: 1 },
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
          { text: 'My leg is wet.', zh: '我的腿湿了。', target: 'wet' },
        ],
        words: [
          { w: 'bed', zh: '床', e: '🛏️', chunks: ['b', 'e', 'd'], focusIdx: 1 },
          { w: 'red', zh: '红色', e: '🔴', chunks: ['r', 'e', 'd'], focusIdx: 1 },
          { w: 'pen', zh: '钢笔', e: '🖊️', chunks: ['p', 'e', 'n'], focusIdx: 1 },
          { w: 'hen', zh: '母鸡', e: '🐔', chunks: ['h', 'e', 'n'], focusIdx: 1 },
          { w: 'ten', zh: '十', e: '🔟', chunks: ['t', 'e', 'n'], focusIdx: 1 },
          { w: 'net', zh: '网', e: '🕸️', chunks: ['n', 'e', 't'], focusIdx: 1 },
          { w: 'web', zh: '蜘蛛网', e: '🕷️', chunks: ['w', 'e', 'b'], focusIdx: 1 },
          { w: 'leg', zh: '腿', e: '🦵', chunks: ['l', 'e', 'g'], focusIdx: 1 },
          { w: 'wet', zh: '湿的', e: '💧', chunks: ['w', 'e', 't'], focusIdx: 1 },
          { w: 'jet', zh: '喷气机', e: '✈️', chunks: ['j', 'e', 't'], focusIdx: 1 },
          { w: 'vet', zh: '兽医', e: '🩺', chunks: ['v', 'e', 't'], focusIdx: 1 },
          { w: 'gem', zh: '宝石', e: '💎', chunks: ['g', 'e', 'm'], focusIdx: 1 },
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
          { text: 'I fix the lid.', zh: '我把盖子修好了。', target: 'fix' },
        ],
        words: [
          { w: 'pig', zh: '小猪', e: '🐷', chunks: ['p', 'i', 'g'], focusIdx: 1 },
          { w: 'big', zh: '大的', e: '🐘', chunks: ['b', 'i', 'g'], focusIdx: 1 },
          { w: 'dig', zh: '挖土', e: '⛏️', chunks: ['d', 'i', 'g'], focusIdx: 1 },
          { w: 'win', zh: '赢了', e: '🏆', chunks: ['w', 'i', 'n'], focusIdx: 1 },
          { w: 'sit', zh: '坐', e: '🪑', chunks: ['s', 'i', 't'], focusIdx: 1 },
          { w: 'lip', zh: '嘴唇', e: '👄', chunks: ['l', 'i', 'p'], focusIdx: 1 },
          { w: 'fin', zh: '鱼鳍', e: '🐠', chunks: ['f', 'i', 'n'], focusIdx: 1 },
          { w: 'hit', zh: '击打', e: '🥊', chunks: ['h', 'i', 't'], focusIdx: 1 },
          { w: 'fix', zh: '修理', e: '🔧', chunks: ['f', 'i', 'x'], focusIdx: 1 },
          { w: 'kid', zh: '小孩', e: '🧒', chunks: ['k', 'i', 'd'], focusIdx: 1 },
          { w: 'lid', zh: '盖子', e: '🫙', chunks: ['l', 'i', 'd'], focusIdx: 1 },
          { w: 'zip', zh: '拉上拉链', e: '🤐', chunks: ['z', 'i', 'p'], focusIdx: 1 },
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
          { text: 'The fox is on the rock.', zh: '狐狸在石头上。', target: 'fox' },
        ],
        words: [
          { w: 'dog', zh: '小狗', e: '🐶', chunks: ['d', 'o', 'g'], focusIdx: 1 },
          { w: 'frog', zh: '青蛙', e: '🐸', chunks: ['fr', 'o', 'g'], focusIdx: 1 },
          { w: 'hot', zh: '热的', e: '🔥', chunks: ['h', 'o', 't'], focusIdx: 1 },
          { w: 'box', zh: '盒子', e: '📦', chunks: ['b', 'o', 'x'], focusIdx: 1 },
          { w: 'log', zh: '木头', e: '🪵', chunks: ['l', 'o', 'g'], focusIdx: 1 },
          { w: 'pot', zh: '锅', e: '🍲', chunks: ['p', 'o', 't'], focusIdx: 1 },
          { w: 'mop', zh: '拖把', e: '🧹', chunks: ['m', 'o', 'p'], focusIdx: 1 },
          { w: 'top', zh: '顶端', e: '🔝', chunks: ['t', 'o', 'p'], focusIdx: 1 },
          { w: 'fox', zh: '狐狸', e: '🦊', chunks: ['f', 'o', 'x'], focusIdx: 1 },
          { w: 'pop', zh: '爆开', e: '🍿', chunks: ['p', 'o', 'p'], focusIdx: 1 },
          { w: 'job', zh: '工作', e: '💼', chunks: ['j', 'o', 'b'], focusIdx: 1 },
          { w: 'rock', zh: '石头', e: '🪨', chunks: ['r', 'o', 'ck'], focusIdx: 1 },
        ],
      },
      {
        id: 'short-u',
        pattern: '短元音 u',
        ruleTip: 'u 在中间发 /ʌ/，太阳 sun、跑步 run、小虫子 bug 都用它！',
        familySuffix: 'un',
        familyHeads: ['s', 'r', 'f', 'b'],
        minimalPairs: [['sun', 'sin'], ['run', 'ran'], ['nut', 'net'], ['cup', 'cap'], ['bug', 'bag']],
        sentences: [
          { text: 'I run to the bus.', zh: '我跑向公交车。', target: 'bus' },
          { text: 'The sun is up.', zh: '太阳升起来了。', target: 'sun' },
          { text: 'I hug my mom.', zh: '我抱抱妈妈。', target: 'hug' },
        ],
        words: [
          { w: 'sun', zh: '太阳', e: '☀️', chunks: ['s', 'u', 'n'], focusIdx: 1 },
          { w: 'run', zh: '跑步', e: '🏃', chunks: ['r', 'u', 'n'], focusIdx: 1 },
          { w: 'bug', zh: '虫子', e: '🐞', chunks: ['b', 'u', 'g'], focusIdx: 1 },
          { w: 'cup', zh: '杯子', e: '🥤', chunks: ['c', 'u', 'p'], focusIdx: 1 },
          { w: 'bus', zh: '公交车', e: '🚌', chunks: ['b', 'u', 's'], focusIdx: 1 },
          { w: 'nut', zh: '坚果', e: '🥜', chunks: ['n', 'u', 't'], focusIdx: 1 },
          { w: 'cut', zh: '剪开', e: '✂️', chunks: ['c', 'u', 't'], focusIdx: 1 },
          { w: 'hug', zh: '拥抱', e: '🤗', chunks: ['h', 'u', 'g'], focusIdx: 1 },
          { w: 'gum', zh: '口香糖', e: '🍬', chunks: ['g', 'u', 'm'], focusIdx: 1 },
          { w: 'mud', zh: '泥', e: '🟤', chunks: ['m', 'u', 'd'], focusIdx: 1 },
          { w: 'rug', zh: '小地毯', e: '🧶', chunks: ['r', 'u', 'g'], focusIdx: 1 },
          { w: 'tub', zh: '浴缸', e: '🛁', chunks: ['t', 'u', 'b'], focusIdx: 1 },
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
    story: {
      title: 'My Big Ship',
      titleZh: '我的大船',
      text: 'I wish for a big ship. The ship is blue and black. A fish swims up to the ship. The fish is thin and the shell is thick. I put the shell on the dish. Now the fish and the shell are on my ship!',
      zh: '我想要一艘大船。船是蓝黑色的。一条鱼游到船边。鱼很瘦，贝壳很厚。我把贝壳放在盘子上。现在鱼和贝壳都在我的船上！',
      questions: [
        { q: '船是什么颜色？', options: ['蓝色和黑色', '红色和白色', '绿色'], answer: '蓝色和黑色' },
        { q: '我把贝壳放在哪里？', options: ['盘子上', '书包里', '床上'], answer: '盘子上' },
        { q: '谁游到了船边？', options: ['一条鱼', '一只猫', '一只螃蟹'], answer: '一条鱼' },
      ],
    },
    units: [
      {
        id: 'sh',
        pattern: '字母组合 sh',
        ruleTip: 's 和 h 牵手发 /ʃ/，就像小声「嘘——」，在词头词尾都会出现！',
        minimalPairs: [['ship', 'sheep'], ['shop', 'chop'], ['shell', 'sell'], ['wish', 'witch']],
        sentences: [
          { text: 'I see a big ship.', zh: '我看到一艘大轮船。', target: 'ship' },
          { text: 'The fish is on the dish.', zh: '鱼在盘子里。', target: 'fish' },
          { text: 'I brush my hair.', zh: '我梳头发。', target: 'brush' },
        ],
        words: [
          { w: 'ship', zh: '轮船', e: '🚢', chunks: ['sh', 'i', 'p'], focusIdx: 0 },
          { w: 'shop', zh: '商店', e: '🏪', chunks: ['sh', 'o', 'p'], focusIdx: 0 },
          { w: 'fish', zh: '鱼', e: '🐟', chunks: ['f', 'i', 'sh'], focusIdx: 2 },
          { w: 'dish', zh: '盘子', e: '🍽️', chunks: ['d', 'i', 'sh'], focusIdx: 2 },
          { w: 'shell', zh: '贝壳', e: '🐚', chunks: ['sh', 'e', 'll'], focusIdx: 0 },
          { w: 'wish', zh: '愿望', e: '🌠', chunks: ['w', 'i', 'sh'], focusIdx: 2 },
          { w: 'shed', zh: '小棚屋', e: '🏚️', chunks: ['sh', 'e', 'd'], focusIdx: 0 },
          { w: 'dash', zh: '冲刺', e: '💨', chunks: ['d', 'a', 'sh'], focusIdx: 2 },
          { w: 'brush', zh: '刷子', e: '🖌️', chunks: ['b', 'r', 'u', 'sh'], focusIdx: 3 },
          { w: 'trash', zh: '垃圾', e: '🗑️', chunks: ['tr', 'a', 'sh'], focusIdx: 2 },
          { w: 'rush', zh: '赶快走', e: '🏃', chunks: ['r', 'u', 'sh'], focusIdx: 2 },
          { w: 'flash', zh: '闪光', e: '⚡', chunks: ['fl', 'a', 'sh'], focusIdx: 2 },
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
          { text: 'I like cheese.', zh: '我喜欢奶酪。', target: 'cheese' },
        ],
        words: [
          { w: 'chin', zh: '下巴', e: '🙂', chunks: ['ch', 'i', 'n'], focusIdx: 0 },
          { w: 'chip', zh: '薯片', e: '🍟', chunks: ['ch', 'i', 'p'], focusIdx: 0 },
          { w: 'chat', zh: '聊天', e: '💬', chunks: ['ch', 'a', 't'], focusIdx: 0 },
          { w: 'lunch', zh: '午餐', e: '🍱', chunks: ['l', 'u', 'n', 'ch'], focusIdx: 3 },
          { w: 'rich', zh: '富有的', e: '💰', chunks: ['r', 'i', 'ch'], focusIdx: 2 },
          { w: 'chick', zh: '小鸡', e: '🐤', chunks: ['ch', 'i', 'ck'], focusIdx: 0 },
          { w: 'much', zh: '很多', e: '🔢', chunks: ['m', 'u', 'ch'], focusIdx: 2 },
          { w: 'cheese', zh: '奶酪', e: '🧀', chunks: ['ch', 'ee', 'se'], focusIdx: 0 },
          { w: 'peach', zh: '桃子', e: '🍑', chunks: ['p', 'ea', 'ch'], focusIdx: 2 },
          { w: 'beach', zh: '沙滩', e: '🏖️', chunks: ['b', 'ea', 'ch'], focusIdx: 2 },
          { w: 'chess', zh: '国际象棋', e: '♟️', chunks: ['ch', 'e', 'ss'], focusIdx: 0 },
          { w: 'cherry', zh: '樱桃', e: '🍒', chunks: ['ch', 'e', 'rry'], focusIdx: 0 },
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
          { text: 'I thank my mom.', zh: '我谢谢我妈妈。', target: 'thank' },
        ],
        words: [
          { w: 'this', zh: '这个', e: '👇', chunks: ['th', 'i', 's'], focusIdx: 0 },
          { w: 'that', zh: '那个', e: '👉', chunks: ['th', 'a', 't'], focusIdx: 0 },
          { w: 'bath', zh: '洗澡', e: '🛁', chunks: ['b', 'a', 'th'], focusIdx: 2 },
          { w: 'math', zh: '数学', e: '🧮', chunks: ['m', 'a', 'th'], focusIdx: 2 },
          { w: 'thin', zh: '瘦的', e: '🧍', chunks: ['th', 'i', 'n'], focusIdx: 0 },
          { w: 'moth', zh: '飞蛾', e: '🦋', chunks: ['m', 'o', 'th'], focusIdx: 2 },
          { w: 'three', zh: '三', e: '3️⃣', chunks: ['th', 'r', 'ee'], focusIdx: 0 },
          { w: 'thank', zh: '感谢', e: '🙏', chunks: ['th', 'a', 'nk'], focusIdx: 0 },
          { w: 'thick', zh: '厚的', e: '🧱', chunks: ['th', 'i', 'ck'], focusIdx: 0 },
          { w: 'mouth', zh: '嘴', e: '👄', chunks: ['m', 'ou', 'th'], focusIdx: 2 },
          { w: 'teeth', zh: '牙齿', e: '🦷', chunks: ['t', 'ee', 'th'], focusIdx: 2 },
          { w: 'mother', zh: '妈妈', e: '👩', chunks: ['m', 'o', 'th', 'er'], focusIdx: 2 },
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
          { text: 'I see a black swan.', zh: '我看到一只黑天鹅。', target: 'swan' },
        ],
        words: [
          { w: 'blue', zh: '蓝色', e: '🔵', chunks: ['bl', 'ue'], focusIdx: 0 },
          { w: 'clap', zh: '拍手', e: '👏', chunks: ['cl', 'a', 'p'], focusIdx: 0 },
          { w: 'snail', zh: '蜗牛', e: '🐌', chunks: ['sn', 'ai', 'l'], focusIdx: 0 },
          { w: 'star', zh: '星星', e: '⭐', chunks: ['st', 'ar'], focusIdx: 0 },
          { w: 'flag', zh: '旗子', e: '🚩', chunks: ['fl', 'a', 'g'], focusIdx: 0 },
          { w: 'crab', zh: '螃蟹', e: '🦀', chunks: ['cr', 'a', 'b'], focusIdx: 0 },
          { w: 'black', zh: '黑色', e: '⚫', chunks: ['bl', 'a', 'ck'], focusIdx: 0 },
          { w: 'glass', zh: '玻璃杯', e: '🥛', chunks: ['gl', 'a', 'ss'], focusIdx: 0 },
          { w: 'sled', zh: '雪橇', e: '🛷', chunks: ['sl', 'e', 'd'], focusIdx: 0 },
          { w: 'swan', zh: '天鹅', e: '🦢', chunks: ['sw', 'a', 'n'], focusIdx: 0 },
          { w: 'twin', zh: '双胞胎', e: '👯', chunks: ['tw', 'i', 'n'], focusIdx: 0 },
          { w: 'drum', zh: '鼓', e: '🥁', chunks: ['dr', 'u', 'm'], focusIdx: 0 },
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
    story: {
      title: 'Cake by the Lake',
      titleZh: '湖边的蛋糕',
      text: 'Kate has a cake. She rides her bike to the lake. A big snake is by the lake. The snake is huge but kind. Kate smiles at the snake. The snake likes the cake. They eat cake by the lake.',
      zh: '凯特有一个蛋糕。她骑着自行车去湖边。湖边有一条大蛇。蛇很大，但很温和。凯特对蛇笑了。蛇喜欢蛋糕。他们一起在湖边吃蛋糕。',
      questions: [
        { q: '凯特怎么去湖边？', options: ['骑自行车', '坐公交车', '走路'], answer: '骑自行车' },
        { q: '蛇喜欢什么？', options: ['蛋糕', '鱼', '帽子'], answer: '蛋糕' },
        { q: '凯特看到蛇时做了什么？', options: ['对蛇笑了', '跑回家了', '把蛋糕扔了'], answer: '对蛇笑了' },
      ],
    },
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
          { text: 'The snake is in the lake.', zh: '蛇在湖里。', target: 'snake' },
        ],
        words: [
          { w: 'cake', zh: '蛋糕', e: '🎂', chunks: ['c', 'a_e', 'k'], focusIdx: 1 },
          { w: 'make', zh: '制作', e: '🛠️', chunks: ['m', 'a_e', 'k'], focusIdx: 1 },
          { w: 'lake', zh: '湖泊', e: '🏞️', chunks: ['l', 'a_e', 'k'], focusIdx: 1 },
          { w: 'gate', zh: '大门', e: '🚪', chunks: ['g', 'a_e', 't'], focusIdx: 1 },
          { w: 'name', zh: '名字', e: '🏷️', chunks: ['n', 'a_e', 'm'], focusIdx: 1 },
          { w: 'plane', zh: '飞机', e: '✈️', chunks: ['pl', 'a_e', 'n'], focusIdx: 1 },
          { w: 'bake', zh: '烘烤', e: '🍞', chunks: ['b', 'a_e', 'k'], focusIdx: 1 },
          { w: 'late', zh: '迟的', e: '⏰', chunks: ['l', 'a_e', 't'], focusIdx: 1 },
          { w: 'game', zh: '游戏', e: '🎮', chunks: ['g', 'a_e', 'm'], focusIdx: 1 },
          { w: 'wave', zh: '挥手', e: '👋', chunks: ['w', 'a_e', 'v'], focusIdx: 1 },
          { w: 'grape', zh: '葡萄', e: '🍇', chunks: ['gr', 'a_e', 'p'], focusIdx: 1 },
          { w: 'snake', zh: '蛇', e: '🐍', chunks: ['sn', 'a_e', 'k'], focusIdx: 1 },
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
          { text: 'It is time to ride.', zh: '该骑车了。', target: 'ride' },
        ],
        words: [
          { w: 'bike', zh: '自行车', e: '🚲', chunks: ['b', 'i_e', 'k'], focusIdx: 1 },
          { w: 'like', zh: '喜欢', e: '❤️', chunks: ['l', 'i_e', 'k'], focusIdx: 1 },
          { w: 'kite', zh: '风筝', e: '🪁', chunks: ['k', 'i_e', 't'], focusIdx: 1 },
          { w: 'five', zh: '五', e: '5️⃣', chunks: ['f', 'i_e', 'v'], focusIdx: 1 },
          { w: 'nine', zh: '九', e: '9️⃣', chunks: ['n', 'i_e', 'n'], focusIdx: 1 },
          { w: 'smile', zh: '微笑', e: '😊', chunks: ['sm', 'i_e', 'l'], focusIdx: 1 },
          { w: 'ride', zh: '骑', e: '🚴', chunks: ['r', 'i_e', 'd'], focusIdx: 1 },
          { w: 'time', zh: '时间', e: '🕐', chunks: ['t', 'i_e', 'm'], focusIdx: 1 },
          { w: 'size', zh: '尺寸', e: '📏', chunks: ['s', 'i_e', 'z'], focusIdx: 1 },
          { w: 'wide', zh: '宽的', e: '↔️', chunks: ['w', 'i_e', 'd'], focusIdx: 1 },
          { w: 'rice', zh: '米饭', e: '🍚', chunks: ['r', 'i_e', 'c'], focusIdx: 1 },
          { w: 'fire', zh: '火', e: '🔥', chunks: ['f', 'i_e', 'r'], focusIdx: 1 },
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
          { text: 'The dog has a rope.', zh: '小狗有一条绳子。', target: 'rope' },
        ],
        words: [
          { w: 'home', zh: '家', e: '🏠', chunks: ['h', 'o_e', 'm'], focusIdx: 1 },
          { w: 'nose', zh: '鼻子', e: '👃', chunks: ['n', 'o_e', 's'], focusIdx: 1 },
          { w: 'bone', zh: '骨头', e: '🦴', chunks: ['b', 'o_e', 'n'], focusIdx: 1 },
          { w: 'rose', zh: '玫瑰', e: '🌹', chunks: ['r', 'o_e', 's'], focusIdx: 1 },
          { w: 'note', zh: '便条', e: '📝', chunks: ['n', 'o_e', 't'], focusIdx: 1 },
          { w: 'stone', zh: '石头', e: '🪨', chunks: ['st', 'o_e', 'n'], focusIdx: 1 },
          { w: 'hope', zh: '希望', e: '🙏', chunks: ['h', 'o_e', 'p'], focusIdx: 1 },
          { w: 'cone', zh: '蛋筒', e: '🍦', chunks: ['c', 'o_e', 'n'], focusIdx: 1 },
          { w: 'rope', zh: '绳子', e: '🪢', chunks: ['r', 'o_e', 'p'], focusIdx: 1 },
          { w: 'joke', zh: '笑话', e: '😂', chunks: ['j', 'o_e', 'k'], focusIdx: 1 },
          { w: 'hole', zh: '洞', e: '🕳️', chunks: ['h', 'o_e', 'l'], focusIdx: 1 },
          { w: 'code', zh: '密码', e: '🔢', chunks: ['c', 'o_e', 'd'], focusIdx: 1 },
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
          { text: 'We can play a tune.', zh: '我们会奏一首曲子。', target: 'tune' },
        ],
        words: [
          { w: 'cute', zh: '可爱的', e: '🥰', chunks: ['c', 'u_e', 't'], focusIdx: 1 },
          { w: 'cube', zh: '正方体', e: '🧊', chunks: ['c', 'u_e', 'b'], focusIdx: 1 },
          { w: 'tube', zh: '管子', e: '🧪', chunks: ['t', 'u_e', 'b'], focusIdx: 1 },
          { w: 'mule', zh: '骡子', e: '🫏', chunks: ['m', 'u_e', 'l'], focusIdx: 1 },
          { w: 'huge', zh: '巨大的', e: '🐳', chunks: ['h', 'u_e', 'g'], focusIdx: 1 },
          { w: 'flute', zh: '长笛', e: '🪈', chunks: ['fl', 'u_e', 't'], focusIdx: 1 },
          { w: 'rule', zh: '规则', e: '📜', chunks: ['r', 'u_e', 'l'], focusIdx: 1 },
          { w: 'tune', zh: '曲调', e: '🎵', chunks: ['t', 'u_e', 'n'], focusIdx: 1 },
          { w: 'mute', zh: '静音', e: '🔇', chunks: ['m', 'u_e', 't'], focusIdx: 1 },
          { w: 'plume', zh: '羽毛', e: '🪶', chunks: ['pl', 'u_e', 'm'], focusIdx: 1 },
          { w: 'fuse', zh: '保险丝', e: '🔌', chunks: ['f', 'u_e', 's'], focusIdx: 1 },
          { w: 'duke', zh: '公爵', e: '🤴', chunks: ['d', 'u_e', 'k'], focusIdx: 1 },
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
    story: {
      title: 'The Goat on the Road',
      titleZh: '马路上的山羊',
      text: 'The goat is on the road. It sees a green train. The train is slow. The goat waits in the rain. A boy brings hay for the goat. Then the goat sleeps by the tree.',
      zh: '山羊在马路上。它看见一列绿色的火车。火车开得很慢。山羊在雨里等着。一个男孩给它送来了干草。然后山羊在树旁睡着了。',
      questions: [
        { q: '火车是什么颜色？', options: ['绿色的', '蓝色的', '黑色的'], answer: '绿色的' },
        { q: '男孩给山羊带来什么？', options: ['干草', '蛋糕', '牛奶'], answer: '干草' },
        { q: '山羊最后在哪里睡觉？', options: ['树旁', '车里', '船上'], answer: '树旁' },
      ],
    },
    units: [
      {
        id: 'ai-ay',
        pattern: 'ai / ay 发音 /eɪ/',
        ruleTip: 'ai 常站在词中间（rain/snail），ay 喜欢站在词尾巴（play/day），都读 /eɪ/！',
        minimalPairs: [['rain', 'ran'], ['sail', 'sell'], ['hay', 'high']],
        sentences: [
          { text: 'I play in the rain.', zh: '我在雨中玩耍。', target: 'rain' },
          { text: 'I see a sail.', zh: '我看到一面帆。', target: 'sail' },
          { text: 'I wait for the mail.', zh: '我等邮件。', target: 'mail' },
        ],
        words: [
          { w: 'rain', zh: '下雨', e: '🌧️', chunks: ['r', 'ai', 'n'], focusIdx: 1 },
          { w: 'train', zh: '火车', e: '🚂', chunks: ['tr', 'ai', 'n'], focusIdx: 1 },
          { w: 'play', zh: '玩耍', e: '⚽', chunks: ['pl', 'ay'], focusIdx: 1 },
          { w: 'day', zh: '白天', e: '🌞', chunks: ['d', 'ay'], focusIdx: 1 },
          { w: 'sail', zh: '帆', e: '⛵', chunks: ['s', 'ai', 'l'], focusIdx: 1 },
          { w: 'hay', zh: '干草', e: '🌾', chunks: ['h', 'ay'], focusIdx: 1 },
          { w: 'wait', zh: '等待', e: '⏳', chunks: ['w', 'ai', 't'], focusIdx: 1 },
          { w: 'mail', zh: '邮件', e: '📮', chunks: ['m', 'ai', 'l'], focusIdx: 1 },
          { w: 'tail', zh: '尾巴', e: '🐕', chunks: ['t', 'ai', 'l'], focusIdx: 1 },
          { w: 'bay', zh: '海湾', e: '🌊', chunks: ['b', 'ay'], focusIdx: 1 },
          { w: 'gray', zh: '灰色', e: '🌫️', chunks: ['gr', 'ay'], focusIdx: 1 },
          { w: 'say', zh: '说话', e: '💬', chunks: ['s', 'ay'], focusIdx: 1 },
        ],
      },
      {
        id: 'ee-ea',
        pattern: 'ee / ea 发音 /iː/',
        ruleTip: '两个好朋友 ee 和 ea 在一起，通常像微笑一样发长音 /iː/！',
        minimalPairs: [['bee', 'bay'], ['tree', 'tray'], ['leaf', 'leap'], ['meat', 'mat'], ['sea', 'say'], ['sleep', 'slip']],
        sentences: [
          { text: 'I see a bee in the tree.', zh: '我看到树上有只蜜蜂。', target: 'bee' },
          { text: 'I read by the sea.', zh: '我在海边读书。', target: 'sea' },
          { text: 'The jeep is green.', zh: '这辆吉普车是绿色的。', target: 'green' },
        ],
        words: [
          { w: 'bee', zh: '蜜蜂', e: '🐝', chunks: ['b', 'ee'], focusIdx: 1 },
          { w: 'tree', zh: '大树', e: '🌳', chunks: ['tr', 'ee'], focusIdx: 1 },
          { w: 'leaf', zh: '树叶', e: '🍃', chunks: ['l', 'ea', 'f'], focusIdx: 1 },
          { w: 'read', zh: '阅读', e: '📖', chunks: ['r', 'ea', 'd'], focusIdx: 1 },
          { w: 'sea', zh: '大海', e: '🌊', chunks: ['s', 'ea'], focusIdx: 1 },
          { w: 'sleep', zh: '睡觉', e: '😴', chunks: ['sl', 'ee', 'p'], focusIdx: 1 },
          { w: 'feet', zh: '双脚', e: '🦶', chunks: ['f', 'ee', 't'], focusIdx: 1 },
          { w: 'green', zh: '绿色', e: '🟢', chunks: ['gr', 'ee', 'n'], focusIdx: 1 },
          { w: 'week', zh: '星期', e: '📆', chunks: ['w', 'ee', 'k'], focusIdx: 1 },
          { w: 'meat', zh: '肉', e: '🍖', chunks: ['m', 'ea', 't'], focusIdx: 1 },
          { w: 'tea', zh: '茶', e: '🍵', chunks: ['t', 'ea'], focusIdx: 1 },
          { w: 'jeep', zh: '吉普车', e: '🚙', chunks: ['j', 'ee', 'p'], focusIdx: 1 },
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
          { text: 'The snail is slow.', zh: '蜗牛很慢。', target: 'slow' },
        ],
        words: [
          { w: 'boat', zh: '小船', e: '⛵', chunks: ['b', 'oa', 't'], focusIdx: 1 },
          { w: 'coat', zh: '外套', e: '🧥', chunks: ['c', 'oa', 't'], focusIdx: 1 },
          { w: 'goat', zh: '山羊', e: '🐐', chunks: ['g', 'oa', 't'], focusIdx: 1 },
          { w: 'snow', zh: '雪', e: '❄️', chunks: ['sn', 'ow'], focusIdx: 1 },
          { w: 'road', zh: '马路', e: '🛣️', chunks: ['r', 'oa', 'd'], focusIdx: 1 },
          { w: 'bowl', zh: '碗', e: '🥣', chunks: ['b', 'ow', 'l'], focusIdx: 1 },
          { w: 'soap', zh: '肥皂', e: '🧼', chunks: ['s', 'oa', 'p'], focusIdx: 1 },
          { w: 'toast', zh: '吐司', e: '🍞', chunks: ['t', 'oa', 'st'], focusIdx: 1 },
          { w: 'low', zh: '低的', e: '🔽', chunks: ['l', 'ow'], focusIdx: 1 },
          { w: 'grow', zh: '生长', e: '🌱', chunks: ['gr', 'ow'], focusIdx: 1 },
          { w: 'slow', zh: '慢的', e: '🐢', chunks: ['sl', 'ow'], focusIdx: 1 },
          { w: 'show', zh: '表演', e: '🎭', chunks: ['sh', 'ow'], focusIdx: 1 },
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
          { text: 'I swim in the pool at noon.', zh: '我中午在泳池游泳。', target: 'pool' },
        ],
        words: [
          { w: 'moon', zh: '月亮', e: '🌙', chunks: ['m', 'oo', 'n'], focusIdx: 1 },
          { w: 'spoon', zh: '勺子', e: '🥄', chunks: ['sp', 'oo', 'n'], focusIdx: 1 },
          { w: 'book', zh: '书本', e: '📚', chunks: ['b', 'oo', 'k'], focusIdx: 1 },
          { w: 'foot', zh: '脚', e: '🦶', chunks: ['f', 'oo', 't'], focusIdx: 1 },
          { w: 'zoo', zh: '动物园', e: '🦒', chunks: ['z', 'oo'], focusIdx: 1 },
          { w: 'cook', zh: '厨师', e: '👨‍🍳', chunks: ['c', 'oo', 'k'], focusIdx: 1 },
          { w: 'food', zh: '食物', e: '🍜', chunks: ['f', 'oo', 'd'], focusIdx: 1 },
          { w: 'room', zh: '房间', e: '🚪', chunks: ['r', 'oo', 'm'], focusIdx: 1 },
          { w: 'boots', zh: '靴子', e: '👢', chunks: ['b', 'oo', 'ts'], focusIdx: 1 },
          { w: 'tooth', zh: '牙齿', e: '🦷', chunks: ['t', 'oo', 'th'], focusIdx: 1 },
          { w: 'pool', zh: '泳池', e: '🏊', chunks: ['p', 'oo', 'l'], focusIdx: 1 },
          { w: 'noon', zh: '中午', e: '🕛', chunks: ['n', 'oo', 'n'], focusIdx: 1 },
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
    story: {
      title: 'The Horse in the Storm',
      titleZh: '暴风雨里的马',
      text: 'A storm is on the farm. The horse is scared. The girl runs to the barn. She has corn for the horse. The storm stops at last. The horse and the girl eat corn in the sun.',
      zh: '农场上下起了暴风雨。马很害怕。女孩跑向谷仓。她给马带来了玉米。暴风雨终于停了。马和女孩在阳光下吃玉米。',
      questions: [
        { q: '暴风雨在哪里？', options: ['农场', '学校', '海边'], answer: '农场' },
        { q: '女孩给马带什么？', options: ['玉米', '苹果', '水'], answer: '玉米' },
        { q: '最后天气怎么样？', options: ['暴风雨停了', '下雪了', '更大了'], answer: '暴风雨停了' },
      ],
    },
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
          { text: 'The storm is on the farm.', zh: '农场上有暴风雨。', target: 'storm' },
        ],
        words: [
          { w: 'car', zh: '汽车', e: '🚗', chunks: ['c', 'ar'], focusIdx: 1 },
          { w: 'park', zh: '公园', e: '🏞️', chunks: ['p', 'ar', 'k'], focusIdx: 1 },
          { w: 'fork', zh: '叉子', e: '🍴', chunks: ['f', 'or', 'k'], focusIdx: 1 },
          { w: 'corn', zh: '玉米', e: '🌽', chunks: ['c', 'or', 'n'], focusIdx: 1 },
          { w: 'shark', zh: '鲨鱼', e: '🦈', chunks: ['sh', 'ar', 'k'], focusIdx: 1 },
          { w: 'horse', zh: '马', e: '🐴', chunks: ['h', 'or', 'se'], focusIdx: 1 },
          { w: 'farm', zh: '农场', e: '🚜', chunks: ['f', 'ar', 'm'], focusIdx: 1 },
          { w: 'yard', zh: '院子', e: '🏡', chunks: ['y', 'ar', 'd'], focusIdx: 1 },
          { w: 'born', zh: '出生', e: '👶', chunks: ['b', 'or', 'n'], focusIdx: 1 },
          { w: 'storm', zh: '暴风雨', e: '⛈️', chunks: ['st', 'or', 'm'], focusIdx: 1 },
          { w: 'start', zh: '开始', e: '🚦', chunks: ['st', 'ar', 't'], focusIdx: 1 },
          { w: 'short', zh: '短的', e: '🩳', chunks: ['sh', 'or', 't'], focusIdx: 1 },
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
          { text: 'The girl is hurt.', zh: '女孩受伤了。', target: 'hurt' },
        ],
        words: [
          { w: 'bird', zh: '小鸟', e: '🐦', chunks: ['b', 'ir', 'd'], focusIdx: 1 },
          { w: 'girl', zh: '女孩', e: '👧', chunks: ['g', 'ir', 'l'], focusIdx: 1 },
          { w: 'burn', zh: '燃烧', e: '🔥', chunks: ['b', 'ur', 'n'], focusIdx: 1 },
          { w: 'surf', zh: '冲浪', e: '🏄', chunks: ['s', 'ur', 'f'], focusIdx: 1 },
          { w: 'shirt', zh: '衬衫', e: '👕', chunks: ['sh', 'ir', 't'], focusIdx: 1 },
          { w: 'nurse', zh: '护士', e: '👩‍⚕️', chunks: ['n', 'ur', 'se'], focusIdx: 1 },
          { w: 'first', zh: '第一', e: '🥇', chunks: ['f', 'ir', 'st'], focusIdx: 1 },
          { w: 'third', zh: '第三', e: '🥉', chunks: ['th', 'ir', 'd'], focusIdx: 1 },
          { w: 'turn', zh: '转动', e: '🔄', chunks: ['t', 'ur', 'n'], focusIdx: 1 },
          { w: 'hurt', zh: '受伤', e: '🤕', chunks: ['h', 'ur', 't'], focusIdx: 1 },
          { w: 'church', zh: '教堂', e: '⛪', chunks: ['ch', 'ur', 'ch'], focusIdx: 1 },
          { w: 'purse', zh: '钱包', e: '👛', chunks: ['p', 'ur', 'se'], focusIdx: 1 },
        ],
      },
      {
        id: 'ou-oi',
        pattern: '双元音 ou / oi',
        ruleTip: 'ou 常发「嗷」的音（cloud 云）；oi 和 oy 都发「奥伊」（coin 硬币、boy 男孩）。',
        oddSoundEligible: false,
        minimalPairs: [['cloud', 'clown'], ['house', 'horse'], ['coin', 'cone'], ['soil', 'sail'], ['mouse', 'mouth'], ['point', 'paint']],
        sentences: [
          { text: 'The mouse is in the house.', zh: '老鼠在房子里。', target: 'mouse' },
          { text: 'I point to the coin.', zh: '我指着那枚硬币。', target: 'point' },
          { text: 'The boy makes a noise.', zh: '男孩发出一点声音。', target: 'noise' },
        ],
        words: [
          { w: 'cloud', zh: '云朵', e: '☁️', chunks: ['cl', 'ou', 'd'], focusIdx: 1 },
          { w: 'house', zh: '房子', e: '🏡', chunks: ['h', 'ou', 'se'], focusIdx: 1 },
          { w: 'coin', zh: '硬币', e: '🪙', chunks: ['c', 'oi', 'n'], focusIdx: 1 },
          { w: 'soil', zh: '土壤', e: '🪴', chunks: ['s', 'oi', 'l'], focusIdx: 1 },
          { w: 'mouse', zh: '老鼠', e: '🐭', chunks: ['m', 'ou', 'se'], focusIdx: 1 },
          { w: 'point', zh: '指向', e: '👉', chunks: ['p', 'oi', 'nt'], focusIdx: 1 },
          { w: 'loud', zh: '响的', e: '🔊', chunks: ['l', 'ou', 'd'], focusIdx: 1 },
          { w: 'round', zh: '圆的', e: '⭕', chunks: ['r', 'ou', 'nd'], focusIdx: 1 },
          { w: 'noise', zh: '声音', e: '🔔', chunks: ['n', 'oi', 'se'], focusIdx: 1 },
          { w: 'join', zh: '加入', e: '🙌', chunks: ['j', 'oi', 'n'], focusIdx: 1 },
          { w: 'oil', zh: '油', e: '🛢️', chunks: ['oi', 'l'], focusIdx: 0 },
          { w: 'boy', zh: '男孩', e: '👦', chunks: ['b', 'oy'], focusIdx: 1 },
        ],
      },
    ],
  },
  {
    id: 'long-words',
    stageNum: '第 6 阶',
    title: '多音节与词尾',
    subtitle: '双音节切分 / 合成词 / -ing -ed / -le / -y：从单词跨到长词',
    color: 'border-[#8B5CF6] bg-[#EDE9FE] text-[#5B21B6]',
    badgeBg: 'bg-[#8B5CF6]',
    story: {
      title: 'Our Sunny Picnic',
      titleZh: '我们的晴天野餐',
      text: 'Today is sunny and windy. We have a picnic in the playground. The popcorn and the cupcakes are on the table. My little sister is singing. My puppy is running after a ball. We are happy.',
      zh: '今天又晴又有风。我们在操场上野餐。爆米花和纸杯蛋糕放在桌上。我的小妹妹在唱歌。我的小狗追着球跑。我们很开心。',
      questions: [
        { q: '今天天气怎么样？', options: ['晴天有风', '下雨', '下雪'], answer: '晴天有风' },
        { q: '桌上有什么？', options: ['爆米花和纸杯蛋糕', '苹果和牛奶', '面包和鸡蛋'], answer: '爆米花和纸杯蛋糕' },
        { q: '小狗在做什么？', options: ['追着球跑', '唱歌', '睡觉'], answer: '追着球跑' },
      ],
    },
    units: [
      {
        id: 'two-syllable',
        pattern: '双音节切分（VC/CV）',
        ruleTip: '长词先切成两半：rab-bit、ten-nis。中间两个辅音一人分一个，切开就变简单了！',
        oddSoundEligible: false,
        minimalPairs: [],
        sentences: [
          { text: 'The rabbit can hop.', zh: '兔子会跳。', target: 'rabbit' },
          { text: 'My kitten has a pencil.', zh: '我的小猫有一支铅笔。', target: 'kitten' },
        ],
        words: [
          { w: 'rabbit', zh: '兔子', e: '🐰', chunks: ['rab', 'bit'], focusIdx: 0 },
          { w: 'tennis', zh: '网球', e: '🎾', chunks: ['ten', 'nis'], focusIdx: 0 },
          { w: 'picnic', zh: '野餐', e: '🧺', chunks: ['pic', 'nic'], focusIdx: 0 },
          { w: 'muffin', zh: '小松饼', e: '🧁', chunks: ['muf', 'fin'], focusIdx: 0 },
          { w: 'button', zh: '纽扣', e: '🔘', chunks: ['but', 'ton'], focusIdx: 0 },
          { w: 'kitten', zh: '小猫', e: '🐱', chunks: ['kit', 'ten'], focusIdx: 0 },
          { w: 'pencil', zh: '铅笔', e: '✏️', chunks: ['pen', 'cil'], focusIdx: 0 },
          { w: 'helmet', zh: '头盔', e: '⛑️', chunks: ['hel', 'met'], focusIdx: 0 },
        ],
      },
      {
        id: 'compound',
        pattern: '合成词（两个词拼一个）',
        ruleTip: '两个认识的小词拼在一起就是新词：sun + set = sunset。先读两半，再连起来！',
        oddSoundEligible: false,
        minimalPairs: [],
        sentences: [
          { text: 'The sunset is red.', zh: '日落是红色的。', target: 'sunset' },
          { text: 'I like popcorn.', zh: '我喜欢爆米花。', target: 'popcorn' },
        ],
        words: [
          { w: 'sunset', zh: '日落', e: '🌇', chunks: ['sun', 'set'], focusIdx: 0 },
          { w: 'bedroom', zh: '卧室', e: '🛏️', chunks: ['bed', 'room'], focusIdx: 0 },
          { w: 'popcorn', zh: '爆米花', e: '🍿', chunks: ['pop', 'corn'], focusIdx: 0 },
          { w: 'cupcake', zh: '纸杯蛋糕', e: '🍰', chunks: ['cup', 'cake'], focusIdx: 0 },
          { w: 'raincoat', zh: '雨衣', e: '🧥', chunks: ['rain', 'coat'], focusIdx: 0 },
          { w: 'football', zh: '橄榄球', e: '🏈', chunks: ['foot', 'ball'], focusIdx: 0 },
          { w: 'goldfish', zh: '金鱼', e: '🐡', chunks: ['gold', 'fish'], focusIdx: 0 },
          { w: 'playground', zh: '操场', e: '🛝', chunks: ['play', 'ground'], focusIdx: 0 },
        ],
      },
      {
        id: 'ing-ed',
        pattern: '词尾 -ing / -ed',
        ruleTip: '动词后面加 -ing 表示「正在做」，加 -ed 表示「已经做过了」；词根不动，尾巴轻读。',
        oddSoundEligible: false,
        minimalPairs: [],
        sentences: [
          { text: 'The girl is singing.', zh: '女孩在唱歌。', target: 'singing' },
          { text: 'I walked to school.', zh: '我走去学校。', target: 'walked' },
        ],
        words: [
          { w: 'running', zh: '正在跑', e: '🏃', chunks: ['run', 'ning'], focusIdx: 1 },
          { w: 'jumping', zh: '正在跳', e: '🤸', chunks: ['jump', 'ing'], focusIdx: 1 },
          { w: 'playing', zh: '正在玩', e: '🎲', chunks: ['play', 'ing'], focusIdx: 1 },
          { w: 'singing', zh: '正在唱', e: '🎤', chunks: ['sing', 'ing'], focusIdx: 1 },
          { w: 'painting', zh: '正在画', e: '🎨', chunks: ['paint', 'ing'], focusIdx: 1 },
          { w: 'walked', zh: '走过了', e: '🚶', chunks: ['walk', 'ed'], focusIdx: 1 },
          { w: 'washed', zh: '洗过了', e: '🧼', chunks: ['wash', 'ed'], focusIdx: 1 },
          { w: 'helped', zh: '帮过了', e: '🤝', chunks: ['help', 'ed'], focusIdx: 1 },
        ],
      },
      {
        id: 'cons-le',
        pattern: '词尾 -le',
        ruleTip: '词尾的 -le 常常轻轻带一个 /l/：ta-ble、ap-ple、tur-tle，最后的 e 不发音。',
        oddSoundEligible: false,
        minimalPairs: [],
        sentences: [
          { text: 'The apple is on the table.', zh: '苹果在桌子上。', target: 'apple' },
          { text: 'I see a little turtle.', zh: '我看到一只小乌龟。', target: 'turtle' },
        ],
        words: [
          { w: 'table', zh: '桌子', e: '🪑', chunks: ['t', 'a', 'ble'], focusIdx: 2 },
          { w: 'apple', zh: '苹果', e: '🍎', chunks: ['a', 'pp', 'le'], focusIdx: 2 },
          { w: 'little', zh: '小的', e: '🤏', chunks: ['li', 'tt', 'le'], focusIdx: 2 },
          { w: 'purple', zh: '紫色', e: '🟣', chunks: ['p', 'ur', 'ple'], focusIdx: 2 },
          { w: 'candle', zh: '蜡烛', e: '🕯️', chunks: ['c', 'a', 'nd', 'le'], focusIdx: 3 },
          { w: 'turtle', zh: '乌龟', e: '🐢', chunks: ['t', 'ur', 't', 'le'], focusIdx: 3 },
          { w: 'bubble', zh: '泡泡', e: '🫧', chunks: ['b', 'u', 'bb', 'le'], focusIdx: 3 },
          { w: 'jungle', zh: '丛林', e: '🌴', chunks: ['j', 'u', 'ng', 'le'], focusIdx: 3 },
        ],
      },
      {
        id: 'y-ending',
        pattern: '词尾 -y 读音 /i/',
        ruleTip: '两三个音节的词，词尾的 y 不发 /j/，而是轻轻发 /i/：hap-py、sun-ny。',
        oddSoundEligible: false,
        minimalPairs: [],
        sentences: [
          { text: 'The baby is happy.', zh: '宝宝很开心。', target: 'happy' },
          { text: 'It is a sunny day.', zh: '今天是个晴天。', target: 'sunny' },
        ],
        words: [
          { w: 'happy', zh: '开心的', e: '😄', chunks: ['happ', 'y'], focusIdx: 1 },
          { w: 'sunny', zh: '晴朗的', e: '☀️', chunks: ['sunn', 'y'], focusIdx: 1 },
          { w: 'candy', zh: '糖果', e: '🍬', chunks: ['cand', 'y'], focusIdx: 1 },
          { w: 'funny', zh: '好笑的', e: '😂', chunks: ['funn', 'y'], focusIdx: 1 },
          { w: 'puppy', zh: '小狗', e: '🐶', chunks: ['pupp', 'y'], focusIdx: 1 },
          { w: 'baby', zh: '宝宝', e: '👶', chunks: ['ba', 'b', 'y'], focusIdx: 2 },
          { w: 'windy', zh: '有风的', e: '🌬️', chunks: ['wind', 'y'], focusIdx: 1 },
          { w: 'rainy', zh: '下雨的', e: '🌧️', chunks: ['rain', 'y'], focusIdx: 1 },
        ],
      },
    ],
  },
];

/* ========================================================================== */
/* 高频词（Sight Words）：不能靠拼读规则解码，只能整体认读                        */
/* ========================================================================== */

export const SIGHT_WORDS: SightWord[] = [
  { w: 'the', zh: '这个 / 那个', sentence: 'The cat is here.', sentenceZh: '猫在这里。' },
  { w: 'a', zh: '一个', sentence: 'I see a dog.', sentenceZh: '我看到一只狗。' },
  { w: 'and', zh: '和', sentence: 'Mom and I play.', sentenceZh: '妈妈和我一起玩。' },
  { w: 'to', zh: '到 / 去', sentence: 'I go to school.', sentenceZh: '我去学校。' },
  { w: 'you', zh: '你', sentence: 'You are my friend.', sentenceZh: '你是我的朋友。' },
  { w: 'is', zh: '是', sentence: 'She is happy.', sentenceZh: '她很开心。' },
  { w: 'are', zh: '是（复数）', sentence: 'We are here.', sentenceZh: '我们在这里。' },
  { w: 'was', zh: '是（过去）', sentence: 'It was fun.', sentenceZh: '那很好玩。' },
  { w: 'said', zh: '说（过去）', sentence: 'Mom said yes.', sentenceZh: '妈妈说了好。' },
  { w: 'have', zh: '有', sentence: 'I have a pen.', sentenceZh: '我有一支笔。' },
  { w: 'of', zh: '……的', sentence: 'A cup of tea.', sentenceZh: '一杯茶。' },
  { w: 'they', zh: '他们', sentence: 'They can run.', sentenceZh: '他们会跑。' },
  { w: 'we', zh: '我们', sentence: 'We are six.', sentenceZh: '我们六岁。' },
  { w: 'she', zh: '她', sentence: 'She is my sister.', sentenceZh: '她是我的姐姐。' },
  { w: 'he', zh: '他', sentence: 'He is my dad.', sentenceZh: '他是我爸爸。' },
  { w: 'my', zh: '我的', sentence: 'This is my book.', sentenceZh: '这是我的书。' },
  { w: 'your', zh: '你的', sentence: 'Is this your hat?', sentenceZh: '这是你的帽子吗？' },
  { w: 'come', zh: '来', sentence: 'Come with me.', sentenceZh: '跟我来。' },
  { w: 'some', zh: '一些', sentence: 'I want some milk.', sentenceZh: '我想要一些牛奶。' },
  { w: 'what', zh: '什么', sentence: 'What is this?', sentenceZh: '这是什么？' },
  { w: 'where', zh: '哪里', sentence: 'Where is my bag?', sentenceZh: '我的书包在哪里？' },
  { w: 'there', zh: '那里', sentence: 'Look over there.', sentenceZh: '看那边。' },
  { w: 'one', zh: '一', sentence: 'I have one cat.', sentenceZh: '我有一只猫。' },
  { w: 'two', zh: '二', sentence: 'Two dogs run.', sentenceZh: '两只狗在跑。' },
  { w: 'do', zh: '做', sentence: 'What do you do?', sentenceZh: '你在做什么？' },
  { w: 'does', zh: '做（第三人称）', sentence: 'She does her work.', sentenceZh: '她做她的功课。' },
  { w: 'put', zh: '放', sentence: 'Put it here.', sentenceZh: '把它放在这里。' },
  { w: 'look', zh: '看', sentence: 'Look at me.', sentenceZh: '看我。' },
  { w: 'good', zh: '好的', sentence: 'You are good.', sentenceZh: '你做得很好。' },
  { w: 'very', zh: '非常', sentence: 'It is very hot.', sentenceZh: '天很热。' },
  { w: 'again', zh: '再一次', sentence: 'Say it again.', sentenceZh: '再说一遍。' },
  { w: 'because', zh: '因为', sentence: 'I smile because I am happy.', sentenceZh: '我笑因为我开心。' },
];
