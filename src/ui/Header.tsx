import { useEffect, useRef, useState } from 'react';
import { CONTACT_PHONE_LINK } from '../content/contacts';
import { usePresence } from '../lib/motion';
import { useDialog } from '../lib/dialog';
import { PhoneLink } from './bits';
import { Close, Menu, Phone } from './icons';
import { Logo } from './Logo';

export const NAV = [
  { href: '#homes', label: 'Проекты' },
  { href: '#lumber', label: 'Пиломатериалы' },
  { href: '#about', label: 'О компании' },
  { href: '#advantages', label: 'Преимущества' },
  { href: '#questions', label: 'Вопросы' },
  { href: '#contacts', label: 'Контакты' },
];

const MenuPanel = ({ shown, onClose }: { shown: boolean; onClose: () => void }) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const onKeyDown = useDialog(panelRef, onClose);
  return (
    <div
      ref={panelRef}
      className={`menu${shown ? ' is-shown' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Меню"
      tabIndex={-1}
      onKeyDown={onKeyDown}
    >
      <div className="menu__head">
        <Logo />
        <button type="button" className="icon-btn" aria-label="Закрыть меню" onClick={onClose}>
          <Close size={24} />
        </button>
      </div>
      <nav className="menu__nav" aria-label="Разделы">
        {NAV.map((item, i) => (
          <a
            key={item.href}
            href={item.href}
            onClick={onClose}
            style={{ transitionDelay: `${60 + i * 40}ms` }}
          >
            {item.label}
          </a>
        ))}
      </nav>
      <PhoneLink className="btn btn--light" />
    </div>
  );
};

export const Header = () => {
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const [mounted, shown] = usePresence(open);

  // The bar leaves while the page scrolls down and is back on the way up.
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 6) return;
      setHidden(y > last && y > 160);
      last = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      <header className={`header${hidden && !open ? ' is-hidden' : ''}`}>
        <a className="header__logo" href="#top" aria-label="KORA DOM — в начало">
          <Logo />
        </a>
        <nav className="header__nav" aria-label="Разделы">
          {NAV.map((item) => (
            <a key={item.href} href={item.href}>
              {item.label}
            </a>
          ))}
        </nav>
        <PhoneLink className="header__phone" />
        <a className="btn btn--primary btn--small header__order" href="#order">
          Оставить заявку
        </a>
        <a className="icon-btn header__call" href={CONTACT_PHONE_LINK} aria-label="Позвонить">
          <Phone size={22} />
        </a>
        <button
          type="button"
          className="icon-btn header__burger"
          aria-label="Открыть меню"
          aria-expanded={open}
          onClick={() => setOpen(true)}
        >
          <Menu size={24} />
        </button>
      </header>
      {mounted && <MenuPanel shown={shown} onClose={() => setOpen(false)} />}
    </>
  );
};
