import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

// All motion shares one rhythm: see --ease, --fast and --slow in styles.css.
export const EXIT_MS = 320;

export const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const afterExit = (fn: () => void, extra = 0) =>
  window.setTimeout(fn, (reducedMotion() ? 0 : EXIT_MS) + extra);

// Keeps something mounted while it animates out. `shown` switches a frame after mounting,
// so CSS transitions run both ways.
export const usePresence = (open: boolean): [boolean, boolean] => {
  const [mounted, setMounted] = useState(open);
  const [shown, setShown] = useState(open);
  useEffect(() => {
    let frame = 0;
    let timer = 0;
    if (open) {
      setMounted(true);
      frame = window.requestAnimationFrame(() => {
        frame = window.requestAnimationFrame(() => setShown(true));
      });
    } else {
      setShown(false);
      timer = afterExit(() => setMounted(false));
    }
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [open]);
  return [mounted, shown];
};

type RevealProps = {
  as?: 'div' | 'h2' | 'ul' | 'li' | 'article' | 'figure' | 'p';
  className?: string;
  delay?: number;
  children: ReactNode;
  style?: CSSProperties;
};

// Lifts content in the first time it scrolls into view. Without scripts it is simply there.
export const Reveal = ({
  as: Tag = 'div',
  className = '',
  delay = 0,
  style,
  children,
}: RevealProps) => {
  const ref = useRef<HTMLElement | null>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion()) {
      setShown(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShown(true);
          observer.disconnect();
        }
      },
      { rootMargin: '0px 0px -8% 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <Tag
      ref={(el: HTMLElement | null) => {
        ref.current = el;
      }}
      className={`reveal${shown ? ' is-shown' : ''}${className ? ` ${className}` : ''}`}
      style={delay ? { ...style, transitionDelay: `${delay}ms` } : style}
    >
      {children}
    </Tag>
  );
};
