import type { AppState, UiLang, LearningTrack } from '@/types';

/**
 * 轻量强类型中英词典（零第三方依赖，保持 PWA 体积轻量）。
 *
 * 翻译范围：外壳（导航、登录、首页关键卡片、我的/家长端设置、养成外壳页标题与按钮）。
 * 不翻译：国内二年级题库正文、孩子自定义的宠物名/奖励名。
 *
 * zh 为唯一 key 来源；en 用 Record<I18nKey, string> 静态约束，
 * 漏翻或多翻都会在 typecheck 阶段直接报错。
 */
export const zh = {
  // ── 品牌 / 轨道 ──
  'brand.name': '小星星学习岛',
  'fallback.loading': '正在打开模块…',
  'loading.title': '星宝正在准备今天的题目...',
  'loading.sub': '小星星学习岛加载中',
  'loading.error': '加载出错',
  'loading.retry': '重新输入家庭码',
  'conflict.banner': '云端有更新的数据，已自动同步为最新版本',

  // ── 护眼弹窗 ──
  'eye.title': '护眼休息时间到啦',
  'eye.desc': '已经连续学习 20 分钟了，先看看远处绿色植物 20 秒、眨眨眼睛喝口水，休息一下再回来吧！',
  'eye.more': '再学 5 分钟',
  'eye.rest': '去休息一下',

  // ── 导航 ──
  'nav.home': '首页',
  'nav.literacy': '识字',
  'nav.reading': '阅读',
  'nav.english': '英语',
  'nav.math': '数学',
  'nav.garden': '花园',
  'nav.pethospital': '宠物',
  'nav.shop': '商城',
  'nav.rewards': '奖励',
  'nav.bank': '金库',
  'nav.talent': '天赋',
  'nav.journal': '演播厅',
  'nav.profile': '我的',
  'mnav.home': '首页',
  'mnav.literacy': '闯关',
  'mnav.island': '岛屿',
  'mnav.journal': '演播厅',
  'mnav.profile': '我的',

  // ── 登录 / 注册 ──
  'auth.bubble': '嗨！我是星宝，登录家长账号开启专属学习岛吧！',
  'auth.title': '小星星学习岛',
  'auth.tag1': '小学低年级适用',
  'auth.tag2': '每天 20 分钟护眼',
  'auth.tag3': '记错题 · 不刷题海',
  'auth.pickChild': '选择要进入的孩子档案',
  'auth.enter': '进入 →',
  'auth.guest': '免注册直接免费试玩',
  'auth.loginTab': '家长登录',
  'auth.signupTab': '新家庭注册',
  'auth.emailPh': '家长邮箱（用于跨设备同步与数据隔离）',
  'auth.pwPh': '密码（至少 6 位）',
  'auth.childPh': '孩子昵称（如：小星星）',
  'auth.howFound': '从哪知道小星星？（选填）',
  'auth.processing': '处理中...',
  'auth.loginBtn': '登录并同步孩子进度',
  'auth.signupBtn': '注册并创建专属学习岛',
  'auth.legal': '每个家长账号数据完全隔离，最多支持 3 个孩子档案 · 零广告无第三方追踪 ·',
  'auth.privacy': '隐私政策 / Privacy Policy',
  'auth.errEmail': '请输入有效邮箱和至少 6 位密码',
  'auth.errLogin': '登录失败，请检查邮箱或密码',
  'auth.errInit': '初始化孩子档案失败',
  'auth.errSignup': '注册失败',
  'auth.confirmEmail': '请前往邮箱确认后登录',

  // ── 首页 ──
  'home.day': '第 {n} 天',
  'home.parentReport': '家长报告',
  'home.guestMode': '游客试玩模式 · 仅存本机',
  'home.familyCode': '家庭码: {code}',
  'home.cloudOff': '云端未同步 · 数据只存本机',
  'home.walletBank': '手头 {a} · 银行 {b}',
  'home.guestTip1': '🎉 星宝已经记住你的 {n} 颗星星啦！绑定家长邮箱，换手机/iPad 也不会丢',
  'home.guestTip2': '🌱 正在免注册体验（仅存本机）· 随时绑定家长邮箱保存进度',
  'home.bindEmail': '绑定邮箱保存',
  'home.agentName': '星宝个人伴学 Agent',
  'home.tour': '新手引导',
  'home.listen': '听星宝安排',
  'home.todayDone': '今日通关 {n}/3',
  'home.mastered': '已掌握 {n} 题',
  'home.toReview': '待巩固 {n} 题',
  'home.learnedToday': '今日已学 {n} 题',
  'home.eyeAlert': '护眼提醒：达标即可休息',
  'home.weekDays': '本周 {a}/{b} 天{done} · 休息护盾余 {r} 枚',
  'home.weekGoalMet': '已达标',
  'home.threeTitle': '今天的三格闯关',
  'home.threeSub': '做完三格拿满每日奖励',
  'home.slot1': '① 拿手开局',
  'home.slot2': '② 精准巩固',
  'home.slot3': '③ 自由自选',
  'home.done': '完成',
  'home.qCount': '{n} 题',
  'home.didCount': '做了 {n} 题',
  'home.leftCount': '还差 {n} 题',
  'home.pick': '你挑',
  'home.pickOne': '{n} 选 1',
  'home.selfDecide': '自己决定',
  'home.tapIn': '点进去',
  'home.doSubject': '做 {s}',
  'home.allDoneBtn': '今天通关了 🎉 点这里再放一次礼花',
  'home.thinkTitle': '想一想 · 没有标准答案',
  'home.thinkLeft': '本周还有 {n} 道，一道 {s}⭐',
  'home.thinkDone': '本周两道都交了（已赚 {a} / {b}⭐），下周再来',
  'home.goThink': '去想想 →',
  'home.lookThink': '看看 →',
  'home.todayStats': '今日学习战绩',
  'home.noStats': '今天还没有答题哦，点上面三格开始热身吧！',
  'home.statRight': '答对',
  'home.statWrong': '答错',
  'home.statEarn': '得星',
  'home.statLose': '扣星',
  'home.trialBadge': '试点 · 题库即将上线',
  'home.trialTitle': '试点轨道准备中',
  'home.trialDesc': '对应专项题库包即将上线，现在可以先体验养猫、小金库、演播厅与通用练习。',
  'home.trialBtn': '去「我的」切换轨道',

  // ── 科目 / 快捷入口 ──
  'subj.literacy': '识字逻辑',
  'subj.reading': '阅读科学',
  'subj.english': '英语跟读',
  'subj.math': '数学闯关',
  'quick.garden': '花园',
  'quick.pet': '宠物',
  'quick.shop': '商城',
  'quick.rewards': '奖励',
  'quick.bank': '小金库',
  'quick.talent': '天赋',
  'quick.journal': '周记',

  // ── 我的 ──
  'profile.title': '我的档案',
  'profile.subtitle': '成长勋章 · 贴纸收藏 · 家长入口',
  'profile.familyCode': '家庭码: {code}',
  'profile.wallet': '手上 ⭐{a} · 存钱罐 ⭐{b}',
  'profile.statCorrect': '累计答对',
  'profile.statStars': '手上星星',
  'profile.statBank': '存钱罐',
  'profile.statJournals': '周记篇数',
  'profile.installTitle': '安装到平板桌面',
  'profile.installed': '已安装 ✓',
  'profile.installBtn': '安装到桌面',
  'profile.installTip': 'iPhone / iPad Safari：点底部「分享」→「添加到主屏幕」；Android / 电脑浏览器：点右上角菜单 →「添加到桌面 / 安装应用」',
  'profile.stickers': '我的贴纸册',
  'profile.unlockInShop': '去商城解锁',
  'profile.sound': '答题音效',
  'profile.muted': '已静音',
  'profile.soundOn': '已开启',
  'profile.parentMode': '家长模式',
  'profile.syncNow': '立即同步云端',
  'profile.syncMeta': '家庭码 {code} · 云端版本 rev {rev}',
  'profile.backup': '数据备份 / 恢复',
  'profile.switchFamily': '切换家庭账号',
  'profile.privacy': '隐私政策 / Privacy Policy',
  'profile.parentVerify': '家长验证',
  'profile.backupTitle': '数据备份',
  'profile.backupDesc': '换设备、换网址或重装前，先导出一份 JSON 存好；换好之后再导入回来。导入会自动补齐品种和 ID 字段，并写入云端。',
  'profile.export': '导出当前数据',
  'profile.importDivider': '—— 以下为导入 ——',
  'profile.chooseFile': '选择 JSON 文件',
  'profile.pastePh': '或粘贴 JSON 内容...',
  'profile.confirmImport': '确认导入',
  'profile.stickerPreview': '贴纸预览',
  'profile.longPress': '长按图片可保存',
  'profile.pinMath': '家长口算验证：',
  'profile.pinAnswerPh': '请输入答案',
  'profile.pinWrong': '计算不对哦，请再试一次',
  'profile.pinEnter': '确认进入家长中心',
  'profile.pinBack': '返回 4 位密码键盘',
  'profile.pinFail': '验证失败，请重试',
  'profile.pinForgot': '忘记 4 位密码？改用家长口算验证 →',
  'profile.importOk': '导入成功！旧数据已写入云端',
  'profile.importFail': '导入失败，请刷新后重试',
  'profile.importJsonErr': 'JSON 格式错误，请检查',
  'profile.exportOk': '已导出，请妥善保存该文件',
  'profile.exportFail': '导出失败',

  // ── 语言与轨道设置 ──
  'settings.langTitle': '界面语言 / Language',
  'settings.langDesc': '一键切换，实时生效，无需刷新',
  'settings.langZh': '中文',
  'settings.langEn': 'English',
  'settings.trackTitle': '学习轨道 / Learning Track',
  'settings.trackDesc': '选择孩子当前的学习路线，切换后立即同步到云端',
  'settings.trackCurrent': '当前轨道',

  // ── 家长中心 ──
  'parent.title': '家长中心',
  'parent.subtitle': '学习概况 · 语音批改 · 备份管理',
  'parent.exit': '退出',
  'parent.tabReport': '周报',
  'parent.tabOverview': '概览',
  'parent.tabVoice': '语音',
  'parent.tabBackups': '备份',
  'parent.tabSettings': '账号',
  'parent.reportTitle': '星宝家长 AI 副驾驶诊断',
  'parent.copyShare': '复制本周战报分享',
  'parent.copiedShare': '已复制成长战报',
  'parent.overviewTitle': '孩子学习概况',
  'parent.totalCorrect': '累计答对',
  'parent.totalWrong': '累计答错',
  'parent.currentStars': '当前星星',
  'parent.savedStars': '储蓄星星',
  'parent.voiceTitle': '录音批改',
  'parent.voiceGood': '好 (+{n}⭐)',
  'parent.voiceNeedsWork': '需再练',
  'parent.backupsTitle': '每日自动快照',
  'parent.backupsEmpty': '还没有备份记录',
  'parent.rollback': '回滚',
  'parent.rollbackConfirmTitle': '确认回滚',
  'parent.rollbackConfirmBody': '确定要回滚吗？',
  'parent.cancel': '取消',
  'parent.confirmRollback': '确认回滚',
  'parent.settingsAccount': '家长账号与多孩档案隔离',
  'parent.currentCode': '当前码：{code}',
  'parent.childName': '孩子姓名',
  'parent.avatar': '头像',
  'parent.starFix': '星星余额修正',
  'parent.save': '保存',
  'parent.saved': '已保存',
  'parent.privacyTitle': '隐私与数据安全',
  'parent.privacy1': '• 零广告、零第三方行为追踪，不向第三方出售数据',
  'parent.privacy2': '• 家长后台采用口算家长门保护，防止低龄儿童误改设置',
  'parent.privacy3': '• 家庭数据独立隔离，支持每日备份与手动 JSON 导出',
  'parent.privacy4': '• 如需彻底删除账号与儿童学习记录，请查阅隐私政策或联系 crissqian@icloud.com',
  'parent.signOut': '退出当前家长账号',
  'parent.addChild': '添加',
  'parent.familyModeTip': '当前以家庭码模式运行（{code}）。如需跨设备隔离同步与多孩管理，可退出后使用「家长邮箱」注册登录并认领此家庭码。',
  'parent.rewardsTitle': '自定义现实奖励',
  'parent.rewardsDesc': '按自己家庭的规则增删改奖励和所需星星，改完立即同步到孩子端「奖励」页（不影响孩子已有余额）。',
  'parent.rewardsAddTitle': '新增一条奖励',
  'parent.rewardsNamePlaceholder': '例如：周末晚睡半小时 / 买一本漫画书',
  'parent.rewardsCostPlaceholder': '星星数',
  'parent.rewardsAddBtn': '添加奖励',
  'parent.rewardsResetBtn': '恢复默认 6 项',
  'parent.rewardsEmpty': '当前还没有现实奖励，先在下方添加一条吧。',
  'parent.rewardsEdit': '编辑',
  'parent.rewardsDelete': '删除',
  'parent.rewardsSavedMsg': '奖励表已更新并同步',
  'parent.bankTitle': '分年级自建题库（AI 一键导题）',
  'parent.bankDesc': '默认内置二年级题库。其他年级家长可复制下方指令发给豆包/Kimi，拍孩子课本或错题本生成 JSON，粘贴或上传即可导入。',
  'parent.bankCopyPrompt': '复制 AI 出题指令',
  'parent.bankCopiedPrompt': '已复制出题指令',
  'parent.bankModeMerge': '追加置顶（保留默认题库）',
  'parent.bankModeReplace': '覆盖对应科目（其余保留默认）',
  'parent.bankImportBtn': '校验并导入题库',
  'parent.bankClearBtn': '清除自建题库',
  'parent.bankExportBtn': '导出 JSON',
  'parent.bankUploadBtn': '选择 JSON 文件',
  'parent.bankActiveBadge': '已启用自建题库',

  // ── 宠物小屋 ──
  'pet.title': '宠物小屋',
  'pet.subtitle': '喂食洗澡 · 换装打扮 · 细心照料',
  'pet.feed': '喂食',
  'pet.water': '喂水',
  'pet.bath': '洗澡',
  'pet.vet': '带它去看病',
  'pet.bag': '背包物品',
  'pet.bagFood': '食物/饮水',
  'pet.bagMed': '药品/体检',
  'pet.bagToy': '玩具',
  'pet.dressUp': '配饰打扮',
  'pet.slotHat': '帽子',
  'pet.slotClothes': '衣服',
  'pet.slotItem': '配饰',
  'pet.none': '不戴',
  'pet.buyAcc': '去商城购买配饰',
  'pet.breedRagdoll': '布偶猫',
  'pet.breedBritish': '英国短毛蓝猫',
  'pet.sick': '{name}生病了！原因：{reason}',
  'pet.needTreat': '需要治疗',
  'pet.barFull': '饱足度',
  'pet.barWater': '水分',
  'pet.barHealth': '健康',
  'pet.barHappy': '快乐',
  'pet.barClean': '清洁',
  'pet.noItem': '背包里没有这个物品',
  'pet.used': '{name} 已使用！',
  'pet.fed': '喂了一点食物 −{n}⭐',
  'pet.notEnoughStars': '星星不够啦，还差 {n} 颗',
  'pet.watered': '喝了一点水 −{n}⭐',
  'pet.bathed': '洗了个澡，干净多了 −{n}⭐',
  'pet.vetDone': '带去看病了，花了 {n}⭐',
  'pet.vetShort': '星星不够看医生，还差 {n} 颗',

  // ── 花园 ──
  'garden.title': '星星花园',
  'garden.subtitle': '播种耐心 · 定时收获副业星星',
  'garden.ready': '成熟',
  'garden.seedBag': '种子袋',
  'garden.tip': '选种子，点空格种下；成熟后点击收获星星！最短要 {h} 小时才成熟，一天只能收一茬。花园、周记、利息加起来，一周最多 {cap} 颗。',
  'garden.pickSeedFirst': '先选一个种子吧',
  'garden.noStars': '星星不够啦',
  'garden.planted': '种下了{name}！',
  'garden.plantedQuota': '种下了{name}！不过这周副业星赚满了，收成会等到下周',
  'garden.harvested': '收获{name}！+{n}⭐',
  'garden.harvestedQuota': '收获{name}！这周的副业星星已经赚满，下周再来',

  // ── 商城 ──
  'shop.title': '星星商城',
  'shop.subtitle': '给猫咪挑粮食、玩具与可爱贴纸',
  'shop.catAll': '全部',
  'shop.catFood': '食物',
  'shop.catDrink': '饮水',
  'shop.catMedicine': '药品',
  'shop.catCheckup': '体检',
  'shop.catToy': '玩具',
  'shop.catAccessory': '配饰',
  'shop.buy': '购买',
  'shop.notEnough': '星星不够',
  'shop.stickerPacks': '猫咪贴纸包',
  'shop.owned': '已获得',
  'shop.unlock': '解锁',
  'shop.confirmBuy': '确认购买',
  'shop.confirmBuyBtn': '确认购买 ({s})',
  'shop.enough': '够了',
  'shop.bought': '购买成功！',
  'shop.inBag': '已放入背包',
  'shop.ok': '好的',
  'shop.stickerOk': '解锁成功！贴纸已加入收藏',
  'shop.stickerNoStars': '星星余额不足',

  // ── 奖励 ──
  'rewards.title': '奖励兑换',
  'rewards.subtitle': '攒够星星，兑换你的心愿清单',
  'rewards.learnLabel': '学习星星（本周收入）',
  'rewards.sideLabel': '副业星星（周记 / 花园 / 利息）',
  'rewards.canEarn': '还可赚 {n} 颗',
  'rewards.maxed': '本周已赚满',
  'rewards.noSide': '本周还没有副业收入',
  'rewards.redeem': '兑换',
  'rewards.gap': '还差 {n} ⭐',
  'rewards.recent': '最近兑换',

  // ── 小金库 ──
  'bank.title': '星星小金库',
  'bank.subtitle': '活期随存随取 · 定期攒出小利息',
  'bank.checking': '活期储蓄',
  'bank.checkingSub': '随存随取',
  'bank.fixed': '定期储蓄',
  'bank.fixedSub': '利率 {r}% · 已存 {d} 天',
  'bank.starUnit': '⭐ 星星',
  'bank.deposit': '存入',
  'bank.withdraw': '取出',
  'bank.depositTitle': '存入星星',
  'bank.withdrawTitle': '取出星星',
  'bank.available': '可用：{n} ⭐',
  'bank.amountPh': '输入星星数量',
  'bank.confirmDeposit': '确认存入',
  'bank.confirmWithdraw': '确认取出',
  'bank.tipsTitle': '学习理财小知识',
  'bank.tip1': '• 活期储蓄：随时可以存取，方便灵活',
  'bank.tip2': '• 定期储蓄：存得越久，利息越多',
  'bank.tip3': '• 把暂时不用的星星存起来，越攒越多！',

  // ── 天赋 ──
  'talent.title': '天赋雷达',
  'talent.subtitle': '发现你的闪光优势与成长方向',
  'talent.assessment': '天赋测评',
  'talent.assessmentDesc': '回答 8 个小问题，发现自己的天赋所在！',
  'talent.start': '开始测评',
  'talent.profile': '你的天赋画像',
  'talent.top': '最强天赋：{name} ({score}分)',
  'talent.save': '保存结果',
  'talent.redo': '重新测评',
  'talent.dim.language': '语文',
  'talent.dim.math': '数学',
  'talent.dim.english': '英语',
  'talent.dim.memory': '记忆',
  'talent.dim.logic': '逻辑',
  'talent.dim.creativity': '创意',
  'talent.dim.music': '音乐',
  'talent.dim.sports': '运动',

  // ── 第 2 轮补齐：勋章墙 ──
  'badge.title': '荣誉勋章墙',
  'badge.unlocked': '已解锁 {a} / {b}',
  'badge.earned': '已获得',

  // ── 第 2 轮补齐：小金库定期说明 ──
  'bank.interestEvery': '每 {d} 天结一次息：+{n} ⭐',
  'bank.interestQuotaPending': '利息已经算好了，等下周额度释放就到账（一分不会丢）',
  'bank.interestToday': '今天就会结息，下次打开小金库就能看到',
  'bank.interestInDays': '还有 {n} 天结息',
  'bank.interestReal': '到期那天，利息会真的加到你的星星里（不是只改数字）',
  'bank.addMidway': '中途再存：不用重新等，从第一次存的那天算',
  'bank.withdrawAll': '全部取出再存：要重新计时（真银行也是这样）',

  // ── 第 2 轮补齐：奖励页 ──
  'rewards.rule1': '一周最多赚 {total} 颗',
  'rewards.rule2': '（学习 {learn} + 副业 {side} + 家长 {parent}，平常大约能拿 400 颗）；两只猫咪一周大约要花 {pet} 颗，加上看病、买衣服、零食，一周花出去 150–200 颗才算正常。',
  'rewards.rule3': '学习赚的是「收入」，账户里的是「存款」，',
  'rewards.rule4': '存款够就能换',
  'rewards.rule5': '。',
  'rewards.source.journal': '写周记',
  'rewards.source.garden': '花园收成',
  'rewards.source.interest': '存款利息',
  'rewards.source.parent': '家长奖励',

  // ── 第 2 轮补齐：商城效果标签 ──
  'shop.eff.hunger': '饥饿',
  'shop.eff.thirst': '口渴',
  'shop.eff.health': '健康',
  'shop.eff.happy': '心情',
  'shop.eff.clean': '清洁',

  // ── 第 2 轮补齐：花园生长时长 / 小小设计师 ──
  'garden.hours': '{h} 小时',
  'garden.days': '{d} 天',
  'garden.designBadge': '本周小小设计师 · 审美灵感',
  'garden.designTheme': '主题：{title}',
  'garden.designNote': '本周审美手记：',
  'garden.designPh': '写一句你的配色灵感或画面感受（≥6 字）…',
  'garden.designSubmit': '提交我的设计灵感（+6⭐）',
  'garden.designShort': '至少写 6 个字说说你的配色或设计灵感哦',
  'garden.designRecorded': '审美灵感已记录！+{n}⭐',
  'garden.designRecordedQuota': '设计灵感已记录！（本周副业星已满）',
  'garden.designRecordedPlain': '设计灵感已记录！',

  // ── 第 2 轮补齐：首页科目名 / 宠物状态 / 周节奏提示 ──
  'grid.chinese': '识字',
  'grid.reading': '阅读',
  'grid.english': '英语',
  'grid.math': '数学',
  'mood.happy': '开心',
  'mood.hungry': '有点饿',
  'mood.sick': '不太舒服',
  'mood.dirty': '有点脏',
  'mood.idle': '呆呆的',
  'pettag.sick': '生病了',
  'pettag.hungry': '饿了',
  'pettag.full': '吃饱了',
  'pettag.thirsty': '渴了',
  'pettag.unhappy': '不开心',
  'pettag.dirty': '该洗澡了',
  'pettag.needClothes': '该添衣服了',
  'pettag.healthy': '健康',
  'home.parentReportTip': '查看家长学习报告与设置',
  'home.tourTip': '查看 30 秒新手引导',
  'home.listenTip': '语音播报今日伴学计划',
  'home.dayTipActive': '周{l}：已打卡',
  'home.dayTipShield': '周{l}：温和休息护盾保护',
  'home.dayTipToday': '今天（周{l}）',
  'home.dayTip': '周{l}',

  // ── 第 2 轮补齐：演播厅外壳 + 语音转写语言 ──
  'journal.title': '星光演播厅',
  'journal.subtitle': '每天 3 分钟 · 像 Alpha School 一样练出自信表达力',
  'journal.stage.news.name': '小岛新闻台',
  'journal.stage.news.short': '小主播',
  'journal.stage.news.tagline': '60 秒播报新鲜事 · 练观察与开场',
  'journal.stage.pitch.name': '小老板路演',
  'journal.stage.pitch.short': '小老板',
  'journal.stage.pitch.tagline': '3 句话说服听众 · 练说服与财商',
  'journal.stage.story.name': '故事大导演',
  'journal.stage.story.short': '小导演',
  'journal.stage.story.tagline': '抽 3 张卡编故事 · 练想象与画面感',
  'journal.stage.debate.name': '小小辩论官',
  'journal.stage.debate.short': '辩论官',
  'journal.stage.debate.tagline': '亮观点摆理由 · 练逻辑与思辨',
  'journal.voiceLangLabel': '语音转写语言',
  'journal.voiceLangZh': '普通话',
  'journal.voiceLangEn': 'English',
  'journal.voiceLangNote': '说中文选普通话、说英文选 English（纯前端实时转写，不是中英翻译）',
  'journal.changePrompt': '换个通告',
  'journal.enterStudio': '进演播厅开播',
  'journal.listenPrompt': '听通告',
  'journal.stop': '停止',
  'journal.archive': '📻 我的电台档案（{n} 期）',
  'journal.archiveHint': '带小喇叭的都能回听原声',
  'journal.empty': '还没有录过节目，点上方「进演播厅开播」录制你的第 1 期吧！',
  'journal.growthTag': '成长周记',
  'journal.edit': '编辑',
  'journal.confirmDelete': '确定删除这期节目（{name}）吗？',
  'journal.stopPlay': '停止播放',
  'journal.replay': '回听原声 ({s}s)',
  'journal.collapse': '收起',
  'journal.published': '演播成功！{h}',
  'journal.celQuota': ' 本次评 {n}⭐（本周副业星已赚满）',
  'journal.celEarned': ' 到账 +{n}⭐！',
  'journal.celUpdated': ' 节目已更新！',
  'journal.backLobby': '← 返回演播厅大厅',
  'journal.todayPrompt': '🎬 今日通告主题',
  'journal.stopRead': '停止朗读',
  'journal.hearStar': '听星宝念',
  'journal.onAir': 'ON AIR 直播录音中 · {s}s / 60s',
  'journal.audience': '星光演播厅 · 观众席',
  'journal.leftSec': '还剩 {s}s',
  'journal.director': '星宝导演',
  'journal.audGold': '🏆 亮起金话筒啦！台下掌声雷动！',
  'journal.audGood': '👏 讲得真顺畅！团团和蓝蓝听入迷啦～',
  'journal.audListen': '👂 竖起小耳朵认真听你开播中…',
  'journal.audDone': '🎉 刚才播报了 {s} 秒！点下方可以试听哦',
  'journal.audReady': '🎙️ 观众已就座！点红色麦克风直接开口说吧',
  'journal.cueTitle': '✨ 3 步发光提词卡（照着说，点卡片可填入开头句）',
  'journal.unsupportedMic': '当前浏览器暂不支持麦克风，请用平板/手机主流浏览器打开，或直接点上面提词卡打字完成通告。',
  'journal.stopBroadcast': '结束播报并生成录音（已说 {s} 秒）',
  'journal.voiceOnly': '🎙️ 纯录音模式稳定录制中（已满 8 秒即可直接发布，爸妈能听到你的原声）',
  'journal.startAgain': '🎙️ 重新开播（覆盖刚才的录音）',
  'journal.startBroadcast': '🎙️ 一键开播（同步录音 + 实时字幕）',
  'journal.clipReady': '录音已就绪（{s} 秒）',
  'journal.clipHint': '发布后可随时回听，爸妈在家长端也能听见！',
  'journal.clear': '清除',
  'journal.liveCaption': '🎤 实时字幕：{text}',
  'journal.scriptTitle': '📝 我的播报文稿（说完自动填入，也可自己改）',
  'journal.stopDictate': '⏹ 停止补充',
  'journal.startDictate': '🗣️ 补充语音转文字',
  'journal.scriptPh': '点上方红色「一键开播」直接说出来，或者点提词卡拼出你的节目稿吧～',
  'journal.charOk': '✅ 录音 {s} 秒达标 · 文稿 {c} 字',
  'journal.charHint': '文稿 {c} / {min} 字（或录音满 8 秒）',
  'journal.sideLeft': '本周副业星余量 {n}⭐',
  'journal.moodLabel': '今日主播心情：',
  'journal.estStars': '预计 +{n}⭐',
  'journal.updateBtn': '更新本期节目',
  'journal.publishBtn': '🎉 发布本期节目并领表达徽章',
  'journal.footNote': '每天可发布 1 次领星（按表达表现发 1–{max}⭐，本周副业池上限 100⭐）。妈妈可以在家长端回听你的录音并给你点赞！',
  'journal.errMic': '麦克风权限未开启，请点浏览器地址栏允许麦克风后再开播～',
  'journal.errUnsupported': '当前浏览器不支持录音和语音识别，可以直接点下方提词卡或打字完成通告～',
  'journal.errNoStt': '当前浏览器不支持语音转文字，可以直接录音或点提词卡输入',
  'journal.errStopFirst': '先点「结束播报」停下麦克风，再发布节目哦～',
  'journal.errEmpty': '点上面红色麦克风开口播报至少 8 秒，或者写满 30 字就可以发布啦！',
  'journal.errTooShortAudio': '刚才录了 {s} 秒，再多说几句满 8 秒，或者补写到 {min} 字就能发布啦～',
  'journal.errTooShortText': '还差 {n} 个字（或者直接开口录音满 8 秒也能发布！）',
  'journal.errAlready': '今天已经在演播厅拿过一次星星啦，明天再来录新节目吧～',
  'journal.errPlay': '这段录音暂时无法播放，请换个浏览器试试',
  'journal.errAutoplay': '浏览器阻止了自动播放，请再点一次播放按钮',
  'journal.toastDeleted': '节目已删除，同时退回了 {n}⭐',
} as const;

