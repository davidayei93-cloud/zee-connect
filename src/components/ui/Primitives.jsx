import { CheckCircle2, Clock, AlertCircle, XCircle, ShieldCheck, X } from 'lucide-react';

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}) {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0';
  const variants = {
    primary: 'bg-[#2563EB] text-white hover:bg-[#1d4ed8]',
    navy: 'bg-[#172B45] text-white hover:bg-[#1e3a5f]',
    secondary: 'bg-white text-[#172033] border border-[#E5EAF1] hover:bg-[#F4F6FA]',
    ghost: 'text-[#172033] hover:bg-[#F4F6FA]',
    danger: 'bg-red-600 text-white hover:bg-red-700',
    success: 'bg-[#16A36A] text-white hover:bg-[#15803d]',
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-xs min-h-[34px]',
    md: 'px-4 py-2 text-sm min-h-[40px]',
    lg: 'px-5 py-2.5 text-sm min-h-[44px]',
  };

  return (
    <button
      type={type}
      className={`${base} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Card({ children, className = '', padding = 'p-6' }) {
  return (
    <div className={`bg-white border border-[#E5EAF1] rounded-lg ${padding} ${className}`}>
      {children}
    </div>
  );
}

export function Input({ label, error, hint, className = '', id, ...props }) {
  const inputId = id || (label ? label.toLowerCase().replace(/[^a-z0-9]+/g, '-') : undefined);
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-[#172033]">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`w-full px-3.5 py-2.5 text-sm text-[#172033] bg-white border rounded-md focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] transition-colors ${
          error ? 'border-red-500' : 'border-[#E5EAF1]'
        } ${className}`}
        {...props}
      />
      {hint && !error && <p className="text-xs text-[#687386]">{hint}</p>}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function Textarea({ label, error, hint, className = '', id, rows = 4, ...props }) {
  const inputId = id || (label ? label.toLowerCase().replace(/[^a-z0-9]+/g, '-') : undefined);
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-[#172033]">
          {label}
        </label>
      )}
      <textarea
        id={inputId}
        rows={rows}
        className={`w-full px-3.5 py-2.5 text-sm text-[#172033] bg-white border rounded-md focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] transition-colors ${
          error ? 'border-red-500' : 'border-[#E5EAF1]'
        } ${className}`}
        {...props}
      />
      {hint && !error && <p className="text-xs text-[#687386]">{hint}</p>}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function Select({ label, error, children, className = '', id, ...props }) {
  const inputId = id || (label ? label.toLowerCase().replace(/[^a-z0-9]+/g, '-') : undefined);
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-[#172033]">
          {label}
        </label>
      )}
      <select
        id={inputId}
        className={`w-full px-3.5 py-2.5 text-sm text-[#172033] bg-white border rounded-md focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] transition-colors ${
          error ? 'border-red-500' : 'border-[#E5EAF1]'
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function StatusTag({ status, label }) {
  const normalized = String(status || '').toLowerCase();
  let tone = 'text-[#687386] bg-[#F4F6FA] border-[#E5EAF1]';
  let Icon = Clock;

  if (
    ['approved', 'valid', 'accepted', 'completed', 'published', 'active'].includes(normalized)
  ) {
    tone = 'text-[#16A36A] bg-[#16A36A]/8 border-[#16A36A]/25';
    Icon = CheckCircle2;
  } else if (
    ['pending_review', 'pending', 'submitted', 'under_review', 'in_progress', 'shortlisted', 'interview'].includes(
      normalized
    )
  ) {
    tone = 'text-[#2563EB] bg-[#2563EB]/8 border-[#2563EB]/25';
    Icon = Clock;
  } else if (['revision_requested', 'not_submitted', 'paused', 'flagged'].includes(normalized)) {
    tone = 'text-amber-700 bg-amber-50 border-amber-200';
    Icon = AlertCircle;
  } else if (['rejected', 'revoked', 'suspended', 'withdrawn', 'declined', 'removed', 'closed'].includes(normalized)) {
    tone = 'text-red-700 bg-red-50 border-red-200';
    Icon = XCircle;
  }

  const displayLabel =
    label ||
    normalized
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded border whitespace-nowrap shrink-0 ${tone}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{displayLabel}</span>
    </span>
  );
}

export function VerifiedBadge({ verified, label = 'Verified' }) {
  if (!verified) return null;
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#16A36A] whitespace-nowrap shrink-0">
      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
}

export function DemoIndicator({ isDemo }) {
  if (!isDemo) return null;
  return (
    <span className="text-xs font-medium text-[#687386] whitespace-nowrap shrink-0">
      Demo Record
    </span>
  );
}

export function Modal({ open, onClose, title, children, maxWidth = 'max-w-xl' }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#172033]/50">
      <div className={`w-full ${maxWidth} bg-white border border-[#E5EAF1] rounded-lg max-h-[90vh] flex flex-col`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5EAF1]">
          <h3 className="text-base font-semibold text-[#172033]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-[#687386] hover:text-[#172033] rounded-md hover:bg-[#F4F6FA]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="bg-white border border-[#E5EAF1] rounded-lg p-10 text-center">
      {Icon && (
        <div className="mx-auto mb-3 w-10 h-10 rounded-md bg-[#F4F6FA] border border-[#E5EAF1] flex items-center justify-center text-[#687386]">
          <Icon className="w-5 h-5" />
        </div>
      )}
      <h3 className="text-base font-semibold text-[#172033] mb-1">{title}</h3>
      <p className="text-sm text-[#687386] max-w-md mx-auto mb-5">{description}</p>
      {action}
    </div>
  );
}

export function LoadingRows({ count = 4 }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="h-20 bg-white border border-[#E5EAF1] rounded-lg animate-pulse"
        />
      ))}
    </div>
  );
}
