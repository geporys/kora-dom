import React, { useEffect, useRef, useState } from 'react';

// All motion shares one rhythm: see --ease, --fast, --base and --slow in index.css.
export const EXIT_MS = 300;

export const reducedMotion = () =>
  typeof window !== 'undefined' &&
  Boolean(window.matchMedia) &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const afterExit = (fn, extra = 0) =>
  window.setTimeout(fn, (reducedMotion() ? 0 : EXIT_MS) + extra);

// Keeps something mounted while it animates out. `shown` switches a frame after mounting,
// so CSS transitions run both ways.
export const usePresence = (open) => {
  const [mounted, setMounted] = useState(open);
  const [shown, setShown] = useState(open);

  useEffect(() => {
    let frame;
    let timer;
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

// Fades content up the first time it scrolls into view.
export const Reveal = ({ as: Tag = 'div', className = '', delay = 0, children, ...rest }) => {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window.IntersectionObserver === 'undefined' || reducedMotion()) {
      setShown(true);
      return undefined;
    }
    const observer = new window.IntersectionObserver(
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
      ref={ref}
      className={`reveal${shown ? ' is-shown' : ''}${className ? ` ${className}` : ''}`}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
      {...rest}
    >
      {children}
    </Tag>
  );
};