export type I18nKey = keyof typeof zh;

export const en: Record<I18nKey, string> = {
  'brand.name': 'Little Star Island',
  'fallback.loading': 'Opening module…',
  'loading.title': "Star is getting today's questions ready...",
  'loading.sub': 'Little Star Island is loading',
  'loading.error': 'Failed to load',
  'loading.retry': 'Re-enter family code',
  'conflict.banner': 'Newer data was found in the cloud — synced to the latest version',

  'eye.title': 'Time for an eye break',
  'eye.desc': "You've been learning for 20 minutes straight. Look at something green 20 feet away for 20 seconds, blink a few times and take a sip of water, then come back!",
  'eye.more': '5 more minutes',
  'eye.rest': 'Take a break',

  'nav.home': 'Home',
  'nav.literacy': 'Literacy',
  'nav.reading': 'Reading',
  'nav.english': 'English',
  'nav.math': 'Math',
  'nav.garden': 'Garden',
  'nav.pethospital': 'Pets',
  'nav.shop': 'Shop',
  'nav.rewards': 'Rewards',
  'nav.bank': 'Bank',
  'nav.talent': 'Talents',
  'nav.journal': 'Studio',
  'nav.profile': 'Me',
  'mnav.home': 'Home',
  'mnav.literacy': 'Learn',
  'mnav.island': 'Island',
  'mnav.journal': 'Studio',
  'mnav.profile': 'Me',

  'auth.bubble': "Hi! I'm Star. Sign in with a parent account to open your own learning island!",
  'auth.title': 'Little Star Island',
  'auth.tag1': 'For lower primary grades',
  'auth.tag2': '20-minute eye-care routine',
  'auth.tag3': 'Learn from mistakes · no endless drills',
  'auth.pickChild': 'Choose a child profile',
  'auth.enter': 'Enter →',
  'auth.guest': 'Try free without signing up',
  'auth.loginTab': 'Parent sign in',
  'auth.signupTab': 'New family',
  'auth.emailPh': 'Parent email (for cross-device sync and data isolation)',
  'auth.pwPh': 'Password (at least 6 characters)',
  'auth.childPh': "Child's nickname (e.g. Little Star)",
  'auth.howFound': 'How did you hear about us? (optional)',
  'auth.processing': 'Processing...',
  'auth.loginBtn': 'Sign in & sync progress',
  'auth.signupBtn': 'Sign up & create your island',
  'auth.legal': 'Each parent account is fully isolated, up to 3 child profiles · No ads, no third-party tracking ·',
  'auth.privacy': 'Privacy Policy',
  'auth.errEmail': 'Please enter a valid email and a password of at least 6 characters',
  'auth.errLogin': 'Sign in failed. Please check your email or password',
  'auth.errInit': 'Failed to create the child profile',
  'auth.errSignup': 'Sign up failed',
  'auth.confirmEmail': 'Please confirm your email, then sign in',

  'home.day': 'Day {n}',
  'home.parentReport': 'Parent report',
  'home.guestMode': 'Guest mode · saved on this device only',
  'home.familyCode': 'Family code: {code}',
  'home.cloudOff': 'Not synced to cloud · saved on this device only',
  'home.walletBank': 'Wallet {a} · Bank {b}',
  'home.guestTip1': '🎉 Star remembers all {n} of your stars! Link a parent email so you never lose them when switching devices.',
  'home.guestTip2': '🌱 Trying without an account (saved on this device only) · Link a parent email anytime to save progress',
  'home.bindEmail': 'Save with email',
  'home.agentName': "Star's personal learning buddy",
  'home.tour': 'Quick tour',
  'home.listen': 'Listen to the plan',
  'home.todayDone': 'Today {n}/3',
  'home.mastered': '{n} mastered',
  'home.toReview': '{n} to review',
  'home.learnedToday': '{n} learned today',
  'home.eyeAlert': 'Eye-care reminder: you can rest once done',
  'home.weekDays': 'This week {a}/{b} days{done} · {r} rest shields left',
  'home.weekGoalMet': ' · goal met',
  'home.threeTitle': "Today's three missions",
  'home.threeSub': 'Finish all three to earn the daily bonus',
  'home.slot1': '① Warm up',
  'home.slot2': '② Strengthen',
  'home.slot3': '③ Your pick',
  'home.done': 'Done',
  'home.qCount': '{n} Qs',
  'home.didCount': '{n} done',
  'home.leftCount': '{n} to go',
  'home.pick': 'Pick',
  'home.pickOne': '{n} options',
  'home.selfDecide': 'Your choice',
  'home.tapIn': 'Tap to open',
  'home.doSubject': 'Do {s}',
  'home.allDoneBtn': 'All done today 🎉 Tap to replay the celebration',
  'home.thinkTitle': 'Think it through · No single right answer',
  'home.thinkLeft': '{n} left this week · {s}⭐ each',
  'home.thinkDone': 'Both done this week ({a}/{b}⭐) · See you next week',
  'home.goThink': 'Think →',
  'home.lookThink': 'View →',
  'home.todayStats': "Today's learning record",
  'home.noStats': 'No answers yet today — tap a mission above to warm up!',
  'home.statRight': 'Correct',
  'home.statWrong': 'Wrong',
  'home.statEarn': 'Earned',
  'home.statLose': 'Lost',
  'home.trialBadge': 'Pilot · question bank coming soon',
  'home.trialTitle': 'Pilot track in preparation',
  'home.trialDesc': 'The dedicated question bank for this track is coming soon. For now you can explore the pets, piggy bank, studio and general practice.',
  'home.trialBtn': 'Switch track in "Me"',

  'subj.literacy': 'Literacy',
  'subj.reading': 'Reading',
  'subj.english': 'English',
  'subj.math': 'Math',
  'quick.garden': 'Garden',
  'quick.pet': 'Pets',
  'quick.shop': 'Shop',
  'quick.rewards': 'Rewards',
  'quick.bank': 'Piggy bank',
  'quick.talent': 'Talents',
  'quick.journal': 'Journal',

  'profile.title': 'My Profile',
  'profile.subtitle': 'Badges · Stickers · Parent entry',
  'profile.familyCode': 'Family code: {code}',
  'profile.wallet': 'Wallet ⭐{a} · Bank ⭐{b}',
  'profile.statCorrect': 'Total correct',
  'profile.statStars': 'Stars on hand',
  'profile.statBank': 'Piggy bank',
  'profile.statJournals': 'Journal entries',
  'profile.installTitle': 'Install to tablet home screen',
  'profile.installed': 'Installed ✓',
  'profile.installBtn': 'Install to home screen',
  'profile.installTip': 'iPhone / iPad Safari: tap Share → Add to Home Screen; Android / desktop browser: open the top-right menu → Add to Home Screen / Install app',
  'profile.stickers': 'My sticker album',
  'profile.unlockInShop': 'Unlock in the shop',
  'profile.sound': 'Answer sounds',
  'profile.muted': 'Muted',
  'profile.soundOn': 'On',
  'profile.parentMode': 'Parent mode',
  'profile.syncNow': 'Sync to cloud now',
  'profile.syncMeta': 'Family code {code} · Cloud rev {rev}',
  'profile.backup': 'Backup / Restore',
  'profile.switchFamily': 'Switch family account',
  'profile.privacy': 'Privacy Policy',
  'profile.parentVerify': 'Parent verification',
  'profile.backupTitle': 'Data backup',
  'profile.backupDesc': 'Before changing devices, URLs or reinstalling, export a JSON copy first; import it back afterwards. Import fills in missing fields and saves to the cloud.',
  'profile.export': 'Export current data',
  'profile.importDivider': '— Import below —',
  'profile.chooseFile': 'Choose JSON file',
  'profile.pastePh': 'Or paste JSON here...',
  'profile.confirmImport': 'Import',
  'profile.stickerPreview': 'Sticker preview',
  'profile.longPress': 'Long-press the image to save',
  'profile.pinMath': 'Parent check:',
  'profile.pinAnswerPh': 'Enter your answer',
  'profile.pinWrong': 'Not quite — please try again',
  'profile.pinEnter': 'Enter parent center',
  'profile.pinBack': 'Use 4-digit PIN instead',
  'profile.pinFail': 'Verification failed, please try again',
  'profile.pinForgot': 'Forgot the 4-digit PIN? Use the math check →',
  'profile.importOk': 'Imported! Old data has been saved to the cloud',
  'profile.importFail': 'Import failed, please refresh and try again',
  'profile.importJsonErr': 'Invalid JSON, please check',
  'profile.exportOk': 'Exported — keep the file safe',
  'profile.exportFail': 'Export failed',

  'settings.langTitle': 'Interface Language',
  'settings.langDesc': 'One tap to switch, takes effect immediately',
  'settings.langZh': '中文',
  'settings.langEn': 'English',
  'settings.trackTitle': 'Learning Track',
  'settings.trackDesc': "Choose your child's current learning path. Changes sync to the cloud immediately.",
  'settings.trackCurrent': 'Current track',

  'parent.title': 'Parent Center',
  'parent.subtitle': 'Overview · Voice review · Backups',
  'parent.exit': 'Exit',
  'parent.tabReport': 'Weekly',
  'parent.tabOverview': 'Overview',
  'parent.tabVoice': 'Voice',
  'parent.tabBackups': 'Backups',
  'parent.tabSettings': 'Account',
  'parent.reportTitle': "Star's Parent AI Co-pilot",
  'parent.copyShare': 'Copy weekly report',
  'parent.copiedShare': 'Report copied',
  'parent.overviewTitle': "Child's learning overview",
  'parent.totalCorrect': 'Total correct',
  'parent.totalWrong': 'Total wrong',
  'parent.currentStars': 'Current stars',
  'parent.savedStars': 'Saved stars',
  'parent.voiceTitle': 'Recording review',
  'parent.voiceGood': 'Good (+{n}⭐)',
  'parent.voiceNeedsWork': 'Needs practice',
  'parent.backupsTitle': 'Daily auto snapshots',
  'parent.backupsEmpty': 'No backups yet',
  'parent.rollback': 'Restore',
  'parent.rollbackConfirmTitle': 'Confirm restore',
  'parent.rollbackConfirmBody': 'Restore this backup?',
  'parent.cancel': 'Cancel',
  'parent.confirmRollback': 'Confirm restore',
  'parent.settingsAccount': 'Parent account & child profiles',
  'parent.currentCode': 'Current code: {code}',
  'parent.childName': "Child's name",
  'parent.avatar': 'Avatar',
  'parent.starFix': 'Adjust star balance',
  'parent.save': 'Save',
  'parent.saved': 'Saved',
  'parent.privacyTitle': 'Privacy & data safety',
  'parent.privacy1': '• No ads, no third-party tracking, and we never sell data',
  'parent.privacy2': '• Parent area is protected by a math parent gate so young children cannot change settings by accident',
  'parent.privacy3': '• Family data is isolated; daily backups and manual JSON export are supported',
  'parent.privacy4': '• To permanently delete the account and learning records, see the Privacy Policy or contact crissqian@icloud.com',
  'parent.signOut': 'Sign out of parent account',
  'parent.addChild': 'Add',
  'parent.familyModeTip': 'Running in family-code mode ({code}). For isolated cross-device sync and multiple child profiles, sign out and register with a parent email to claim this family code.',
  'parent.rewardsTitle': 'Custom real-world rewards',
  'parent.rewardsDesc': 'Add, edit, or remove rewards and star costs for your family. Syncs immediately to the child Rewards page without changing their star balance.',
  'parent.rewardsAddTitle': 'Add a new reward',
  'parent.rewardsNamePlaceholder': 'e.g. Stay up 30 min on weekend / New comic book',
  'parent.rewardsCostPlaceholder': 'Stars',
  'parent.rewardsAddBtn': 'Add reward',
  'parent.rewardsResetBtn': 'Reset 6 defaults',
  'parent.rewardsEmpty': 'No rewards yet. Add one below.',
  'parent.rewardsEdit': 'Edit',
  'parent.rewardsDelete': 'Delete',
  'parent.rewardsSavedMsg': 'Rewards updated & synced',
  'parent.bankTitle': 'Custom Grade Question Bank (AI Import)',
  'parent.bankDesc': 'Defaults to Grade 2. Parents of any grade can copy the AI prompt below, send a textbook/worksheet photo to Doubao/ChatGPT, and paste or upload the JSON here.',
  'parent.bankCopyPrompt': 'Copy AI prompt',
  'parent.bankCopiedPrompt': 'Prompt copied',
  'parent.bankModeMerge': 'Prepend (keep default bank)',
  'parent.bankModeReplace': 'Replace imported subjects',
  'parent.bankImportBtn': 'Validate & import',
  'parent.bankClearBtn': 'Clear custom bank',
  'parent.bankExportBtn': 'Export JSON',
  'parent.bankUploadBtn': 'Choose JSON file',
  'parent.bankActiveBadge': 'Custom bank active',

  'pet.title': 'Pet House',
  'pet.subtitle': 'Feed & bathe · Dress up · Gentle care',
  'pet.feed': 'Feed',
  'pet.water': 'Water',
  'pet.bath': 'Bathe',
  'pet.vet': 'Visit the vet',
  'pet.bag': 'Backpack items',
  'pet.bagFood': 'Food / Drink',
  'pet.bagMed': 'Medicine / Checkup',
  'pet.bagToy': 'Toys',
  'pet.dressUp': 'Accessories',
  'pet.slotHat': 'Hat',
  'pet.slotClothes': 'Clothes',
  'pet.slotItem': 'Accessory',
  'pet.none': 'None',
  'pet.buyAcc': 'Buy accessories in the shop',
  'pet.breedRagdoll': 'Ragdoll',
  'pet.breedBritish': 'British Shorthair',
  'pet.sick': '{name} is sick! Reason: {reason}',
  'pet.needTreat': 'needs treatment',
  'pet.barFull': 'Fullness',
  'pet.barWater': 'Hydration',
  'pet.barHealth': 'Health',
  'pet.barHappy': 'Happiness',
  'pet.barClean': 'Cleanliness',
  'pet.noItem': 'That item is not in your backpack',
  'pet.used': '{name} used!',
  'pet.fed': 'Fed a little food −{n}⭐',
  'pet.notEnoughStars': 'Not enough stars — {n} short',
  'pet.watered': 'Gave some water −{n}⭐',
  'pet.bathed': 'Bath time — much cleaner −{n}⭐',
  'pet.vetDone': 'Visited the vet — cost {n}⭐',
  'pet.vetShort': 'Not enough stars for the vet — {n} short',

  'garden.title': 'Star Garden',
  'garden.subtitle': 'Plant patiently · Harvest side-income stars',
  'garden.ready': 'Ripe',
  'garden.seedBag': 'Seed bag',
  'garden.tip': 'Pick a seed and tap an empty plot to plant; tap a ripe crop to harvest stars! The shortest crop takes {h} hours and you can harvest once a day. Garden, journal and interest together earn at most {cap} stars per week.',
  'garden.pickSeedFirst': 'Pick a seed first',
  'garden.noStars': 'Not enough stars',
  'garden.planted': 'Planted {name}!',
  'garden.plantedQuota': 'Planted {name}! But this week\'s side-income cap is full, so the harvest will count next week',
  'garden.harvested': 'Harvested {name}! +{n}⭐',
  'garden.harvestedQuota': 'Harvested {name}! This week\'s side-income cap is full — come back next week',

  'shop.title': 'Star Shop',
  'shop.subtitle': 'Food, toys and cute stickers for your cats',
  'shop.catAll': 'All',
  'shop.catFood': 'Food',
  'shop.catDrink': 'Drink',
  'shop.catMedicine': 'Medicine',
  'shop.catCheckup': 'Checkup',
  'shop.catToy': 'Toys',
  'shop.catAccessory': 'Accessories',
  'shop.buy': 'Buy',
  'shop.notEnough': 'Not enough stars',
  'shop.stickerPacks': 'Cat sticker packs',
  'shop.owned': 'Owned',
  'shop.unlock': 'Unlock',
  'shop.confirmBuy': 'Confirm purchase',
  'shop.confirmBuyBtn': 'Confirm purchase ({s})',
  'shop.enough': 'enough',
  'shop.bought': 'Purchased!',
  'shop.inBag': 'Added to your backpack',
  'shop.ok': 'OK',
  'shop.stickerOk': 'Unlocked! Stickers added to your collection',
  'shop.stickerNoStars': 'Not enough stars',

  'rewards.title': 'Rewards',
  'rewards.subtitle': 'Save up stars and redeem your wish list',
  'rewards.learnLabel': 'Learning stars (this week)',
  'rewards.sideLabel': 'Side-income stars (journal / garden / interest)',
  'rewards.canEarn': '{n} more available',
  'rewards.maxed': 'Weekly max reached',
  'rewards.noSide': 'No side income yet this week',
  'rewards.redeem': 'Redeem',
  'rewards.gap': '{n} ⭐ short',
  'rewards.recent': 'Recent redemptions',

  'bank.title': 'Star Piggy Bank',
  'bank.subtitle': 'Checking: deposit anytime · Savings: earn interest',
  'bank.checking': 'Checking',
  'bank.checkingSub': 'Deposit and withdraw anytime',
  'bank.fixed': 'Savings',
  'bank.fixedSub': 'Rate {r}% · saved {d} days',
  'bank.starUnit': '⭐ stars',
  'bank.deposit': 'Deposit',
  'bank.withdraw': 'Withdraw',
  'bank.depositTitle': 'Deposit stars',
  'bank.withdrawTitle': 'Withdraw stars',
  'bank.available': 'Available: {n} ⭐',
  'bank.amountPh': 'Enter amount',
  'bank.confirmDeposit': 'Confirm deposit',
  'bank.confirmWithdraw': 'Confirm withdrawal',
  'bank.tipsTitle': 'Money tips',
  'bank.tip1': '• Checking: deposit and withdraw anytime, flexible and easy',
  'bank.tip2': '• Savings: the longer you save, the more interest you earn',
  'bank.tip3': '• Save the stars you are not using and watch them grow!',

  'talent.title': 'Talent Radar',
  'talent.subtitle': 'Discover your strengths and growth areas',
  'talent.assessment': 'Talent assessment',
  'talent.assessmentDesc': 'Answer 8 quick questions to discover your talents!',
  'talent.start': 'Start assessment',
  'talent.profile': 'Your talent profile',
  'talent.top': 'Top talent: {name} ({score} pts)',
  'talent.save': 'Save result',
  'talent.redo': 'Retake',
  'talent.dim.language': 'Language',
  'talent.dim.math': 'Math',
  'talent.dim.english': 'English',
  'talent.dim.memory': 'Memory',
  'talent.dim.logic': 'Logic',
  'talent.dim.creativity': 'Creativity',
  'talent.dim.music': 'Music',
  'talent.dim.sports': 'Sports',

  'badge.title': 'Honor Badge Wall',
  'badge.unlocked': 'Unlocked {a} / {b}',
  'badge.earned': 'Earned',

  'bank.interestEvery': 'Interest every {d} days: +{n} ⭐',
  'bank.interestQuotaPending': "Interest is already calculated — it arrives when next week's allowance opens (not a single star is lost)",
  'bank.interestToday': 'Interest settles today — open your piggy bank again to see it',
  'bank.interestInDays': '{n} days until interest is paid',
  'bank.interestReal': 'On payout day the interest is really added to your stars (not just a number on screen)',
  'bank.addMidway': 'Add more midway: no need to wait again — it counts from your first deposit',
  'bank.withdrawAll': 'Withdraw it all and deposit again: the clock restarts (real banks work the same way)',

  'rewards.rule1': 'You can earn up to {total} stars a week',
  'rewards.rule2': ' (learning {learn} + side income {side} + parent {parent}; about 400 in a normal week). Two cats cost about {pet} stars a week — with vet visits, clothes and treats, spending 150–200 stars a week is normal.',
  'rewards.rule3': 'Stars from learning are "income"; what sits in your account is "savings" — ',
  'rewards.rule4': 'if your savings are enough, you can redeem',
  'rewards.rule5': '.',
  'rewards.source.journal': 'Journal',
  'rewards.source.garden': 'Garden harvest',
  'rewards.source.interest': 'Savings interest',
  'rewards.source.parent': 'Parent bonus',

  'shop.eff.hunger': 'Hunger',
  'shop.eff.thirst': 'Thirst',
  'shop.eff.health': 'Health',
  'shop.eff.happy': 'Mood',
  'shop.eff.clean': 'Cleanliness',

  'garden.hours': '{h} h',
  'garden.days': '{d} days',
  'garden.designBadge': 'Little Designer of the Week · Aesthetic Ideas',
  'garden.designTheme': 'Theme: {title}',
  'garden.designNote': "This week's design note:",
  'garden.designPh': 'Write a line about your colour idea or how it feels (at least 6 characters)…',
  'garden.designSubmit': 'Submit my design idea (+6⭐)',
  'garden.designShort': 'Write at least 6 characters about your colour or design idea',
  'garden.designRecorded': 'Design idea saved! +{n}⭐',
  'garden.designRecordedQuota': "Design idea saved! (This week's side-income cap is full)",
  'garden.designRecordedPlain': 'Design idea saved!',

  'grid.chinese': 'Literacy',
  'grid.reading': 'Reading',
  'grid.english': 'English',
  'grid.math': 'Math',
  'mood.happy': 'Happy',
  'mood.hungry': 'A little hungry',
  'mood.sick': 'Not feeling well',
  'mood.dirty': 'A bit dirty',
  'mood.idle': 'Daydreaming',
  'pettag.sick': 'Sick',
  'pettag.hungry': 'Hungry',
  'pettag.full': 'Well fed',
  'pettag.thirsty': 'Thirsty',
  'pettag.unhappy': 'Unhappy',
  'pettag.dirty': 'Needs a bath',
  'pettag.needClothes': 'Needs clothes',
  'pettag.healthy': 'Healthy',
  'home.parentReportTip': 'View parent report and settings',
  'home.tourTip': 'Open the 30-second tour',
  'home.listenTip': "Play today's learning plan",
  'home.dayTipActive': '{l}: checked in',
  'home.dayTipShield': '{l}: protected by a gentle rest shield',
  'home.dayTipToday': 'Today ({l})',
  'home.dayTip': '{l}',

  'journal.title': 'Star Studio',
  'journal.subtitle': '3 minutes a day · Build confident expression, Alpha School style',
  'journal.stage.news.name': 'Island News Desk',
  'journal.stage.news.short': 'Young Anchor',
  'journal.stage.news.tagline': 'A 60-second news report · Practice observing and opening',
  'journal.stage.pitch.name': 'Young Boss Pitch',
  'journal.stage.pitch.short': 'Young Boss',
  'journal.stage.pitch.tagline': 'Win listeners over in 3 sentences · Practice persuasion & money sense',
  'journal.stage.story.name': 'Story Director',
  'journal.stage.story.short': 'Little Director',
  'journal.stage.story.tagline': 'Draw 3 cards to tell a story · Practice imagination & imagery',
  'journal.stage.debate.name': 'Junior Debater',
  'journal.stage.debate.short': 'Debater',
  'journal.stage.debate.tagline': 'State your view and reasons · Practice logic & critical thinking',
  'journal.voiceLangLabel': 'Transcription language',
  'journal.voiceLangZh': '普通话',
  'journal.voiceLangEn': 'English',
  'journal.voiceLangNote': 'Speaking Chinese? Pick 普通话. Speaking English? Pick English. (Live transcription runs in your browser — it is not a translation tool.)',
  'journal.changePrompt': 'Another prompt',
  'journal.enterStudio': 'Enter the studio',
  'journal.listenPrompt': 'Listen',
  'journal.stop': 'Stop',
  'journal.archive': '📻 My studio archive ({n} shows)',
  'journal.archiveHint': 'Tap the speaker to replay any recording',
  'journal.empty': 'No shows yet — tap "Enter the studio" above to record your first one!',
  'journal.growthTag': 'Journal',
  'journal.edit': 'Edit',
  'journal.confirmDelete': 'Delete this episode ({name})?',
  'journal.stopPlay': 'Stop',
  'journal.replay': 'Replay ({s}s)',
  'journal.collapse': 'Hide',
  'journal.published': 'Published! {h}',
  'journal.celQuota': " Scored {n}⭐ (this week's side-income cap is full)",
  'journal.celEarned': ' +{n}⭐ added!',
  'journal.celUpdated': ' Episode updated!',
  'journal.backLobby': '← Back to the studio lobby',
  'journal.todayPrompt': "🎬 Today's prompt",
  'journal.stopRead': 'Stop reading',
  'journal.hearStar': 'Hear Star read it',
  'journal.onAir': 'ON AIR · Recording {s}s / 60s',
  'journal.audience': 'Star Studio · Audience',
  'journal.leftSec': '{s}s left',
  'journal.director': 'Director Star',
  'journal.audGold': '🏆 The golden mic lights up — thunderous applause!',
  'journal.audGood': '👏 So smooth! Tuantuan and Lanlan are hooked~',
  'journal.audListen': '👂 Ears up — listening to your show…',
  'journal.audDone': '🎉 You just spoke for {s}s! Tap below to listen back',
  'journal.audReady': '🎙️ The audience is seated! Tap the red mic and start talking',
  'journal.cueTitle': '✨ 3 glowing cue cards (follow them; tap to add the opening line)',
  'journal.unsupportedMic': 'This browser does not support the microphone. Open it in a mainstream tablet or phone browser, or tap the cue cards above and type your script.',
  'journal.stopBroadcast': 'Finish and save recording ({s}s spoken)',
  'journal.voiceOnly': '🎙️ Recording audio only (8 seconds is enough to publish — parents can hear your voice)',
  'journal.startAgain': '🎙️ Record again (replaces the last take)',
  'journal.startBroadcast': '🎙️ Start recording (audio + live captions)',
  'journal.clipReady': 'Recording ready ({s}s)',
  'journal.clipHint': 'You can replay it after publishing, and parents can hear it too!',
  'journal.clear': 'Clear',
  'journal.liveCaption': '🎤 Live captions: {text}',
  'journal.scriptTitle': '📝 My script (fills in as you speak — you can edit it)',
  'journal.stopDictate': '⏹ Stop dictating',
  'journal.startDictate': '🗣️ Add speech-to-text',
  'journal.scriptPh': 'Tap the red "Start recording" button above and just speak, or tap the cue cards to build your script~',
  'journal.charOk': '✅ {s}s recording qualifies · {c} characters',
  'journal.charHint': '{c} / {min} characters (or 8 seconds of recording)',
  'journal.sideLeft': '{n}⭐ side-income left this week',
  'journal.moodLabel': "Today's host mood:",
  'journal.estStars': 'Est. +{n}⭐',
  'journal.updateBtn': 'Update this episode',
  'journal.publishBtn': '🎉 Publish this episode & earn expression badges',
  'journal.footNote': 'You can publish once a day for stars (1–{max}⭐ based on your expression; weekly side-income cap 100⭐). Parents can replay your recording and give it a like!',
  'journal.errMic': 'Microphone permission is off — allow the mic in your browser address bar, then start again~',
  'journal.errUnsupported': 'This browser supports neither recording nor speech recognition — tap the cue cards below or type your script~',
  'journal.errNoStt': 'This browser does not support speech-to-text — record audio or tap the cue cards instead',
  'journal.errStopFirst': 'Tap "Finish and save recording" to stop the mic before publishing~',
  'journal.errEmpty': 'Tap the red mic above and speak for at least 8 seconds, or write 30 characters to publish!',
  'journal.errTooShortAudio': 'That was {s}s — keep talking to reach 8 seconds, or write up to {min} characters to publish~',
  'journal.errTooShortText': '{n} more characters to go (or record 8 seconds and publish!)',
  'journal.errAlready': "You've already earned stars in the studio today — come back tomorrow for a new show~",
  'journal.errPlay': 'This recording cannot be played right now — try another browser',
  'journal.errAutoplay': 'The browser blocked autoplay — tap the play button again',
  'journal.toastDeleted': 'Episode deleted and {n}⭐ refunded',
};

