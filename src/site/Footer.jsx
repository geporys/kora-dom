import React from 'react';
import { ReactComponent as Logo } from './logo.svg';
import { NAV } from './Header';
import { Reveal } from './motion';
import { nb } from './typo';
import { CONTACT_ADDRESS, CONTACT_PHONE, CONTACT_PHONE_LINK } from '../contacts';

export const MapSection = () => (
  <section className="section section--tint" id="contacts">
    <div className="container">
      <Reveal as="h2" className="section__title">
        {nb('Приезжайте на производство')}
      </Reveal>
      <Reveal>
        <iframe
          className="map"
          title="KORA DOM на Яндекс Картах"
          src="https://yandex.ru/map-widget/v1/?z=12&ol=biz&oid=63026981809"
          loading="lazy"
          allowFullScreen
        />
      </Reveal>
    </div>
  </section>
);

export const Footer = () => (
  <footer className="footer">
    <div className="container">
      <div className="footer__grid">
        <div className="footer__brand">
          <a className="footer__logo" href="#top" aria-label="KORA DOM — в начало">
            <Logo />
          </a>
          <p className="footer__about">
            {nb(
              'Производство и строительство домов из бруса и кирпича, а также каркасных. Кострома, доставка по России.'
            )}
          </p>
        </div>
        <div>
          <h3>Разделы</h3>
          <ul>
            {NAV.map((item) => (
              <li key={item.href}>
                <a href={item.href}>{item.label}</a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3>Связаться</h3>
          <ul>
            <li>
              <a href={CONTACT_PHONE_LINK}>{CONTACT_PHONE}</a>
            </li>
            <li>{nb(CONTACT_ADDRESS)}</li>
          </ul>
        </div>
      </div>
      <div className="footer__bottom">© {new Date().getFullYear()} KORA DOM</div>
    </div>
  </footer>
);
