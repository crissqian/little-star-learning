import { useState } from 'react';
import { Card, Button } from '@/components/ui';
import { MascotSVG } from '@/components/MascotSVG';
import {
  addChildProfile,
  signInParent,
  signUpParent,
  GUEST_FAMILY_CODE,
  type ChildProfile,
} from '@/lib/syncEngine';
import { getRefParam, trackEvent } from '@/lib/analytics';
import { Mail, Lock, Sparkles, UserPlus, Play } from 'lucide-react';

interface AuthEntryProps {
  initialCode?: string;
  defaultMode?: 'login' | 'signup';
  onEnterFamilyCode: (code: string) => void;
}

const HOW_FOUND_OPTIONS = [
  '小红书',
  '微信视频号',
  '家长群 / 朋友推荐',
  'AI 搜索推荐',
  '其他',
];

export function AuthEntry({ defaultMode = 'login', onEnterFamilyCode }: AuthEntryProps) {
  const [mode, setMode] = useState<'login' | 'signup'>(defaultMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [childName, setChildName] = useState('小星星');
  const [howFound, setHowFound] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [childrenToPick, setChildrenToPick] = useState<ChildProfile[] | null>(null);

  const handleLogin = async () => {
    if (!email.trim() || password.length < 6) {
      setError('请输入有效邮箱和至少 6 位密码');
      return;
    }
    setLoading(true);
    setError('');
    setInfo('');
    const res = await signInParent(email, password);
    setLoading(false);
    if (!res.ok) {
      setError(res.error || '登录失败，请检查邮箱或密码');
      return;
    }
    const list = res.children || [];
    if (list.length === 1) {
      onEnterFamilyCode(list[0].family_code);
      return;
    }
    if (list.length > 1) {
      setChildrenToPick(list);
      return;
    }
    // 已登录但名下暂无孩子档案（例如刚完成邮箱确认）：自动创建一个孩子档案
    const created = await addChildProfile(childName, '二年级');
    if (created.ok && created.familyCode) {
      onEnterFamilyCode(created.familyCode);
    } else {
      setError(created.error || '初始化孩子档案失败');
    }
  };

  const handleSignup = async () => {
    if (!email.trim() || password.length < 6) {
      setError('请输入有效邮箱和至少 6 位密码');
      return;
    }
    setLoading(true);
    setError('');
    setInfo('');
    const res = await signUpParent(email, password, childName);
    setLoading(false);
    if (!res.ok) {
      setError(res.error || '注册失败');
      return;
    }
    if (res.needEmailConfirm) {
      setInfo(res.error || '请前往邮箱确认后登录');
      setMode('login');
      return;
    }
    if (res.familyCode) {
      void trackEvent(res.familyCode, 'signup', {
        ref: getRefParam() || 'direct',
        how_found: howFound || '未填写',
      });
      onEnterFamilyCode(res.familyCode);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#DFF5FF] via-[#F7FCFF] to-[#EEFCE2] flex items-center justify-center p-4 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-12 -left-12 w-48 h-48 rounded-full bg-[#FFC800]/15 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-16 -right-12 w-56 h-56 rounded-full bg-[#58CC02]/15 blur-2xl" />

      <div className="max-w-md w-full space-y-4 relative z-10">
        <div className="flex flex-col items-center text-center">
          <div className="relative bg-white border-2 border-slate-200 rounded-2xl px-4 py-2.5 shadow-[0_3px_0_0_rgba(226,232,240,0.95)] mb-2">
            <span className="text-sm font-extrabold text-slate-700">
              嗨！我是星宝，登录家长账号开启专属学习岛吧！
            </span>
            <span className="absolute left-1/2 -bottom-2 -translate-x-1/2 w-3.5 h-3.5 bg-white border-r-2 border-b-2 border-slate-200 rotate-45" />
          </div>

          <MascotSVG mood="welcome" size={140} className="animate-mascot-float my-1" />
          <h1 className="text-3xl font-black text-slate-800 tracking-tight">小星星学习岛</h1>
          <div className="flex flex-wrap items-center justify-center gap-1.5 mt-2">
            <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-white/90 text-slate-700 border border-slate-200">
              小学低年级适用
            </span>
            <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-[#E9F9DB] text-[#3B8C00] border border-[#C5EFA0]">
              每天 20 分钟护眼
            </span>
            <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-[#DFF5FF] text-[#0B6FA4] border border-[#9ADCFB]">
              记错题 · 不刷题海
            </span>
          </div>
        </div>

        {childrenToPick ? (
          <Card className="p-6 space-y-3">
            <div className="text-center font-extrabold text-slate-700">选择要进入的孩子档案</div>
            {childrenToPick.map((c) => (
              <button
                key={c.id}
                onClick={() => onEnterFamilyCode(c.family_code)}
                className="w-full flex items-center justify-between px-4 py-3 rounded-2xl border-2 border-slate-200 hover:border-[#1CB0F6] hover:bg-sky-50 transition-all text-left"
              >
                <div>
                  <div className="font-extrabold text-slate-800">{c.child_name}</div>
                  <div className="text-xs text-slate-400">{c.grade} · 专属码 {c.family_code}</div>
                </div>
                <span className="text-sm font-bold text-[#1CB0F6]">进入 →</span>
              </button>
            ))}
          </Card>
        ) : (
          <div className="space-y-3">
            <button
              onClick={() => onEnterFamilyCode(GUEST_FAMILY_CODE)}
              className="w-full py-3.5 px-4 rounded-2xl bg-[#58CC02] hover:bg-[#4EB802] border-b-4 border-[#46A302] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-sm active:translate-y-[1px] transition-all"
            >
              <Play size={16} className="fill-white" />
              免注册直接免费试玩
            </button>

            <Card className="p-5 space-y-4">
            <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-2xl text-xs font-extrabold">
              <button
                onClick={() => { setMode('login'); setError(''); }}
                className={`py-2 rounded-xl transition-all ${mode === 'login' ? 'bg-white text-[#1CB0F6] shadow-sm' : 'text-slate-500'}`}
              >
                家长登录
              </button>
              <button
                onClick={() => { setMode('signup'); setError(''); }}
                className={`py-2 rounded-xl transition-all ${mode === 'signup' ? 'bg-white text-[#58CC02] shadow-sm' : 'text-slate-500'}`}
              >
                新家庭注册
              </button>
            </div>

            {info && (
              <div className="text-xs font-bold text-emerald-700 bg-emerald-50 border-2 border-emerald-200 rounded-xl p-2.5">
                {info}
              </div>
            )}

            <div className="space-y-3">
                <div className="relative">
                  <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="家长邮箱（用于跨设备同步与数据隔离）"
                    className="w-full rounded-2xl border-2 border-slate-200 bg-slate-50 focus:bg-white focus:border-[#1CB0F6] focus:outline-none pl-10 pr-3 py-2.5 text-sm font-semibold"
                  />
                </div>
                <div className="relative">
                  <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="密码（至少 6 位）"
                    onKeyDown={(e) => { if (e.key === 'Enter') void (mode === 'login' ? handleLogin() : handleSignup()); }}
                    className="w-full rounded-2xl border-2 border-slate-200 bg-slate-50 focus:bg-white focus:border-[#1CB0F6] focus:outline-none pl-10 pr-3 py-2.5 text-sm font-semibold"
                  />
                </div>

                {mode === 'signup' && (
                  <>
                    <div className="relative">
                      <UserPlus size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={childName}
                        onChange={(e) => setChildName(e.target.value)}
                        placeholder="孩子昵称（如：小星星）"
                        className="w-full rounded-2xl border-2 border-slate-200 bg-slate-50 focus:bg-white focus:border-[#58CC02] focus:outline-none pl-10 pr-3 py-2.5 text-sm font-semibold"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold text-slate-500 px-1">从哪知道小星星？（选填）</div>
                      <div className="flex flex-wrap gap-1.5">
                        {HOW_FOUND_OPTIONS.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setHowFound(howFound === opt ? '' : opt)}
                            className={`text-[11px] font-bold px-2.5 py-1 rounded-full border transition-colors ${
                              howFound === opt
                                ? 'bg-[#E9F9DB] text-[#3B8C00] border-[#58CC02]'
                                : 'bg-slate-50 text-slate-500 border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {error && <div className="text-xs font-bold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl p-2 text-center">{error}</div>}

                <Button
                  className="w-full"
                  variant={mode === 'signup' ? 'success' : 'primary'}
                  size="lg"
                  disabled={loading}
                  onClick={() => void (mode === 'login' ? handleLogin() : handleSignup())}
                >
                  <Sparkles size={16} className="mr-1.5 inline" />
                  {loading ? '处理中...' : mode === 'login' ? '登录并同步孩子进度' : '注册并创建专属学习岛'}
                </Button>
                <p className="text-[11px] text-slate-400 text-center leading-relaxed">
                  每个家长账号数据完全隔离，最多支持 3 个孩子档案 · 零广告无第三方追踪 ·{' '}
                  <a
                    href="/privacy.html"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#0B6FA4] underline font-bold"
                  >
                    隐私政策 / Privacy Policy
                  </a>
                </p>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