const dictionaries: Record<UiLang, Record<I18nKey, string>> = { zh, en };

/** 读当前界面语言：未设置 / 老存档 / 空值一律回退到 'zh' */
export function getUiLang(state?: Pick<AppState, 'uiLang'> | null): UiLang {
  return state?.uiLang === 'en' ? 'en' : 'zh';
}

/** 取词：支持 {name} / {n} 形式的简单插值 */
export function t(lang: UiLang, key: I18nKey, vars?: Record<string, string | number>): string {
  const dict = dictionaries[lang] ?? zh;
  let text: string = dict[key] ?? zh[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return text;
}

/** 学习轨道元信息（中英各一套；不放进 I18nKey 字典，供切换卡片双行展示） */
export const TRACK_META: Record<
  LearningTrack,
  { labelZh: string; labelEn: string; subZh: string; subEn: string }
> = {
  cn_g2: {
    labelZh: '国内小学二年级',
    labelEn: 'China Primary · Grade 2',
    subZh: '二年级探险营',
    subEn: 'Year 2 Explorer',
  },
  overseas_zh0: {
    labelZh: '海外零基础中文',
    labelEn: 'Overseas Starter Chinese · Pilot',
    subZh: '零基础中文启蒙',
    subEn: 'Starter Chinese',
  },
  au_naplan_y3: {
    labelZh: '澳洲 NAPLAN 三年级',
    labelEn: 'Australia NAPLAN · Year 3',
    subZh: '澳洲 NAPLAN Y3',
    subEn: 'NAPLAN Year 3',
  },
};

export const TRACK_IDS: LearningTrack[] = ['cn_g2', 'overseas_zh0', 'au_naplan_y3'];

/** 侧栏 / 顶栏用的短轨道名（如 二年级探险营 / Year 2 Explorer） */
export function trackSubtitle(lang: UiLang, track?: LearningTrack): string {
  const meta = TRACK_META[track ?? 'cn_g2'] ?? TRACK_META.cn_g2;
  return lang === 'en' ? meta.subEn : meta.subZh;
}

/** 轨道选择卡片用的长名（如 国内小学二年级 / China Primary · Grade 2） */
export function trackLabel(lang: UiLang, track: LearningTrack): string {
  const meta = TRACK_META[track];
  return lang === 'en' ? meta.labelEn : meta.labelZh;
}

/** 是否为尚未接入题库的试点轨道（首页据此展示占位横幅，不编造假题库） */
export function isPilotTrack(track?: LearningTrack): boolean {
  return track === 'overseas_zh0';
}

export function nextUiLangForTrack(next: LearningTrack, current: UiLang): UiLang {
  if (next === 'au_naplan_y3') return 'en';
  if (next === 'cn_g2') return 'zh';
  return current;
}

/* ==========================================================================
 * 第 2 轮补齐：系统内置内容的「显示层英文映射」（按 id，不改存档数据）
 * ========================================================================== */

/** 首页三格 / 每日任务用的学科名（识字→Literacy、阅读→Reading、英语→English、数学→Math） */
export const SUBJECT_LABEL_EN: Record<'chinese' | 'reading' | 'english' | 'math', string> = {
  chinese: 'Literacy',
  reading: 'Reading',
  english: 'English',
  math: 'Math',
};

const SUBJECT_LABEL_ZH: Record<'chinese' | 'reading' | 'english' | 'math', string> = {
  chinese: '识字',
  reading: '阅读',
  english: '英语',
  math: '数学',
};

export function subjectLabel(
  lang: UiLang,
  subject: 'chinese' | 'reading' | 'english' | 'math',
): string {
  return lang === 'en' ? SUBJECT_LABEL_EN[subject] : SUBJECT_LABEL_ZH[subject];
}

const AU_SUBJECT_LABEL: Record<
  'chinese' | 'reading' | 'english' | 'math',
  { en: string; zh: string; navEn: string; navZh: string }
> = {
  chinese: { en: 'Language Conventions', zh: '语言规范', navEn: 'Language', navZh: '语言规范' },
  reading: { en: 'Reading', zh: '英文阅读', navEn: 'Reading', navZh: '阅读' },
  english: { en: 'Writing', zh: '英文写作', navEn: 'Writing', navZh: '写作' },
  math: { en: 'Numeracy', zh: '澳洲数学', navEn: 'Numeracy', navZh: '数学' },
};

/** 按学习轨道返回科目标题（澳洲 NAPLAN Year 3 使用官方四科习惯名） */
export function trackSubjectLabel(
  lang: UiLang,
  track: LearningTrack | undefined,
  subject: 'chinese' | 'reading' | 'english' | 'math',
): string {
  if (track === 'au_naplan_y3') {
    return lang === 'en' ? AU_SUBJECT_LABEL[subject].en : AU_SUBJECT_LABEL[subject].zh;
  }
  return subjectLabel(lang, subject);
}

/** 按学习轨道返回侧栏导航短名 */
export function trackNavLabel(
  lang: UiLang,
  track: LearningTrack | undefined,
  pageId: string,
  fallbackKey: I18nKey,
): string {
  if (track === 'au_naplan_y3') {
    const map: Record<string, keyof typeof AU_SUBJECT_LABEL> = {
      literacy: 'chinese',
      reading: 'reading',
      english: 'english',
      math: 'math',
    };
    const subj = map[pageId];
    if (subj) {
      return lang === 'en' ? AU_SUBJECT_LABEL[subj].navEn : AU_SUBJECT_LABEL[subj].navZh;
    }
  }
  return t(lang, fallbackKey);
}

/** 荣誉勋章墙 8 枚徽章（按 badges.ts 的 id 映射） */
export const BADGE_EN: Record<string, { name: string; desc: string; unit: string }> = {
  streak_days: { name: 'Streak Keeper', desc: 'Learn and check in on 7 days', unit: 'days' },
  total_correct: { name: '100-Question Detective', desc: 'Answer 100 questions correctly', unit: 'Qs' },
  math_star: { name: 'Math Whiz', desc: 'Answer 30 math questions correctly', unit: 'Qs' },
  reading_star: { name: 'Reading Professor', desc: 'Answer 20 reading & science questions correctly', unit: 'Qs' },
  english_star: { name: 'English Star', desc: 'Answer 30 English questions correctly', unit: 'Qs' },
  writer: { name: 'Little Author', desc: 'Write 3 weekly journal entries', unit: 'entries' },
  banker: { name: 'Little Saver', desc: 'Save 100 stars in your piggy bank', unit: 'stars' },
  caretaker: { name: 'Caring Pet Parent', desc: 'Keep all your cats healthy and happy', unit: 'cats' },
};

export function badgeText(
  lang: UiLang,
  id: string,
  field: 'name' | 'desc' | 'unit',
  fallback: string,
): string {
  if (lang !== 'en') return fallback;
  return BADGE_EN[id]?.[field] ?? fallback;
}

/** 系统内置 6 个默认奖励（r1–r6）：仅当存档里的 reward.name 仍等于默认中文名时才映射英文 */
export const REWARD_DEFAULT_NAMES: Record<string, { zh: string; en: string }> = {
  r1: { zh: '看动画片20分钟', en: '20 mins Cartoon' },
  r2: { zh: '去公园玩', en: 'Park Trip' },
  r3: { zh: '选一个小玩具', en: 'Pick a Small Toy' },
  r4: { zh: '吃一次冰激凌', en: 'Ice Cream Treat' },
  r5: { zh: '去游乐场', en: 'Amusement Park' },
  r6: { zh: '睡前多讲一个故事', en: 'Extra Bedtime Story' },
};

export function rewardDisplayName(lang: UiLang, reward: { id: string; name: string }): string {
  if (lang !== 'en') return reward.name;
  const def = REWARD_DEFAULT_NAMES[reward.id];
  return def && reward.name === def.zh ? def.en : reward.name;
}

/** 商城全部商品（content.ts shopItems 的 id → 英文显示名/描述） */
export const SHOP_ITEM_EN: Record<string, { name: string; description: string }> = {
  food1: { name: 'Cat Food', description: 'Reduces hunger by 30' },
  food2: { name: 'Dried Fish', description: 'Reduces hunger by 40, adds 10 happiness' },
  drink1: { name: 'Fresh Water', description: 'Reduces thirst by 30' },
  drink2: { name: 'Milk', description: 'Reduces thirst by 35, adds 5 health' },
  med1: { name: 'Cold Medicine', description: 'Cures sickness' },
  med2: { name: 'Vitamins', description: 'Adds 20 health' },
  checkup1: { name: 'Health Checkup', description: 'Full checkup to prevent illness' },
  toy1: { name: 'Yarn Ball', description: 'Adds 25 happiness' },
  toy2: { name: 'Cat Teaser Wand', description: 'Adds 30 happiness' },
  clean1: { name: 'Little Brush', description: 'Brushes the fur clean: cleanliness +25' },
  clean2: { name: 'Bubble Bath', description: 'Bath time: cleanliness +50, happiness +5' },
  acc_hat_crown: { name: 'Crown', description: 'A crown for your pet' },
  acc_hat_cap: { name: 'Baseball Cap', description: 'A cap for your pet' },
  acc_hat_bow: { name: 'Bow', description: 'A cute bow' },
  acc_hat_santa: { name: 'Santa Hat', description: 'Holiday limited edition' },
  acc_clo_scarf: { name: 'Scarf', description: 'A warm scarf' },
  acc_clo_cape: { name: 'Cape', description: 'A superhero cape' },
  acc_clo_sweater: { name: 'Sweater', description: 'A cosy sweater' },
  acc_clo_uniform: { name: 'School Uniform', description: 'Primary school uniform' },
  acc_item_ball: { name: 'Little Ball', description: 'A ball to play with' },
  acc_item_fish: { name: 'Toy Fish', description: 'A little toy fish' },
  acc_item_star: { name: 'Toy Star', description: 'A shining star' },
  acc_item_umbrella: { name: 'Little Umbrella', description: 'A cute little umbrella' },
};

export function shopItemName(lang: UiLang, item: { id: string; name: string }): string {
  if (lang !== 'en') return item.name;
  return SHOP_ITEM_EN[item.id]?.name ?? item.name;
}

export function shopItemDesc(lang: UiLang, item: { id: string; description: string }): string {
  if (lang !== 'en') return item.description;
  return SHOP_ITEM_EN[item.id]?.description ?? item.description;
}

/** 猫咪贴纸包（stickers.ts STICKER_PACKS 的 id → 英文显示名/副标题） */
export const STICKER_PACK_EN: Record<string, { name: string; subtitle: string }> = {
  tuantuan: { name: 'Tuantuan Sticker Pack', subtitle: '5 mood stickers · yours forever' },
  lanlan: { name: 'Lanlan Sticker Pack', subtitle: '5 mood stickers · yours forever' },
};

export function stickerPackName(lang: UiLang, pack: { id: string; name: string }): string {
  if (lang !== 'en') return pack.name;
  return STICKER_PACK_EN[pack.id]?.name ?? pack.name;
}

export function stickerPackSubtitle(lang: UiLang, pack: { id: string; subtitle: string }): string {
  if (lang !== 'en') return pack.subtitle;
  return STICKER_PACK_EN[pack.id]?.subtitle ?? pack.subtitle;
}

/** 花园种子（seeds.ts SEEDS 的 id → 英文显示名） */
export const SEED_NAME_EN: Record<string, string> = {
  carrot: 'Carrot',
  sunflower: 'Sunflower',
  tulip: 'Tulip',
  strawberry: 'Strawberry',
  blueberry: 'Blueberry',
  tomato: 'Tomato',
  corn: 'Corn',
  pumpkin: 'Pumpkin',
};

export function seedName(lang: UiLang, seed: { id: string; name: string }): string {
  if (lang !== 'en') return seed.name;
  return SEED_NAME_EN[seed.id] ?? seed.name;
}

/** 演播厅 4 个舞台（expressionStudio.ts STUDIO_STAGES 的 id → 英文显示） */
export const STUDIO_STAGE_EN: Record<string, { name: string; shortName: string; tagline: string }> = {
  news: {
    name: 'Island News Desk',
    shortName: 'Young Anchor',
    tagline: 'A 60-second news report · Practice observing and opening',
  },
  pitch: {
    name: 'Young Boss Pitch',
    shortName: 'Young Boss',
    tagline: 'Win listeners over in 3 sentences · Practice persuasion & money sense',
  },
  story: {
    name: 'Story Director',
    shortName: 'Little Director',
    tagline: 'Draw 3 cards to tell a story · Practice imagination & imagery',
  },
  debate: {
    name: 'Junior Debater',
    shortName: 'Debater',
    tagline: 'State your view and reasons · Practice logic & critical thinking',
  },
};

export function studioStageText(
  lang: UiLang,
  id: string,
  field: 'name' | 'shortName' | 'tagline',
  fallback: string,
): string {
  if (lang !== 'en') return fallback;
  return STUDIO_STAGE_EN[id]?.[field] ?? fallback;
}

/** 演播厅语音转写语言：默认跟随 uiLang（zh → zh-CN，en → en-AU） */
export type VoiceLang = 'zh-CN' | 'en-AU';

export function defaultVoiceLang(lang: UiLang): VoiceLang {
  return lang === 'en' ? 'en-AU' : 'zh-CN';
}

/** 星期标签：把 rhythmShield 的「一…日」映射成英文 Mon…Sun */
const WEEKDAY_EN: Record<string, string> = {
  一: 'Mon',
  二: 'Tue',
  三: 'Wed',
  四: 'Thu',
  五: 'Fri',
  六: 'Sat',
  日: 'Sun',
};

export function weekdayLabel(lang: UiLang, zhLabel: string): string {
  if (lang !== 'en') return zhLabel;
  return WEEKDAY_EN[zhLabel] ?? zhLabel;
}

/** 宠物心情标签（PetSVG getExpression 的 mood → 双语） */
export function moodLabel(lang: UiLang, mood: string): string {
  const key: Record<string, I18nKey> = {
    happy: 'mood.happy',
    hungry: 'mood.hungry',
    sick: 'mood.sick',
    dirty: 'mood.dirty',
    idle: 'mood.idle',
  };
  return t(lang, key[mood] ?? 'mood.idle');
}
