import React, { useEffect, useCallback, useId } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { AnimatePresence, m } from 'framer-motion';
import { useFocusTrap } from '../../hooks/useFocusTrap';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  headerMeta?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  children: React.ReactNode;
  footer?: React.ReactNode;
  closeOnBackdrop?: boolean;
  showCloseButton?: boolean;
  className?: string;
  zIndex?: string;
  /** Element id to anchor into (e.g. 'staff-content-region'): the modal portals there and fills it, like the attendees list. */
  anchorId?: string;
  /** Optional mobile-only (< md) full-panel layout when a modal has a dedicated mobile reconstruction. */
  customMobileLayout?: React.ReactNode;
}

const SIZE_CLASSES: Record<NonNullable<ModalProps['size']>, string> = {
  sm: 'max-w-sm',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
  full: 'max-w-6xl',
};

const backdropVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
};

const panelVariants = {
  hidden: { opacity: 0, scale: 0.96, y: 8 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { type: 'spring' as const, damping: 26, stiffness: 360 },
  },
  exit: { opacity: 0, scale: 0.96, y: 8, transition: { duration: 0.15 } },
};

export default function Modal({
  open,
  onClose,
  title,
  subtitle,
  headerMeta,
  size = 'md',
  children,
  footer,
  closeOnBackdrop = true,
  showCloseButton = true,
  className = '',
  zIndex = 'z-50',
  anchorId,
  customMobileLayout,
}: ModalProps) {
  const titleId = useId();
  const trapRef = useFocusTrap<HTMLDivElement>(open);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    },
    [onClose],
  );

  useEffect(() => {
    if (open) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [open, handleKeyDown]);

  const content = (
    <AnimatePresence>
      {open && (
        // Anchored mode mirrors the attendees-list layout: fills the content region
        // below its 4.25rem header, z below the sidebar so its toggle stays usable.
        <div className={anchorId
          ? 'absolute max-sm:fixed inset-x-0 bottom-0 top-[4.25rem] max-sm:top-[3.15rem] z-20 max-sm:z-[45] flex p-1.5 sm:p-3'
          : `fixed inset-0 ${zIndex} flex items-center justify-center p-4`}>
          {/* Backdrop */}
          <m.div
            className="absolute inset-0 bg-black/30 backdrop-blur-[2px]"
            variants={backdropVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
            transition={{ duration: 0.2 }}
          >
            {closeOnBackdrop && (
              <button type="button" aria-label="Close modal" className="absolute inset-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-400" onClick={onClose} />
            )}
          </m.div>

          {/* Panel */}
          <m.div
            ref={trapRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? titleId : undefined}
            aria-label={title ? undefined : 'Dialog'}
            tabIndex={-1}
            className={`relative ${anchorId ? 'flex h-full w-full flex-col' : `w-full ${SIZE_CLASSES[size]}`} overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl focus:outline-none ${className}`}
            variants={panelVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            {customMobileLayout && (
              <div className="flex h-full w-full flex-col overflow-hidden md:hidden">
                {customMobileLayout}
              </div>
            )}

            <div className={customMobileLayout ? 'hidden md:flex md:h-full md:w-full md:flex-col md:overflow-hidden' : ' contents'}>
              {/* Header */}
              {(title || showCloseButton) && (
                <div className="flex flex-wrap items-start gap-4 border-b border-slate-100 px-6 py-5">
                  <div className="min-w-0 flex-1">
                    {title && (
                      <h2 id={titleId} className="text-lg font-bold text-slate-900">{title}</h2>
                    )}
                    {subtitle && (
                      <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
                    )}
                  </div>
                  {headerMeta && (
                    <div className="order-3 w-full sm:order-none sm:w-auto">{headerMeta}</div>
                  )}
                  {showCloseButton && (
                    <button
                      type="button"
                      onClick={onClose}
                      aria-label="Close"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
                    >
                      <X size={18} />
                    </button>
                  )}
                </div>
              )}

              {/* Body */}
              <div className={`${anchorId ? 'flex-1' : 'max-h-[65vh]'} overflow-y-auto px-6 py-5`}>{children}</div>

              {/* Footer */}
              {footer && (
                <div className="flex items-center justify-end gap-3 border-t border-slate-100 bg-slate-50/50 px-6 py-4">
                  {footer}
                </div>
              )}
            </div>
          </m.div>
        </div>
      )}
    </AnimatePresence>
  );

  if (anchorId) return createPortal(content, document.getElementById(anchorId) || document.body);
  return content;
}
