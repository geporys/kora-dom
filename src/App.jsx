import React, { useCallback, useEffect, useRef, useState } from 'react';
import Header from './site/Header';
import Hero from './site/Hero';
import Catalog from './site/Catalog';
import HouseModal from './site/HouseModal';
import Lumber, { LumberDialog } from './site/Lumber';
import useHomes from './site/useHomes';
import { About, Advantages, Faq } from './site/Sections';
import OrderSection from './site/OrderSection';
import { Footer, MapSection } from './site/Footer';
import { Close } from './site/icons';
import { afterExit, usePresence } from './site/motion';
import { nb } from './site/typo';

// What a dialog shows. It stays while the dialog animates out.
const useDialogItem = () => {
  const [item, setItem] = useState(null);
  const [open, setOpen] = useState(false);
  const [mounted, shown] = usePresence(open);
  const show = useCallback((next) => {
    setItem(next);
    setOpen(true);
  }, []);
  const hide = useCallback(() => setOpen(false), []);
  return { item, mounted: mounted && item !== null, shown, show, hide };
};

const App = () => {
  const [prefill, setPrefill] = useState({ comment: '' });
  const [toast, setToast] = useState('');
  const [toastOpen, setToastOpen] = useState(false);
  const [toastMounted, toastShown] = usePresence(toastOpen);
  const phoneRef = useRef(null);
  const { homes, failed } = useHomes();
  const house = useDialogItem();
  const lumber = useDialogItem();

  const showHouse = house.show;
  const openHouse = useCallback((home, index = 0) => showHouse({ home, index }), [showHouse]);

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
    // Wait a frame so a closing dialog has released the page scroll.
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

  // Scroll to the form once the dialog has closed and released the page.
  const orderFrom = (dialog) => (comment) => {
    dialog.hide();
    afterExit(() => makeOrder(comment), 60);
  };

  return (
    <>
      <Header onOrder={makeOrder} />
      <main>
        <Hero onOrder={makeOrder} onOpenHouse={openHouseByPhoto} />
        <Catalog homes={homes} failed={failed} onOpen={openHouse} />
        <Lumber onOpen={lumber.show} />
        <About />
        <Advantages />
        <Faq />
        <OrderSection ref={phoneRef} prefill={prefill} />
        <MapSection />
      </main>
      <Footer />
      {house.mounted && (
        <HouseModal
          key={house.item.home.id}
          home={house.item.home}
          startIndex={house.item.index}
          shown={house.shown}
          onClose={house.hide}
          onOrder={orderFrom(house)}
        />
      )}
      {lumber.mounted && (
        <LumberDialog
          key={lumber.item.id}
          item={lumber.item}
          shown={lumber.shown}
          onClose={lumber.hide}
          onOrder={orderFrom(lumber)}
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
