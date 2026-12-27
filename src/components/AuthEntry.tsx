import { useState } from 'react';
import type { UiLang } from '@/types';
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
import { t } from '@/lib/i18n';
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
  const [lang, setLang] = useState<UiLang>(() => {
    try {
      return localStorage.getItem('lsl_ui_lang') === 'en' ? 'en' : 'zh';
    } catch {
      return 'zh';
    }
  });
  const [mode, setMode] = useState<'login' | 'signup'>(defaultMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [childName, setChildName] = useState('小星星');
  const [howFound, setHowFound] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [childrenToPick, setChildrenToPick] = useState<ChildProfile[] | null>(null);

  const toggleLang = () => {
    setLang((prev) => {
      const next: UiLang = prev === 'zh' ? 'en' : 'zh';
      try {
        localStorage.setItem('lsl_ui_lang', next);
      } catch {
        // ignore storage error
      }
      return next;
    });
  };

  const handleLogin = async () => {
    if (!email.trim() || password.length < 6) {
      setError(t(lang, 'auth.errEmail'));
      return;
    }
    setLoading(true);
    setError('');
    setInfo('');
    const res = await signInParent(email, password);
    setLoading(false);
    if (!res.ok) {
      setError(res.error || t(lang, 'auth.errLogin'));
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
      setError(created.error || t(lang, 'auth.errInit'));
    }
  };

  const handleSignup = async () => {
    if (!email.trim() || password.length < 6) {
      setError(t(lang, 'auth.errEmail'));
      return;
    }
    setLoading(true);
    setError('');
    setInfo('');
    const res = await signUpParent(email, password, childName);
    setLoading(false);
    if (!res.ok) {
      setError(res.error || t(lang, 'auth.errSignup'));
      return;
    }
    if (res.needEmailConfirm) {
      setInfo(res.error || t(lang, 'auth.confirmEmail'));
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

      {/* 右上角轻量 中 / EN 快捷切换 */}
      <button
        type="button"
        onClick={toggleLang}
        aria-label="Switch language"
        className="absolute top-4 right-4 z-20 px-3 py-1.5 rounded-full bg-white/90 border-2 border-slate-200 text-xs font-extrabold text-slate-600 shadow-sm active:scale-95 transition-transform"
      >
        <span className={lang === 'zh' ? 'text-[#1CB0F6]' : 'text-slate-400'}>中</span>
        <span className="mx-1 text-slate-300">/</span>
        <span className={lang === 'en' ? 'text-[#1CB0F6]' : 'text-slate-400'}>EN</span>
      </button>

      <div className="max-w-md w-full space-y-4 relative z-10">
        <div className="flex flex-col items-center text-center">
          <div className="relative bg-white border-2 border-slate-200 rounded-2xl px-4 py-2.5 shadow-[0_3px_0_0_rgba(226,232,240,0.95)] mb-2">
            <span className="text-sm font-extrabold text-slate-700">
              {t(lang, 'auth.bubble')}
            </span>
            <span className="absolute left-1/2 -bottom-2 -translate-x-1/2 w-3.5 h-3.5 bg-white border-r-2 border-b-2 border-slate-200 rotate-45" />
          </div>

          <MascotSVG mood="welcome" size={140} className="animate-mascot-float my-1" />
          <h1 className="text-3xl font-black text-slate-800 tracking-tight">{t(lang, 'auth.title')}</h1>
          <div className="flex flex-wrap items-center justify-center gap-1.5 mt-2">
            <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-white/90 text-slate-700 border border-slate-200">
              {t(lang, 'auth.tag1')}
            </span>
            <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-[#E9F9DB] text-[#3B8C00] border border-[#C5EFA0]">
              {t(lang, 'auth.tag2')}
            </span>
            <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-[#DFF5FF] text-[#0B6FA4] border border-[#9ADCFB]">
              {t(lang, 'auth.tag3')}
            </span>
          </div>
        </div>

        {childrenToPick ? (
          <Card className="p-6 space-y-3">
            <div className="text-center font-extrabold text-slate-700">{t(lang, 'auth.pickChild')}</div>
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
                <span className="text-sm font-bold text-[#1CB0F6]">{t(lang, 'auth.enter')}</span>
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
              {t(lang, 'auth.guest')}
            </button>

            <Card className="p-5 space-y-4">
            <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-2xl text-xs font-extrabold">
              <button
                onClick={() => { setMode('login'); setError(''); }}
                className={`py-2 rounded-xl transition-all ${mode === 'login' ? 'bg-white text-[#1CB0F6] shadow-sm' : 'text-slate-500'}`}
              >
                {t(lang, 'auth.loginTab')}
              </button>
              <button
                onClick={() => { setMode('signup'); setError(''); }}
                className={`py-2 rounded-xl transition-all ${mode === 'signup' ? 'bg-white text-[#58CC02] shadow-sm' : 'text-slate-500'}`}
              >
                {t(lang, 'auth.signupTab')}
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
                    placeholder={t(lang, 'auth.emailPh')}
                    className="w-full rounded-2xl border-2 border-slate-200 bg-slate-50 focus:bg-white focus:border-[#1CB0F6] focus:outline-none pl-10 pr-3 py-2.5 text-sm font-semibold"
                  />
                </div>
                <div className="relative">
                  <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t(lang, 'auth.pwPh')}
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
                        placeholder={t(lang, 'auth.childPh')}
                        className="w-full rounded-2xl border-2 border-slate-200 bg-slate-50 focus:bg-white focus:border-[#58CC02] focus:outline-none pl-10 pr-3 py-2.5 text-sm font-semibold"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold text-slate-500 px-1">{t(lang, 'auth.howFound')}</div>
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
                  {loading ? t(lang, 'auth.processing') : mode === 'login' ? t(lang, 'auth.loginBtn') : t(lang, 'auth.signupBtn')}
                </Button>
                <p className="text-[11px] text-slate-400 text-center leading-relaxed">
                  {t(lang, 'auth.legal')}{' '}
                  <a
                    href="/privacy.html"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#0B6FA4] underline font-bold"
                  >
                    {t(lang, 'auth.privacy')}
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
