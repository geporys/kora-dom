import { useEffect, useRef, type KeyboardEvent, type RefObject } from 'react';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), textarea, select, iframe, [tabindex]:not([tabindex="-1"])';

let locks = 0;

// The page keeps room for the scroll bar (scrollbar-gutter in styles.css), so nothing jumps.
export const lockScroll = () => {
  locks += 1;
  document.documentElement.classList.add('is-locked');
};
export const unlockScroll = () => {
  locks = Math.max(0, locks - 1);
  if (!locks) document.documentElement.classList.remove('is-locked');
};

export const isLocked = () => locks > 0;

// Modal behaviour: locks page scroll, moves focus to the dialog, keeps Tab inside, closes on
// Escape and returns focus to where it was when the dialog closes. The panel needs tabIndex={-1}.
export const useDialog = (panelRef: RefObject<HTMLElement | null>, onClose: () => void) => {
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    lockScroll();
    panelRef.current?.focus({ preventScroll: true });
    return () => {
      unlockScroll();
      previous?.focus?.({ preventScroll: true });
    };
  }, [panelRef]);

  return (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      closeRef.current();
      return;
    }
    if (e.key !== 'Tab' || !panelRef.current) return;
    const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
      (el) => el.offsetParent !== null || el === document.activeElement
    );
    if (!items.length) return;
    const [first, last] = [items[0], items[items.length - 1]];
    const atStart = document.activeElement === first || document.activeElement === panelRef.current;
    if (e.shiftKey && atStart) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };
};
