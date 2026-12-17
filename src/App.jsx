import React, { useCallback, useEffect, useRef, useState } from 'react';
import Header from './site/Header';
import Hero from './site/Hero';
import Catalog from './site/Catalog';
import HouseModal from './site/HouseModal';
import useHomes from './site/useHomes';
import { About, Advantages, Faq } from './site/Sections';
import OrderSection from './site/OrderSection';
import { Footer, MapSection } from './site/Footer';
import { Close } from './site/icons';
import { afterExit, usePresence } from './site/motion';
import { nb } from './site/typo';

const App = () => {
  const [prefill, setPrefill] = useState({ comment: '' });
  const [toast, setToast] = useState('');
  const [toastOpen, setToastOpen] = useState(false);
  const [toastMounted, toastShown] = usePresence(toastOpen);
  const phoneRef = useRef(null);
  const { homes, failed } = useHomes();
  // The open house stays while its dialog animates out.
  const [house, setHouse] = useState(null);
  const [houseOpen, setHouseOpen] = useState(false);
  const [houseMounted, houseShown] = usePresence(houseOpen);

  const openHouse = useCallback((home, index = 0) => {
    setHouse({ home, index });
    setHouseOpen(true);
  }, []);

  // The hero pictures open the house they show, at that picture.
  const openHouseByPhoto = useCallback(
    (photo) => {
      const home = homes && homes.find((item) => (item.imgs || []).indexOf(photo) !== -1);
      if (home) {
        openHouse(home, home.imgs.indexOf(photo));
        return;
      }
      const catalog = document.getElementById('homes');
      if (catalog) catalog.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    [homes, openHouse]
  );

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
        <Hero onOrder={makeOrder} onOpenHouse={openHouseByPhoto} />
        <Catalog homes={homes} failed={failed} onOpen={openHouse} />
        <About />
        <Advantages />
        <Faq />
        <OrderSection ref={phoneRef} prefill={prefill} />
        <MapSection />
      </main>
      <Footer />
      {houseMounted && house && (
        <HouseModal
          key={house.home.id}
          home={house.home}
          startIndex={house.index}
          shown={houseShown}
          onClose={() => setHouseOpen(false)}
          onOrder={(comment) => {
            setHouseOpen(false);
            // Scroll to the form once the dialog has closed and released the page.
            afterExit(() => makeOrder(comment), 60);
          }}
        />
      )}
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
