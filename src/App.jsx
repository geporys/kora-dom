import React, { useCallback, useEffect, useRef, useState } from 'react';
import Header from './site/Header';
import Hero from './site/Hero';
import Catalog from './site/Catalog';
import { About, Advantages, Faq } from './site/Sections';
import OrderSection from './site/OrderSection';
import { Footer, MapSection } from './site/Footer';
import { Close } from './site/icons';
import { usePresence } from './site/motion';
import { nb } from './site/typo';

const App = () => {
  const [prefill, setPrefill] = useState({ comment: '' });
  const [toast, setToast] = useState('');
  const [toastOpen, setToastOpen] = useState(false);
  const [toastMounted, toastShown] = usePresence(toastOpen);
  const phoneRef = useRef(null);

  // Order buttons pre-fill the description; phone and e-mail stay as the visitor typed them.
  const makeOrder = useCallback((comment = '') => {
    setPrefill({ comment });
    if (comment) {
      setToast(nb('Описание заказа заполнено. Оставьте телефон или e-mail — мы свяжемся с вами.'));
      setToastOpen(true);
    }
    // Wait a frame so a closing house card has released the page scroll.
    window.requestAnimationFrame(() => {
      const section = document.getElementById('order');
      if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const canHover = window.matchMedia && window.matchMedia('(hover: hover)').matches;
      if (canHover) {
        window.setTimeout(() => {
          if (phoneRef.current) phoneRef.current.focus({ preventScroll: true });
        }, 700);
      }
    });
  }, []);

  useEffect(() => {
    if (!toastOpen) return undefined;
    const timer = window.setTimeout(() => setToastOpen(false), 7000);
    return () => window.clearTimeout(timer);
  }, [toastOpen, prefill]);

  return (
    <>
      <Header onOrder={makeOrder} />
      <main>
        <Hero onOrder={makeOrder} />
        <Catalog onOrder={makeOrder} />
        <About />
        <Advantages />
        <Faq />
        <OrderSection ref={phoneRef} prefill={prefill} />
        <MapSection />
      </main>
      <Footer />
      {toastMounted && (
        <div className={`toast${toastShown ? ' is-shown' : ''}`} role="status">
          {toast}
          <button type="button" aria-label="Скрыть" onClick={() => setToastOpen(false)}>
            <Close size={18} />
          </button>
        </div>
      )}
    </>
  );
};

export default App;
