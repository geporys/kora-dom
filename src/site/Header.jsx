import React, { useEffect, useState } from 'react';
import { ReactComponent as Logo } from './logo.svg';
import { CONTACT_PHONE, CONTACT_PHONE_LINK } from '../contacts';
import { lockScroll, unlockScroll } from './useDialog';
import { usePresence } from './motion';

export const NAV = [
  { href: '#homes', label: 'Проекты' },
  { href: '#lumber', label: 'Пиломатериалы' },
  { href: '#about', label: 'О компании' },
  { href: '#advantages', label: 'Преимущества' },
  { href: '#questions', label: 'Вопросы' },
  { href: '#contacts', label: 'Контакты' },
];

const Header = ({ onOrder }) => {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuMounted, menuShown] = usePresence(menuOpen);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false);
    const onResize = () => window.innerWidth > 960 && setMenuOpen(false);
    lockScroll();
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      unlockScroll();
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <header className={`header${scrolled || menuOpen ? ' header--scrolled' : ''}`}>
        <div className="container header__inner">
          <a
            className="header__logo"
            href="#top"
            aria-label="KORA DOM — в начало"
            onClick={closeMenu}
          >
            <Logo />
          </a>
          <nav className="nav" aria-label="Разделы сайта">
            {NAV.map((item) => (
              <a key={item.href} href={item.href}>
                {item.label}
              </a>
            ))}
          </nav>
          <a className="header__phone" href={CONTACT_PHONE_LINK}>
            {CONTACT_PHONE}
          </a>
          <button type="button" className="btn btn--primary header__cta" onClick={() => onOrder()}>
            Оставить заявку
          </button>
          <button
            type="button"
            className={`burger${menuOpen ? ' burger--open' : ''}`}
            aria-label={menuOpen ? 'Закрыть меню' : 'Открыть меню'}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span />
          </button>
        </div>
      </header>
      {menuMounted && (
        <nav
          id="mobile-menu"
          className={`mobile-menu${menuShown ? ' is-shown' : ''}`}
          aria-label="Разделы сайта"
        >
          {NAV.map((item) => (
            <a key={item.href} href={item.href} onClick={closeMenu}>
              {item.label}
            </a>
          ))}
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => {
              closeMenu();
              onOrder();
            }}
          >
            Оставить заявку
          </button>
          <a className="mobile-menu__phone" href={CONTACT_PHONE_LINK}>
            {CONTACT_PHONE}
          </a>
        </nav>
      )}
    </>
  );
};

export default Header;
