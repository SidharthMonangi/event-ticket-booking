import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-brand text-white shadow-sm hover:bg-brand-strong focus-visible:ring-brand/30',
  secondary: 'border border-line bg-surface text-ink shadow-xs hover:bg-canvas focus-visible:ring-brand/20',
  danger: 'bg-danger text-white shadow-sm hover:bg-danger/90 focus-visible:ring-danger/30',
  ghost: 'text-ink-muted hover:bg-canvas hover:text-ink focus-visible:ring-brand/20',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

export function Button({ variant = 'primary', className = '', type = 'button', ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition outline-none focus-visible:ring-4 disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}
