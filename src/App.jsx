import React, { useCallback, useEffect, useRef, useState } from 'react';
import Header from './site/Header';
import Hero from './site/Hero';
import Catalog from './site/Catalog';
import { About, Advantages, Faq } from './site/Sections';
import OrderSection from './site/OrderSection';
import { Footer, MapSection } from './site/Footer';
import { Close } from './site/icons';

const App = () => {
  const [prefill, setPrefill] = useState({ comment: '' });
  const [toast, setToast] = useState(null);
  const phoneRef = useRef(null);

  // Order buttons pre-fill the description; phone and e-mail stay as the visitor typed them.
  const makeOrder = useCallback((comment = '') => {
    setPrefill({ comment });
    setToast(
      comment
        ? 'Описание заказа заполнено. Оставьте телефон или e-mail — мы свяжемся с вами.'
        : null
    );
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
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(null), 7000);
    return () => window.clearTimeout(timer);
  }, [toast]);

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
      {toast && (
        <div className="toast" role="status">
          {toast}
          <button type="button" aria-label="Скрыть" onClick={() => setToast(null)}>
            <Close size={18} />
          </button>
        </div>
      )}
    </>
  );
};

export default App;
