import { CONTACT_ADDRESS, CONTACT_HOURS } from '../content/contacts';
import { nb } from '../lib/typo';
import { PhoneLink } from './bits';
import { NAV } from './Header';
import { Logo } from './Logo';

export const Footer = () => (
  <footer className="footer">
    <div className="wrap footer__in">
      <a className="footer__logo" href="#top" aria-label="KORA DOM — в начало">
        <Logo />
      </a>
      <p className="footer__about">
        {nb(
          'Производство и строительство домов из бруса и кирпича, а также каркасных. Кострома, доставка по России.'
        )}
      </p>
      <ul className="footer__nav">
        {NAV.map((item) => (
          <li key={item.href}>
            <a href={item.href}>{item.label}</a>
          </li>
        ))}
      </ul>
      <ul className="footer__contacts">
        <li>
          <PhoneLink />
        </li>
        <li>{nb(CONTACT_ADDRESS)}</li>
        <li>{nb(CONTACT_HOURS)}</li>
        <li suppressHydrationWarning>© {new Date().getFullYear()} KORA DOM</li>
      </ul>
    </div>
  </footer>
);
