'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Read out for the dialog, and shown at the top unless `bare`. */
  title: string;
  /** No heading or padding: the contents bring their own. */
  bare?: boolean;
  /** Near the top of the screen, for a box whose height changes as you type. */
  top?: boolean;
  className?: string;
  children: React.ReactNode;
}

const EXIT_MS = 180;

/** A dialog. Closes on Escape or a click outside, holds the page still, and gives focus back when it closes. */
export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, bare = false, top = false, className = 'sm:max-w-xl', children }) => {
  const [mounted, setMounted] = useState(isOpen);
  const [closing, setClosing] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Appears at once, but stays until the closing animation has played.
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
    const before = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const raf = requestAnimationFrame(() => {
      const panel = panelRef.current;
      (panel?.querySelector<HTMLElement>('[data-autofocus]') ?? panel)?.focus();
    });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current();
      }
      // Keep Tab inside the dialog.
      if (e.key === 'Tab') {
        const stops = [...(panelRef.current?.querySelectorAll<HTMLElement>('button, a[href], input, select, textarea') ?? [])].filter(
          (el) => el.offsetParent && !el.hasAttribute('disabled')
        );
        const at = stops.indexOf(document.activeElement as HTMLElement);
        const next = e.shiftKey ? (at <= 0 ? stops.at(-1) : null) : at === stops.length - 1 ? stops[0] : null;
        if (next) {
          e.preventDefault();
          next.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      cancelAnimationFrame(raf);
      document.body.style.overflow = overflow;
      window.removeEventListener('keydown', onKey, true);
      before?.focus?.({ preventScroll: true });
    };
  }, [isOpen]);

  if (!mounted) return null;
  const state = closing ? 'closing' : 'open';
  const close = (
    <button onClick={onClose} className="icon-btn" aria-label="Close">
      <X className="h-5 w-5" />
    </button>
  );

  return createPortal(
    <div
      data-state={state}
      className={`modal-backdrop fixed inset-0 z-50 flex justify-center bg-black/40 sm:p-6 ${top ? 'items-start sm:pt-[12vh]' : 'items-end sm:items-center'}`}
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
        className={`modal-panel relative flex max-h-[92dvh] w-full flex-col overflow-hidden bg-[var(--bg-color)] text-[var(--text-color)] shadow-2xl !outline-none sm:max-h-[84dvh] sm:rounded-[28px] ${
          top ? 'rounded-b-[28px]' : 'rounded-t-[28px]'
        } ${className}`}
      >
        {bare ? (
          children
        ) : (
          <>
            <div className="flex items-center justify-between gap-4 py-4 pl-7 pr-4">
              <h2 className="title-sm !text-xl">{title}</h2>
              {close}
            </div>
            <div className="flex-1 overflow-y-auto px-7 pb-7">{children}</div>
          </>
        )}
      </div>
    </div>,
    document.body
  );
};
