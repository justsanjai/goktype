'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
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

  // At the top of the page, so the dialog does not take on the colours of the block it was opened from.
  return createPortal(
    <div
      data-state={state}
      className="modal-backdrop fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/60"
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
        } max-h-[92vh] sm:max-h-[85vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[var(--bg-color)] text-[var(--text-color)] !outline-none overflow-hidden`}
      >
        <header className="field mb-5 flex items-center justify-between gap-4 px-6 py-5">
          <div className="flex items-center gap-3 min-w-0">
            {icon}
            <div className="min-w-0">
              <h2 className="truncate text-2xl font-extrabold leading-tight tracking-[-0.02em]">{title}</h2>
              {subtitle && <p className="truncate text-[15px]">{subtitle}</p>}
            </div>
          </div>
          <button
            onClick={onClose}
            className="grid place-items-center w-9 h-9 rounded-xl hover:bg-[var(--line)] transition-colors"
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
    </div>,
    document.body
  );
};
