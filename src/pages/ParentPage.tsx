import { useState, useEffect, useRef } from 'react';
import type { AppState, VoiceNote } from '@/types';
import { Card, Button, Modal } from '@/components/ui';
import { PageBanner } from '@/components/PageBanner';
import { GrowthChart } from '@/components/GrowthChart';
import { WeeklyReportCard } from '@/components/WeeklyReportCard';
import { listBackups, restoreBackup, getParentUser, listChildProfiles, addChildProfile, setStoredFamilyCode, signOutParent, type BackupInfo, type ChildProfile } from '@/lib/syncEngine';
import { updateState } from '@/lib/syncEngine';
import { trackEvent } from '@/lib/analytics';
import { Shield, RotateCcw, History, UserCog, AlertTriangle, Play, ThumbsUp, ThumbsDown, Volume2, FileBarChart2, Users, Plus, LogOut, Sparkles, Copy, Check } from 'lucide-react';
import { buildParentCopilotInsights } from '@/lib/learningAgent';
import { SUBJECT_LABEL, type GridSubject } from '@/lib/threeGrid';
import { PARENT_PRAISE_STAR_REWARD, WEEKLY_PARENT_STAR_CAP } from '@/lib/economy';
import { grantSideIncome, sideQuotaLeft, setJournalStars, weekSideIncomeBySource, weekParentIncome } from '@/lib/sideIncome';
import { weekLabel } from '@/lib/defaultState';
import { weeklyThinkingQuestions, thinkingSubmitted, grantThinkingBonus } from '@/lib/thinking';
import { THINKING_PARENT_BONUS } from '@/lib/economy';
import { LocaleTrackSettings } from '@/components/LocaleTrackSettings';
import { ParentRewardEditor } from '@/components/ParentRewardEditor';
import { ParentCustomBank } from '@/components/ParentCustomBank';
import { ParentRulesGuideCard, ParentBonusPoolCard } from '@/components/ParentRulesAndBonus';
import { getUiLang, t } from '@/lib/i18n';

interface ParentPageProps {
  state: AppState;
  onExit: () => void;
}

