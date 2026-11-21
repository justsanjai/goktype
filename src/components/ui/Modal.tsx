'use client';

import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  size?: 'md' | 'lg';
  children: React.ReactNode;
  footer?: React.ReactNode;
}

const EXIT_MS = 180;

/**
 * Shared animated dialog: fades/scales in, animates out before unmounting,
 * closes on Escape or backdrop click, locks page scroll and restores focus.
 */
export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  size = 'md',
  children,
  footer,
}) => {
  const [mounted, setMounted] = useState(isOpen);
  const [closing, setClosing] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Mount immediately on open; delay unmount on close so the exit animation plays.
  // This is the "adjust state while rendering" pattern rather than an effect.
  const [prevOpen, setPrevOpen] = useState(isOpen);
  if (prevOpen !== isOpen) {
    setPrevOpen(isOpen);
    if (isOpen) {
      setMounted(true);
      setClosing(false);
    } else if (mounted) {
      setClosing(true);
    }
  }

  useEffect(() => {
    if (!closing) return;
    const t = setTimeout(() => {
      setMounted(false);
      setClosing(false);
    }, EXIT_MS);
    return () => clearTimeout(t);
  }, [closing]);

  useEffect(() => {
    if (!isOpen) return;
    restoreFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const raf = requestAnimationFrame(() => panelRef.current?.focus());

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      cancelAnimationFrame(raf);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey, true);
      restoreFocusRef.current?.focus?.();
    };
  }, [isOpen]);

  if (!mounted) return null;
  const state = closing ? 'closing' : 'open';

  return (
    <div
      data-state={state}
      className="modal-backdrop fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/55 backdrop-blur-md"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        data-state={state}
        className={`modal-panel relative w-full ${
          size === 'lg' ? 'sm:max-w-3xl' : 'sm:max-w-2xl'
        } max-h-[92vh] sm:max-h-[85vh] flex flex-col rounded-t-3xl sm:rounded-3xl border border-[var(--line)] bg-[var(--bg-color)] text-[var(--text-color)] shadow-[0_40px_120px_-20px_rgba(0,0,0,0.7)] outline-none overflow-hidden`}
      >
        {/* accent hairline */}
        <div className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[var(--main-color)]/60 to-transparent" />

        <header className="flex items-center justify-between gap-4 px-6 pt-6 pb-4">
          <div className="flex items-center gap-3 min-w-0">
            {icon && (
              <div className="grid place-items-center w-10 h-10 rounded-2xl bg-[var(--main-soft)] text-[var(--main-color)] shrink-0">
                {icon}
              </div>
            )}
            <div className="min-w-0">
              <h2 className="font-display text-lg font-semibold tracking-tight truncate">{title}</h2>
              {subtitle && <p className="text-xs text-[var(--sub-color)] truncate">{subtitle}</p>}
            </div>
          </div>
          <button
            onClick={onClose}
            className="grid place-items-center w-9 h-9 rounded-xl text-[var(--sub-color)] hover:text-[var(--text-color)] hover:bg-[var(--surface)] transition-colors"
            aria-label="Close"
          >
            <X className="w-[18px] h-[18px]" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-6 pb-6">{children}</div>

        {footer && (
          <footer className="flex items-center justify-between gap-3 px-6 py-4 border-t border-[var(--line)] bg-[var(--surface)]">
            {footer}
          </footer>
        )}
      </div>
    </div>
  );
};
