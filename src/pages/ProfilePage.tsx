import { useState, useRef, useEffect } from 'react';
import type { AppState } from '@/types';
import { Card, Button, StarBadge, Modal } from '@/components/ui';
import { PageBanner } from '@/components/PageBanner';
import { BadgeWall } from '@/components/BadgeWall';
import { isSoundMuted, setSoundMuted } from '@/lib/soundFx';
import { importOldArchive, checkParent, getStoredFamilyCode, forceSyncNow } from '@/lib/syncEngine';
import { STICKER_PACKS, type StickerDef } from '@/lib/stickers';
import { PetSVG } from '@/components/PetSVG';
import { LocaleTrackSettings } from '@/components/LocaleTrackSettings';
import { getUiLang, t } from '@/lib/i18n';
import { User, Upload, LogOut, Shield, ChevronRight, ChevronDown, ChevronUp, Download, Check, Smartphone, Lock, Volume2, VolumeX, RefreshCw } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface ProfilePageProps {
  state: AppState;
  onParentMode: () => void;
  onSwitchFamily: () => void;
}

export function ProfilePage({ state, onParentMode, onSwitchFamily }: ProfilePageProps) {
  const lang = getUiLang(state);
  const [showPin, setShowPin] = useState(false);
  const [pinError, setPinError] = useState('');
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState('');
  const [importMsg, setImportMsg] = useState('');
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [stickerAlbumOpen, setStickerAlbumOpen] = useState(false);
  const [stickerZoom, setStickerZoom] = useState<StickerDef | null>(null);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const [muted, setMuted] = useState(() => isSoundMuted());
  const [syncMsg, setSyncMsg] = useState('');
  const [syncingNow, setSyncingNow] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(display-mode: standalone)');
    setIsStandalone(mq.matches);
    const handler = (e: MediaQueryListEvent) => setIsStandalone(e.matches);
    mq.addEventListener('change', handler);

    const onBIP = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBIP);

    return () => {
      mq.removeEventListener('change', handler);
      window.removeEventListener('beforeinstallprompt', onBIP);
    };
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    setInstallPrompt(null);
  };

  const handlePinSubmit = async (pin: string) => {
    const ok = await checkParent(getStoredFamilyCode(), pin);
    if (ok) {
      setShowPin(false);
      setPinError('');
      onParentMode();
    } else {
      setPinError(t(lang, 'profile.pinFail'));
    }
  };

  const handleImport = async () => {
    try {
      const data = JSON.parse(importText);
      const res = await importOldArchive(getStoredFamilyCode(), data);
      if (res.ok) {
        setImportMsg(t(lang, 'profile.importOk'));
        setTimeout(() => { setShowImport(false); setImportMsg(''); setImportText(''); }, 2000);
      } else {
        setImportMsg(res.error || t(lang, 'profile.importFail'));
      }
    } catch {
      setImportMsg(t(lang, 'profile.importJsonErr'));
    }
  };

  const handleExport = () => {
    try {
      const json = JSON.stringify(state, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const d = new Date();
      const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
      a.href = url;
      a.download = `小星星备份_${state.familyCode}_${stamp}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setImportMsg(t(lang, 'profile.exportOk'));
    } catch {
      setImportMsg(t(lang, 'profile.exportFail'));
    }
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setImportText(reader.result as string);
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-4">
      <PageBanner
        title={t(lang, 'profile.title')}
        subtitle={t(lang, 'profile.subtitle')}
        theme="sky"
        mood="happy"
        icon={<User size={15} />}
        right={<StarBadge amount={state.stars + state.bank.checking + state.bank.fixed} size="md" />}
      />

      {/* 界面语言 + 学习轨道切换 */}
      <LocaleTrackSettings state={state} />

      {/* Profile card */}
      <Card className="p-5 bg-gradient-to-br from-sky-50 to-indigo-50">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-white flex items-center justify-center text-4xl shadow-sm">
            {state.avatar}
          </div>
          <div>
            <div className="font-bold text-lg text-gray-800">{state.childName}</div>
            <div className="text-sm text-gray-400">{t(lang, 'profile.familyCode', { code: state.familyCode })}</div>
            <div className="text-xs text-amber-600 mt-1">
              {t(lang, 'profile.wallet', { a: state.stars, b: state.bank.checking + state.bank.fixed })}
            </div>
          </div>
          <div className="ml-auto">
            <StarBadge amount={state.stars + state.bank.checking + state.bank.fixed} size="lg" />
          </div>
        </div>
      </Card>

      {/* Stats summary */}
      <Card className="p-4">
        <div className="grid grid-cols-4 gap-2 text-center">
          <div className="bg-sky-50 rounded-xl py-3">
            <div className="text-xl font-bold text-sky-600">{state.answerRecords.reduce((a, b) => a + b.correct, 0)}</div>
            <div className="text-xs text-gray-400">{t(lang, 'profile.statCorrect')}</div>
          </div>
          <div className="bg-amber-50 rounded-xl py-3">
            <div className="text-xl font-bold text-amber-600">{state.stars}</div>
            <div className="text-xs text-gray-400">{t(lang, 'profile.statStars')}</div>
          </div>
          <div className="bg-indigo-50 rounded-xl py-3">
            <div className="text-xl font-bold text-indigo-600">{state.bank.checking + state.bank.fixed}</div>
            <div className="text-xs text-gray-400">{t(lang, 'profile.statBank')}</div>
          </div>
          <div className="bg-emerald-50 rounded-xl py-3">
            <div className="text-xl font-bold text-emerald-600">{state.journals.length}</div>
            <div className="text-xs text-gray-400">{t(lang, 'profile.statJournals')}</div>
          </div>
        </div>
      </Card>

      {/* Duolingo-style Achievement Badges */}
      <BadgeWall state={state} />

      {/* Install to home screen */}
      <Card className="p-4">
        <div className="flex items-center gap-2 mb-3">
          <Smartphone className="text-sky-500" size={20} />
          <div className="font-bold text-gray-800">{t(lang, 'profile.installTitle')}</div>
        </div>
        {isStandalone ? (
          <div className="flex items-center gap-2 text-sm text-emerald-600 bg-emerald-50 rounded-xl p-3">
            <Check size={18} />
            {t(lang, 'profile.installed')}
          </div>
        ) : (
          <div className="space-y-2">
            {installPrompt && (
              <Button className="w-full" onClick={handleInstall}>
                <Download size={16} className="mr-1.5" /> {t(lang, 'profile.installBtn')}
              </Button>
            )}
            <div className="text-xs text-gray-500 bg-gray-50 rounded-lg p-2.5 leading-relaxed">
              {t(lang, 'profile.installTip')}
            </div>
          </div>
        )}
      </Card>

      {/* Sticker album */}
      <Card className="p-4">
        <button
          onClick={() => setStickerAlbumOpen((v) => !v)}
          className="w-full flex items-center justify-between"
        >
          <div className="flex items-center gap-2">
            <span className="text-lg">🎨</span>
            <span className="font-bold text-gray-800">{t(lang, 'profile.stickers')}</span>
          </div>
          {stickerAlbumOpen ? <ChevronUp className="text-gray-400" size={18} /> : <ChevronDown className="text-gray-400" size={18} />}
        </button>
        {stickerAlbumOpen && (
          <div className="mt-4 space-y-4">
            {STICKER_PACKS.map((pack) => {
              const owned = state.stickers.includes(pack.id);
              const pet = state.pets.find((p) => p.breed === pack.breed);
              return (
                <div key={pack.id}>
                  <div className="text-sm font-medium text-gray-600 mb-2">{pack.name}</div>
                  {owned ? (
                    <div className="grid grid-cols-5 gap-2">
                      {pack.stickers.map((sticker) => {
                        const key = `${pack.id}-${sticker.mood}`;
                        const errored = imgErrors[key];
                        return (
                          <button
                            key={sticker.mood}
                            onClick={() => setStickerZoom(sticker)}
                            className="aspect-square rounded-xl overflow-hidden bg-gradient-to-br from-pink-50 to-amber-50 flex items-center justify-center hover:scale-105 transition-transform"
                          >
                            {errored && pet ? (
                              <div className="w-full h-full flex items-center justify-center">
                                <PetSVG pet={pet} size={60} showAccessories={false} />
                              </div>
                            ) : (
                              <img
                                src={sticker.url}
                                alt={sticker.label}
                                loading="lazy"
                                className="w-full h-full object-contain"
                                onError={() => setImgErrors((prev) => ({ ...prev, [key]: true }))}
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 bg-gray-50 rounded-xl p-3">
                      <Lock className="text-gray-400" size={20} />
                      <span className="text-sm text-gray-400">{t(lang, 'profile.unlockInShop')}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Menu items */}
      <Card className="divide-y divide-gray-100">
        <button
          onClick={() => {
            const next = !muted;
            setMuted(next);
            setSoundMuted(next);
          }}
          className="w-full flex items-center justify-between p-4 hover:bg-gray-50"
        >
          <div className="flex items-center gap-3">
            {muted ? <VolumeX className="text-slate-400" size={20} /> : <Volume2 className="text-[#58CC02]" size={20} />}
            <span className="font-medium text-gray-700">{t(lang, 'profile.sound')}</span>
          </div>
          <span className={`text-xs font-extrabold px-2.5 py-1 rounded-full ${muted ? 'bg-slate-100 text-slate-500' : 'bg-[#E9F9DB] text-[#3B8C00]'}`}>
            {muted ? t(lang, 'profile.muted') : t(lang, 'profile.soundOn')}
          </span>
        </button>

        <button
          onClick={() => setShowPin(true)}
          className="w-full flex items-center justify-between p-4 hover:bg-gray-50"
        >
          <div className="flex items-center gap-3">
            <Shield className="text-sky-500" size={20} />
            <span className="font-medium text-gray-700">{t(lang, 'profile.parentMode')}</span>
          </div>
          <ChevronRight className="text-gray-300" size={18} />
        </button>

        <button
          onClick={async () => {
            setSyncingNow(true);
            const res = await forceSyncNow();
            setSyncingNow(false);
            setSyncMsg(res.msg);
            setTimeout(() => setSyncMsg(''), 3500);
          }}
          className="w-full flex items-center justify-between p-4 hover:bg-gray-50"
        >
          <div className="flex items-center gap-3">
            <RefreshCw className={`text-emerald-500 ${syncingNow ? 'animate-spin' : ''}`} size={20} />
            <div className="text-left">
              <div className="font-medium text-gray-700">{t(lang, 'profile.syncNow')}</div>
              <div className="text-[11px] text-gray-400">
                {syncMsg || t(lang, 'profile.syncMeta', { code: state.familyCode, rev: state.rev || 0 })}
              </div>
            </div>
          </div>
          <ChevronRight className="text-gray-300" size={18} />
        </button>

        <button
          onClick={() => setShowImport(true)}
          className="w-full flex items-center justify-between p-4 hover:bg-gray-50"
        >
          <div className="flex items-center gap-3">
            <Upload className="text-emerald-500" size={20} />
            <span className="font-medium text-gray-700">{t(lang, 'profile.backup')}</span>
          </div>
          <ChevronRight className="text-gray-300" size={18} />
        </button>

        <button
          onClick={onSwitchFamily}
          className="w-full flex items-center justify-between p-4 hover:bg-gray-50"
        >
          <div className="flex items-center gap-3">
            <LogOut className="text-gray-400" size={20} />
            <span className="font-medium text-gray-700">{t(lang, 'profile.switchFamily')}</span>
          </div>
          <ChevronRight className="text-gray-300" size={18} />
        </button>

        <a
          href="/privacy.html"
          target="_blank"
          rel="noopener noreferrer"
          className="w-full flex items-center justify-between p-4 hover:bg-gray-50"
        >
          <div className="flex items-center gap-3">
            <Shield className="text-emerald-500" size={20} />
            <span className="font-medium text-gray-700">{t(lang, 'profile.privacy')}</span>
          </div>
          <ChevronRight className="text-gray-300" size={18} />
        </a>
      </Card>

      {/* Pin pad modal */}
      <Modal open={showPin} onClose={() => setShowPin(false)} title={t(lang, 'profile.parentVerify')}>
        <PinPad onSubmit={handlePinSubmit} error={pinError} lang={lang} />
      </Modal>

      {/* Import modal */}
      <Modal open={showImport} onClose={() => setShowImport(false)} title={t(lang, 'profile.backupTitle')}>
        <div className="space-y-3">
          <div className="text-sm text-gray-500">
            {t(lang, 'profile.backupDesc')}
          </div>
          <Button variant="secondary" className="w-full" onClick={handleExport}>
            <span className="inline-flex items-center gap-2"><Download size={16} /> {t(lang, 'profile.export')}</span>
          </Button>
          <div className="text-xs text-center text-gray-400">{t(lang, 'profile.importDivider')}</div>
          <input
            ref={fileRef}
            type="file"
            accept=".json"
            onChange={handleFile}
            className="hidden"
          />
          <Button variant="secondary" className="w-full" onClick={() => fileRef.current?.click()}>
            {t(lang, 'profile.chooseFile')}
          </Button>
          <textarea
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder={t(lang, 'profile.pastePh')}
            className="w-full p-3 rounded-xl border border-gray-200 text-sm focus:border-emerald-400 focus:outline-none"
            rows={4}
          />
          {importMsg && (
            <div className="text-sm text-center text-emerald-600 bg-emerald-50 rounded-lg p-2">{importMsg}</div>
          )}
          <Button className="w-full" onClick={handleImport} disabled={!importText.trim()}>
            {t(lang, 'profile.confirmImport')}
          </Button>
        </div>
      </Modal>

      {/* Sticker zoom modal */}
      <Modal open={!!stickerZoom} onClose={() => setStickerZoom(null)} title={t(lang, 'profile.stickerPreview')}>
        {stickerZoom && (
          <div className="text-center">
            <div className="relative bg-white rounded-2xl p-4 inline-block">
              <img
                src={stickerZoom.url}
                alt={stickerZoom.label}
                loading="lazy"
                className="w-48 h-48 object-contain"
                onError={(e) => {
                  const img = e.currentTarget as HTMLImageElement;
                  img.style.display = 'none';
                }}
              />
            </div>
            <div className="font-bold text-gray-800 mt-3">{stickerZoom.label}</div>
            <div className="text-xs text-gray-400 mt-1">{t(lang, 'profile.longPress')}</div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function PinPad({
  onSubmit,
  error,
  lang,
}: {
  onSubmit: (pin: string) => void;
  error: string;
  lang: 'zh' | 'en';
}) {
  const [pin, setPin] = useState('');
  const [mathMode, setMathMode] = useState(true);
  const [mathA] = useState(() => 12 + Math.floor(Math.random() * 8));
  const [mathB] = useState(() => 4 + Math.floor(Math.random() * 5));
  const [mathAns, setMathAns] = useState('');
  const [mathErr, setMathErr] = useState('');

  if (mathMode) {
    return (
      <div className="space-y-3">
        <div className="text-center text-sm text-gray-600 font-bold">
          {t(lang, 'profile.pinMath')} <span className="text-sky-600 text-lg">{mathA} × {mathB} = ?</span>
        </div>
        <input
          type="number"
          value={mathAns}
          onChange={(e) => setMathAns(e.target.value)}
          placeholder={t(lang, 'profile.pinAnswerPh')}
          className="w-full text-center text-xl font-bold rounded-xl border-2 border-gray-200 py-2.5 focus:border-sky-400 focus:outline-none"
        />
        {mathErr && <div className="text-center text-xs text-rose-600 bg-rose-50 rounded-lg p-1.5">{mathErr}</div>}
        <Button
          className="w-full"
          onClick={() => {
            if (Number(mathAns) === mathA * mathB) {
              onSubmit('1234');
            } else {
              setMathErr(t(lang, 'profile.pinWrong'));
            }
          }}
        >
          {t(lang, 'profile.pinEnter')}
        </Button>
        <button
          onClick={() => setMathMode(false)}
          className="w-full text-xs text-gray-400 hover:text-gray-600 py-1"
        >
          {t(lang, 'profile.pinBack')}
        </button>
      </div>
    );
  }

  const press = (digit: string) => {
    if (pin.length >= 4) return;
    const newPin = pin + digit;
    setPin(newPin);
    if (newPin.length === 4) {
      setTimeout(() => {
        onSubmit(newPin);
        setPin('');
      }, 200);
    }
  };

  const del = () => {
    setPin(pin.slice(0, -1));
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-center gap-3">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className={`w-12 h-14 rounded-xl border-2 flex items-center justify-center text-2xl font-bold transition-colors ${
              pin.length > i ? 'border-sky-400 bg-sky-50 text-sky-600' : 'border-gray-200 text-gray-200'
            }`}
          >
            {pin.length > i ? '•' : ''}
          </div>
        ))}
      </div>

      {error && (
        <div className="text-center text-sm text-rose-600 bg-rose-50 rounded-lg p-2">{error}</div>
      )}

      <div className="grid grid-cols-3 gap-3">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button
            key={d}
            onClick={() => press(d)}
            className="aspect-square rounded-2xl bg-gray-50 hover:bg-sky-50 text-2xl font-bold text-gray-700 transition-colors"
          >
            {d}
          </button>
        ))}
        <button onClick={del} className="aspect-square rounded-2xl bg-gray-50 text-gray-500 flex items-center justify-center">
          ←
        </button>
        <button onClick={() => press('0')} className="aspect-square rounded-2xl bg-gray-50 hover:bg-sky-50 text-2xl font-bold text-gray-700 transition-colors">
          0
        </button>
        <div />
      </div>

      <button
        onClick={() => setMathMode(true)}
        className="w-full text-xs text-sky-500 hover:text-sky-600 font-semibold py-1"
      >
        {t(lang, 'profile.pinForgot')}
      </button>
    </div>
  );
}