export function ParentPage({ state, onExit }: ParentPageProps) {
  const lang = getUiLang(state);
  const [tab, setTab] = useState<'overview' | 'report' | 'voice' | 'backups' | 'settings'>('report');
  const [parentEmail, setParentEmail] = useState<string>('');
  const [children, setChildren] = useState<ChildProfile[]>([]);
  const [newChildName, setNewChildName] = useState('');
  const [childMsg, setChildMsg] = useState('');
  const [backups, setBackups] = useState<BackupInfo[]>([]);
  const [restoreConfirm, setRestoreConfirm] = useState<BackupInfo | null>(null);
  const [restoreMsg, setRestoreMsg] = useState('');
  const [starInput, setStarInput] = useState(String(state.stars));
  const [starSaved, setStarSaved] = useState(false);
  const [gradeMsg, setGradeMsg] = useState('');
  const [copiedShare, setCopiedShare] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const copilot = buildParentCopilotInsights(state);
  const currentFocus = state.agentFocus ?? 'auto';

  // 本周周记与「想一想」：家长在这里改分 / 打「想得妙」
  const thisWeek = weekLabel();
  const thisWeekJournal = state.journals.find((j) => j.weekLabel === thisWeek);
  const journalStarsNow = weekSideIncomeBySource(state, 'journal', thisWeek);
  const thinkQuestions = weeklyThinkingQuestions(thisWeek);
  const thinkDone = thinkQuestions
    .map((q) => thinkingSubmitted(state, q.id, thisWeek))
    .filter((r): r is NonNullable<typeof r> => !!r);

  const changeJournalGrade = (stars: number) => {
    let delta = 0;
    updateState((s) => { delta = setJournalStars(s, thisWeek, stars); });
    setGradeMsg(delta > 0 ? `已补发 ${delta} 颗` : delta < 0 ? `已收回 ${Math.abs(delta)} 颗` : '这个分数已经生效');
    setTimeout(() => setGradeMsg(''), 2500);
  };

  useEffect(() => {
    if (tab === 'backups') {
      listBackups(state.familyCode).then(setBackups);
    }
    if (tab === 'report') {
      void trackEvent(state.familyCode, 'report_viewed', { tab: 'report' });
    }
  }, [tab, state.familyCode]);

  useEffect(() => {
    void getParentUser().then((u) => {
      if (u) {
        setParentEmail(u.email);
        void listChildProfiles().then(setChildren);
      }
    });
  }, [state.familyCode]);

  /** 一条录音卡片：播放 + 手动批改（好 / 需再练） */
  const renderNoteCard = (note: VoiceNote, excerpt?: string) => {
    const review = state.parentReview[note.id];
    return (
      <Card key={note.id} className="p-3">
        <div className="flex items-center gap-3 mb-2">
          <button
            onClick={() => {
              if (audioRef.current) {
                audioRef.current.src = note.dataUrl;
                void audioRef.current.play();
              }
            }}
            className="w-10 h-10 rounded-full flex items-center justify-center bg-sky-500 text-white shrink-0"
          >
            <Play size={18} />
          </button>
          <div className="flex-1 min-w-0">
            <div className="font-medium text-gray-700 text-sm truncate">{note.word}</div>
            <div className="text-xs text-gray-400">
              {new Date(note.createdAt).toLocaleString('zh-CN')} · {Math.round(note.durationMs / 1000)}秒
            </div>
          </div>
        </div>
        {excerpt && (
          <div className="text-xs text-gray-500 bg-gray-50 rounded-lg p-2 mb-2 whitespace-pre-wrap">
            {excerpt}
          </div>
        )}
        <div className="flex gap-2">
          <button
            onClick={() => {
              // 同一条录音只发一次奖励；再点只是改评价，不重复发星。
              // 以前这里没有去重，家长手滑多点几下就多出几十颗。
              if (review === 'good') return;
              updateState((s) => {
                const prev = s.parentReview[note.id];
                s.parentReview[note.id] = 'good';
                if (prev !== 'good') {
                  grantSideIncome(s, 'parent', PARENT_PRAISE_STAR_REWARD, '家长点赞');
                }
              });
            }}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-sm font-medium transition-all ${
              review === 'good'
                ? 'bg-emerald-500 text-white'
                : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
            }`}
          >
            <ThumbsUp size={16} /> {t(lang, 'parent.voiceGood', { n: PARENT_PRAISE_STAR_REWARD })}
          </button>
          <button
            onClick={() => {
              updateState((s) => {
                s.parentReview[note.id] = 'needs_work';
              });
            }}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-sm font-medium transition-all ${
              review === 'needs_work'
                ? 'bg-amber-500 text-white'
                : 'bg-amber-50 text-amber-600 hover:bg-amber-100'
            }`}
          >
            <ThumbsDown size={16} /> {t(lang, 'parent.voiceNeedsWork')}
          </button>
        </div>
      </Card>
    );
  };

  const journalNotes = state.voiceNotes.filter((n) => n.kind === 'journal');
  const repeatNotes = state.voiceNotes.filter((n) => n.kind !== 'journal');

  const handleRestore = async (backup: BackupInfo) => {
    const ok = await restoreBackup(state.familyCode, backup.id);
    if (ok) {
      setRestoreMsg('恢复成功！');
      setTimeout(() => { setRestoreConfirm(null); setRestoreMsg(''); setTab('overview'); }, 1500);
    } else {
      setRestoreMsg('恢复失败');
    }
  };

  return (
    <div className="space-y-4">
      <PageBanner
        title={t(lang, 'parent.title')}
        subtitle={t(lang, 'parent.subtitle')}
        theme="sky"
        mood="welcome"
        icon={<Shield size={15} />}
        right={<Button variant="secondary" size="sm" onClick={onExit}>{t(lang, 'parent.exit')}</Button>}
      />

      {/* Tab bar */}
      <div className="flex gap-1.5">
        {[
          { id: 'report', label: t(lang, 'parent.tabReport'), icon: FileBarChart2 },
          { id: 'overview', label: t(lang, 'parent.tabOverview'), icon: Shield },
          { id: 'voice', label: t(lang, 'parent.tabVoice'), icon: Volume2 },
          { id: 'backups', label: t(lang, 'parent.tabBackups'), icon: History },
          { id: 'settings', label: t(lang, 'parent.tabSettings'), icon: UserCog },
        ].map((tItem) => {
          const Icon = tItem.icon;
          return (
            <button
              key={tItem.id}
              onClick={() => setTab(tItem.id as typeof tab)}
              className={`flex-1 flex flex-col items-center gap-1 py-2 rounded-2xl text-xs font-extrabold transition-all ${
                tab === tItem.id
                  ? 'bg-[#1CB0F6] text-white border-b-4 border-[#118BC6]'
                  : 'bg-white text-slate-500 border-2 border-slate-200 hover:border-[#84D8FF]'
              }`}
            >
              <Icon size={17} />
              {tItem.label}
            </button>
          );
        })}
      </div>

      {tab === 'report' && (
        <div className="space-y-4">
          <ParentRulesGuideCard />
          <ParentBonusPoolCard state={state} />
          <Card className="p-4 bg-gradient-to-br from-sky-50 via-white to-emerald-50 border-sky-200">
            <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
              <div className="font-bold text-slate-800 flex items-center gap-1.5">
                <Sparkles size={16} className="text-sky-500" />
                {t(lang, 'parent.reportTitle')}
              </div>
              <button
                onClick={() => {
                  void navigator.clipboard?.writeText(copilot.shareSummaryText);
                  void trackEvent(state.familyCode, 'share_clicked', { share_type: 'copy_text' });
                  setCopiedShare(true);
                  setTimeout(() => setCopiedShare(false), 2000);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-white border border-sky-200 text-sky-700 hover:bg-sky-50"
              >
                {copiedShare ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                {copiedShare ? t(lang, 'parent.copiedShare') : t(lang, 'parent.copyShare')}
              </button>
            </div>
            <div className="text-sm font-semibold text-slate-700 mb-2">{copilot.headline}</div>
            <ul className="space-y-1 text-xs text-slate-600 mb-3">
              {copilot.observations.map((obs, i) => (
                <li key={i} className="leading-relaxed">• {obs}</li>
              ))}
            </ul>
            <div className="pt-2.5 border-t border-sky-100 flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-500 mr-1">下发 Agent 强化重点：</span>
              {(['auto', 'chinese', 'reading', 'english', 'math'] as const).map((key) => {
                const active = currentFocus === key;
                const label = key === 'auto' ? '自动推荐' : SUBJECT_LABEL[key as GridSubject];
                return (
                  <button
                    key={key}
                    onClick={() => {
                      updateState((draft) => {
                        draft.agentFocus = key;
                      });
                    }}
                    className={`text-xs px-2.5 py-1 rounded-full font-semibold transition-colors ${
                      active
                        ? 'bg-sky-600 text-white'
                        : 'bg-white text-slate-600 border border-slate-200 hover:border-sky-300'
                    }`}
                  >
                    {label}
                    {key === copilot.recommendedFocus ? ' (建议)' : ''}
                  </button>
                );
              })}
            </div>
          </Card>
          <WeeklyReportCard state={state} />
          <GrowthChart state={state} />
        </div>
      )}

      {tab === 'overview' && (
        <>
          <Card className="p-4">
            <div className="font-bold text-gray-800 mb-3">{t(lang, 'parent.overviewTitle')}</div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-sky-50 rounded-xl p-3">
                <div className="text-2xl font-bold text-sky-600">
                  {state.answerRecords.reduce((a, b) => a + b.correct, 0)}
                </div>
                <div className="text-xs text-gray-400">{t(lang, 'parent.totalCorrect')}</div>
              </div>
              <div className="bg-rose-50 rounded-xl p-3">
                <div className="text-2xl font-bold text-rose-600">
                  {state.answerRecords.reduce((a, b) => a + b.wrong, 0)}
                </div>
                <div className="text-xs text-gray-400">{t(lang, 'parent.totalWrong')}</div>
              </div>
              <div className="bg-amber-50 rounded-xl p-3">
                <div className="text-2xl font-bold text-amber-600">{state.stars}</div>
                <div className="text-xs text-gray-400">{t(lang, 'parent.currentStars')}</div>
              </div>
              <div className="bg-emerald-50 rounded-xl p-3">
                <div className="text-2xl font-bold text-emerald-600">
                  {state.bank.checking + state.bank.fixed}
                </div>
                <div className="text-xs text-gray-400">{t(lang, 'parent.savedStars')}</div>
              </div>
            </div>
          </Card>

          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="font-bold text-gray-800">本周周记 · 打分</div>
              <div className="text-xs font-bold text-amber-600">当前 {journalStarsNow} ⭐</div>
            </div>
            {thisWeekJournal ? (
              <>
                <div className="text-xs text-gray-500 bg-gray-50 rounded-lg p-2.5 max-h-28 overflow-y-auto whitespace-pre-wrap">
                  {thisWeekJournal.text}
                </div>
                <div className="text-xs text-gray-400">按语文评级自动给了 {journalStarsNow} 颗；你可以改成你判断的分数（1 最差，5 最好）。</div>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((n) => {
                    const active = journalStarsNow === n;
                    return (
                      <button
                        key={n}
                        onClick={() => changeJournalGrade(n)}
                        className={`flex-1 py-2 rounded-xl text-sm font-extrabold border-2 transition-all ${
                          active
                            ? 'bg-amber-500 text-white border-amber-600'
                            : 'bg-amber-50 text-amber-600 border-amber-200 hover:bg-amber-100'
                        }`}
                      >
                        {n}⭐
                      </button>
                    );
                  })}
                </div>
                {gradeMsg && <div className="text-xs font-bold text-emerald-600">{gradeMsg}</div>}
              </>
            ) : (
              <div className="text-sm text-gray-400">本周还没有周记。写完后这里会出现内容和分数。</div>
            )}
          </Card>

          <GrowthChart state={state} />

          {/* 本周学习报告：1080×1350 长图，可保存 / 分享给家人 */}
          <WeeklyReportCard state={state} />

          <Card className="p-4">
            <div className="font-bold text-gray-800 mb-3">最近答题记录</div>
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {[...state.answerRecords].reverse().slice(0, 7).map((r) => (
                <div key={r.date} className="flex items-center justify-between text-sm bg-gray-50 rounded-lg px-3 py-2">
                  <span className="text-gray-500">{r.date}</span>
                  <div className="flex gap-3">
                    <span className="text-emerald-600">对{r.correct}</span>
                    <span className="text-rose-600">错{r.wrong}</span>
                    <span className="text-amber-600">+{r.starsEarned}⭐</span>
                  </div>
                </div>
              ))}
              {state.answerRecords.length === 0 && (
                <div className="text-sm text-gray-400 text-center py-3">还没有答题记录</div>
              )}
            </div>
          </Card>

          <Card className="p-4">
            <div className="font-bold text-gray-800 mb-3">宠物状态</div>
            {state.pets.map((p) => (
              <div key={p.id} className="flex items-center justify-between bg-gray-50 rounded-lg px-3 py-2 mb-2">
                <div>
                  <span className="font-medium text-gray-700">{p.name}</span>
                  <span className="text-xs text-gray-400 ml-2">
                    {p.breed === 'ragdoll' ? '布偶猫' : '英国短毛蓝猫'}
                  </span>
                </div>
                <div className="flex gap-2 text-xs">
                  <span className="text-amber-600">饿{p.hunger}</span>
                  <span className="text-sky-600">渴{p.thirst}</span>
                  <span className="text-emerald-600">康{p.health}</span>
                  <span className="text-rose-600">乐{p.happiness}</span>
                </div>
              </div>
            ))}
          </Card>

          <Card className="p-4 space-y-2">
            <div className="font-bold text-gray-800">本周「想一想」</div>
            {thinkDone.length === 0 ? (
              <div className="text-sm text-gray-400">这周还没交。孩子答完开放题，这里能看到她写的想法。</div>
            ) : (
              thinkDone.map((r) => (
                <div key={r.id} className="bg-gray-50 rounded-lg p-2.5 space-y-1.5">
                  <div className="text-xs text-gray-500 whitespace-pre-wrap">{r.text}</div>
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-bold text-emerald-600">
                      已发 {r.stars}⭐{(r.bonus ?? 0) > 0 ? ` · 想得妙 +${r.bonus}⭐` : ''}
                    </div>
                    {(r.bonus ?? 0) === 0 && (
                      <button
                        onClick={() => { updateState((s) => { grantThinkingBonus(s, r.id); }); }}
                        className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-600 text-xs font-extrabold border border-emerald-200 hover:bg-emerald-100"
                      >
                        想得妙 +{THINKING_PARENT_BONUS}⭐
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </Card>
        </>
      )}

      {tab === 'voice' && (
        <>
          <Card className="p-4">
            <div className="font-bold text-gray-800 mb-2">{t(lang, 'parent.voiceTitle')}</div>
            <div className="text-sm text-gray-400 leading-relaxed">
              听一遍，点「好」给 {PARENT_PRAISE_STAR_REWARD} 颗星，点「需再练」不发星。同一条录音只发一次。
            </div>
          </Card>

          <div className="text-sm font-bold text-gray-600 pt-1">本周周记口述</div>
          {journalNotes.length === 0 ? (
            <Card className="p-5 text-center text-gray-400 text-sm">
              还没有周记录音。孩子在周记页按一下麦克风就能录，最多 60 秒。
            </Card>
          ) : (
            <div className="space-y-2">
              {journalNotes.map((note) => {
                const wk = note.word.replace(/^周记\s*/, '');
                const journal = state.journals.find((j) => j.weekLabel === wk);
                return renderNoteCard(note, journal?.text);
              })}
            </div>
          )}

          <div className="text-sm font-bold text-gray-600 pt-1">英语跟读</div>
          {repeatNotes.length === 0 ? (
            <Card className="p-5 text-center text-gray-400 text-sm">
              还没有跟读录音。孩子在英语页录音后，会在这里显示。
            </Card>
          ) : (
            <div className="space-y-2">
              {repeatNotes.map((note) => renderNoteCard(note))}
            </div>
          )}

          <audio ref={audioRef} />
        </>
      )}

      {tab === 'backups' && (
        <>
          <Card className="p-4">
            <div className="font-bold text-gray-800 mb-2">{t(lang, 'parent.backupsTitle')}</div>
            <div className="text-sm text-gray-400">
              系统每天首次打开时自动创建一条备份快照，保留 30 天。点击下方任意备份可回滚到该版本。
            </div>
            {state.lastBackupDate && (
              <div className="text-xs text-emerald-600 mt-2">今日已备份 · {state.lastBackupDate}</div>
            )}
          </Card>

          <div className="space-y-2">
            {backups.length === 0 && (
              <Card className="p-6 text-center text-gray-400 text-sm">{t(lang, 'parent.backupsEmpty')}</Card>
            )}
            {backups.map((b) => (
              <Card key={b.id} className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium text-gray-700">
                      {new Date(b.created_at).toLocaleString('zh-CN')}
                    </div>
                    <div className="text-xs text-gray-400">版本 v{b.rev}</div>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setRestoreConfirm(b)}
                  >
                    <RotateCcw size={14} className="mr-1" /> {t(lang, 'parent.rollback')}
                  </Button>
                </div>
              </Card>
            ))}
          </div>

          <Modal open={!!restoreConfirm} onClose={() => setRestoreConfirm(null)} title={t(lang, 'parent.rollbackConfirmTitle')}>
            {restoreConfirm && (
              <div className="text-center space-y-3">
                <div className="flex justify-center">
                  <AlertTriangle className="text-amber-500" size={48} />
                </div>
                <div className="font-bold text-gray-800">{t(lang, 'parent.rollbackConfirmBody')}</div>
                <div className="text-sm text-gray-400">
                  将恢复到 {new Date(restoreConfirm.created_at).toLocaleString('zh-CN')} 的版本。
                  当前状态会被覆盖（但会先创建一条新备份）。
                </div>
                {restoreMsg && (
                  <div className="text-sm text-emerald-600 bg-emerald-50 rounded-lg p-2">{restoreMsg}</div>
                )}
                <div className="flex gap-2">
                  <Button variant="secondary" className="flex-1" onClick={() => setRestoreConfirm(null)}>
                    {t(lang, 'parent.cancel')}
                  </Button>
                  <Button variant="danger" className="flex-1" onClick={() => handleRestore(restoreConfirm)}>
                    {t(lang, 'parent.confirmRollback')}
                  </Button>
                </div>
              </div>
            )}
          </Modal>
        </>
      )}

      {tab === 'settings' && (
        <>
          {/* 界面语言 + 学习轨道 */}
          <LocaleTrackSettings state={state} />

          {/* 家长自定义现实奖励 */}
          <ParentRewardEditor state={state} />

          {/* 分年级自建题库（AI 一键导题） */}
          <ParentCustomBank state={state} />

          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="font-bold text-gray-800 flex items-center gap-1.5">
                <Users size={16} className="text-sky-500" />
                {t(lang, 'parent.settingsAccount')}
              </div>
              <span className="text-xs font-mono text-gray-400">{t(lang, 'parent.currentCode', { code: state.familyCode })}</span>
            </div>
            {parentEmail ? (
              <div className="space-y-2.5">
                <div className="text-xs bg-emerald-50 text-emerald-700 rounded-xl px-3 py-2 font-semibold">
                  已登录家长账号：{parentEmail}（数据已按账号隔离）
                </div>
                {children.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-xs text-gray-500 font-bold">名下孩子档案（点击切换）：</div>
                    {children.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => {
                          if (c.family_code === state.familyCode) return;
                          setStoredFamilyCode(c.family_code);
                          window.location.reload();
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-bold transition-all ${
                          c.family_code === state.familyCode
                            ? 'bg-sky-50 border-sky-400 text-sky-700'
                            : 'bg-gray-50 border-gray-200 text-gray-600 hover:border-sky-300'
                        }`}
                      >
                        <span>{c.child_name}（{c.grade}）</span>
                        <span className="font-mono">{c.family_code === state.familyCode ? '当前使用' : `切换 · ${c.family_code}`}</span>
                      </button>
                    ))}
                  </div>
                )}
                {children.length < 3 && (
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={newChildName}
                      onChange={(e) => setNewChildName(e.target.value)}
                      placeholder="新增第2/3个孩子昵称..."
                      className="flex-1 p-2 rounded-xl border border-gray-200 text-xs focus:border-sky-400 focus:outline-none"
                    />
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={async () => {
                        if (!newChildName.trim()) return;
                        const res = await addChildProfile(newChildName, '二年级');
                        if (res.ok) {
                          setNewChildName('');
                          setChildMsg(`已创建档案(${res.familyCode})，点击上方即可切换`);
                          const list = await listChildProfiles();
                          setChildren(list);
                        } else {
                          setChildMsg(res.error || '创建失败');
                        }
                      }}
                    >
                      <Plus size={14} className="inline mr-0.5" /> {t(lang, 'parent.addChild')}
                    </Button>
                  </div>
                )}
                {childMsg && <div className="text-xs text-sky-600 font-semibold">{childMsg}</div>}
                <Button
                  variant="secondary"
                  size="sm"
                  className="w-full"
                  onClick={async () => {
                    await signOutParent();
                    window.location.reload();
                  }}
                >
                  <LogOut size={14} className="inline mr-1" /> {t(lang, 'parent.signOut')}
                </Button>
              </div>
            ) : (
              <div className="text-xs text-amber-700 bg-amber-50 rounded-xl p-3 space-y-2">
                <div>{t(lang, 'parent.familyModeTip', { code: state.familyCode })}</div>
              </div>
            )}
          </Card>

          <Card className="p-4 space-y-4">
            <div>
              <div className="font-bold text-gray-800 mb-1">{t(lang, 'parent.childName')}</div>
              <input
                type="text"
                value={state.childName}
                onChange={(e) => {
                  updateState((s) => { s.childName = e.target.value; });
                }}
                className="w-full p-2 rounded-lg border border-gray-200 focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div>
              <div className="font-bold text-gray-800 mb-1">{t(lang, 'parent.avatar')}</div>
              <div className="flex gap-2 flex-wrap">
                {['🌟', '👦', '👧', '🐱', '🐰', '🦊', '🐼', '🦁'].map((a) => (
                  <button
                    key={a}
                    onClick={() => updateState((s) => { s.avatar = a; })}
                    className={`w-12 h-12 rounded-xl text-2xl flex items-center justify-center transition-all ${
                      state.avatar === a ? 'bg-sky-100 scale-110' : 'bg-gray-50'
                    }`}
                  >
                    {a}
                  </button>
                ))}
              </div>
            </div>
          </Card>

          <Card className="p-4 space-y-3">
            <div>
              <div className="font-bold text-gray-800 mb-1">{t(lang, 'parent.starFix')}</div>
              <div className="text-xs text-gray-500 mb-2 leading-relaxed">
                当前 {state.stars} 颗。用于换设备、误扣或补发时手工校正，改完立即生效并同步到云端。
              </div>
              <div className="text-xs text-sky-600 bg-sky-50 rounded-lg p-2 mb-2 leading-relaxed">
                本周副业星还剩 {sideQuotaLeft(state)} 颗（上限 100 颗/周，含周记、花园、利息）；家长自由奖励池还剩 {Math.max(0, WEEKLY_PARENT_STAR_CAP - weekParentIncome(state))} 颗（上限 {WEEKLY_PARENT_STAR_CAP} 颗/周）。
              </div>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={0}
                  value={starInput}
                  onChange={(e) => { setStarInput(e.target.value); setStarSaved(false); }}
                  className="flex-1 p-2 rounded-lg border border-gray-200 focus:border-sky-400 focus:outline-none"
                />
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    const raw = Number(starInput);
                    if (!Number.isFinite(raw)) return;
                    const v = Math.max(0, Math.min(999999, Math.floor(raw)));
                    updateState((s) => { s.stars = v; });
                    setStarInput(String(v));
                    setStarSaved(true);
                  }}
                >
                  {t(lang, 'parent.save')}
                </Button>
              </div>
              {starSaved && <div className="text-xs text-emerald-600 mt-1">{t(lang, 'parent.saved')}</div>}
            </div>
          </Card>

          <Card className="p-4">
            <div className="font-bold text-gray-800 mb-2">{t(lang, 'parent.privacyTitle')}</div>
            <ul className="space-y-1 text-sm text-gray-500">
              <li>{t(lang, 'parent.privacy1')}</li>
              <li>{t(lang, 'parent.privacy2')}</li>
              <li>{t(lang, 'parent.privacy3')}</li>
              <li>
                {t(lang, 'parent.privacy4')}{' '}
                <a href="/privacy.html" target="_blank" rel="noopener noreferrer" className="text-sky-600 underline font-semibold">
                  {t(lang, 'profile.privacy')}
                </a>
              </li>
            </ul>
          </Card>
        </>
      )}
    </div>
  );
}
