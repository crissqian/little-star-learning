import type { ReactNode } from 'react';

export function Card({ children, className = '', onClick }: { children: ReactNode; className?: string; onClick?: () => void }) {
  return (
    <div
      onClick={onClick}
      className={`bg-white rounded-2xl shadow-sm border border-gray-100 ${onClick ? 'cursor-pointer hover:shadow-md transition-shadow' : ''} ${className}`}
    >
      {children}
    </div>
  );
}

export function StarBadge({ amount, size = 'md' }: { amount: number; size?: 'sm' | 'md' | 'lg' }) {
  const sizes = { sm: 'text-sm px-2 py-0.5', md: 'text-base px-3 py-1', lg: 'text-xl px-4 py-1.5' };
  return (
    <span className={`inline-flex items-center gap-1 bg-gradient-to-r from-amber-400 to-yellow-400 text-white font-bold rounded-full shadow-sm ${sizes[size]}`}>
      ⭐ {amount}
    </span>
  );
}

export function Button({
  children,
  onClick,
  variant = 'primary',
  size = 'md',
  disabled = false,
  className = '',
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'success' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  className?: string;
}) {
  const variants = {
    primary: 'bg-sky-500 hover:bg-sky-600 text-white',
    secondary: 'bg-gray-100 hover:bg-gray-200 text-gray-700',
    success: 'bg-emerald-500 hover:bg-emerald-600 text-white',
    danger: 'bg-rose-500 hover:bg-rose-600 text-white',
    ghost: 'bg-transparent hover:bg-gray-100 text-gray-600',
  };
  const sizes = {
    sm: 'text-sm px-3 py-1.5 rounded-lg',
    md: 'text-base px-4 py-2 rounded-xl',
    lg: 'text-lg px-6 py-3 rounded-xl',
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`font-semibold transition-all active:scale-95 ${variants[variant]} ${sizes[size]} ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
    >
      {children}
    </button>
  );
}

export function ProgressBar({ value, max = 100, color = 'sky', label }: { value: number; max?: number; color?: string; label?: string }) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  const colors: Record<string, string> = {
    sky: 'bg-sky-400',
    green: 'bg-emerald-400',
    yellow: 'bg-amber-400',
    red: 'bg-rose-400',
    purple: 'bg-violet-400',
  };
  return (
    <div className="w-full">
      {label && <div className="text-xs text-gray-500 mb-1 flex justify-between"><span>{label}</span><span>{Math.round(pct)}%</span></div>}
      <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-500 ${colors[color] || colors.sky}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function Modal({ open, onClose, children, title }: { open: boolean; onClose: () => void; children: ReactNode; title?: string }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full mx-4 max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        {title && (
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h3 className="font-bold text-lg text-gray-800">{title}</h3>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">×</button>
          </div>
        )}
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function StatusTag({ status, text }: { status: 'good' | 'warning' | 'danger'; text: string }) {
  const colors = {
    good: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    warning: 'bg-amber-50 text-amber-700 border-amber-200',
    danger: 'bg-rose-50 text-rose-700 border-rose-200',
  };
  return <span className={`inline-block text-xs px-2 py-0.5 rounded-full border ${colors[status]}`}>{text}</span>;
}

export function getPetStatusTags(pet: import('@/types').Pet) {
  const tags: { status: 'good' | 'warning' | 'danger'; text: string }[] = [];
  if (pet.isSick) tags.push({ status: 'danger', text: '生病了' });
  if (pet.hunger > 70) tags.push({ status: 'warning', text: '饿了' });
  else if (pet.hunger < 30) tags.push({ status: 'good', text: '吃饱了' });
  if (pet.thirst > 70) tags.push({ status: 'warning', text: '渴了' });
  if (pet.happiness < 30) tags.push({ status: 'warning', text: '不开心' });
  if (pet.cleanliness < 40) tags.push({ status: 'warning', text: '该洗澡了' });
  if (!pet.accessories?.clothes) tags.push({ status: 'warning', text: '该添衣服了' });
  if (pet.health > 80 && tags.length === 0) tags.push({ status: 'good', text: '健康' });
  return tags;
}
