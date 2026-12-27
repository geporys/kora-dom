import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { Board } from './content/data';
import { modelOf, slugOf, useHomes, type Home, type Material } from './lib/homes';
import { afterExit, reducedMotion, usePresence } from './lib/motion';
import { nb } from './lib/typo';
import { useStage } from './lib/useStage';
import type { Look } from './scene/moods';
import { Catalog, type MaterialFilter, type OpenHouse } from './ui/Catalog';
import { Footer } from './ui/Footer';
import { Header } from './ui/Header';
import { Hero } from './ui/Hero';
import { HouseDialog } from './ui/HouseDialog';
import { Close } from './ui/icons';
import { Intro } from './ui/Intro';
import { Lumber, LumberDialog } from './ui/Lumber';
import { Order } from './ui/Order';
import { Advantages, Faq, MapSection } from './ui/Sections';
import { Reasons, Story } from './ui/Story';

// What a dialog shows. It stays while the dialog animates out.
const useDialogItem = <T,>() => {
  const [item, setItem] = useState<T | null>(null);
  const [open, setOpen] = useState(false);
  const [mounted, shown] = usePresence(open);
  const show = useCallback((next: T) => {
    setItem(next);
    setOpen(true);
  }, []);
  const hide = useCallback(() => setOpen(false), []);
  return { item: mounted || open ? item : null, open, shown, show, hide };
};

const scrollToId = (id: string) =>
  document.getElementById(id)?.scrollIntoView({
    behavior: reducedMotion() ? 'auto' : 'smooth',
    block: 'start',
  });

const inAddress = (name: string) => new URLSearchParams(window.location.search).get(name);
const addressWith = (slug: string | null, inModel = false) => {
  const url = new URL(window.location.href);
  url.searchParams.delete('dom');
  url.searchParams.delete('view');
  if (slug) url.searchParams.set('dom', slug);
  if (slug && inModel) url.searchParams.set('view', '3d');
  return url;
};

export const App = () => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const photo = useRef<HTMLElement>(null);
  const phone = useRef<HTMLInputElement>(null);
  const { stage, state } = useStage(canvas, photo);
  const { homes, failed } = useHomes();
  const [look, setLook] = useState<Look>('timber');
  const [material, setMaterial] = useState<MaterialFilter>('all');
  const [prefill, setPrefill] = useState({ comment: '' });
  const [toastOpen, setToastOpen] = useState(false);
  const [toastMounted, toastShown] = usePresence(toastOpen);
  const house = useDialogItem<Home>();
  const [inModel, setInModel] = useState(false);
  const lumber = useDialogItem<Board>();
  const { show: showHouse, hide: hideHouse } = house;

  const chooseLook = (next: Look) => {
    setLook(next);
    stage.current?.setLook(next);
  };

  // A house has its own address (?dom=bp-90, with &view=3d for its model): the link can be
  // sent, and Back closes the card.
  const openHouse: OpenHouse = useCallback(
    (home, picture, withModel = false) => {
      window.history.pushState({ dom: true }, '', addressWith(slugOf(home), withModel));
      setInModel(withModel);
      if (!picture || !document.startViewTransition || reducedMotion()) {
        showHouse(home);
        return;
      }
      // The picture of the card grows into the gallery.
      const root = document.documentElement;
      root.classList.add('is-growing');
      picture.style.viewTransitionName = 'house';
      const transition = document.startViewTransition(() => {
        picture.style.viewTransitionName = '';
        flushSync(() => showHouse(home));
      });
      transition.finished.finally(() => root.classList.remove('is-growing'));
    },
    [showHouse]
  );
  const showModel = (on: boolean) => {
    setInModel(on);
    window.history.replaceState(window.history.state, '', addressWith(inAddress('dom'), on));
  };
  const closeHouse = useCallback(() => {
    if (window.history.state?.dom) window.history.back();
    else {
      window.history.replaceState(null, '', addressWith(null));
      hideHouse();
    }
  }, [hideHouse]);

  useEffect(() => {
    if (!homes) return undefined;
    const follow = () => {
      const slug = inAddress('dom');
      const home = slug && homes.find((item) => slugOf(item) === slug);
      if (home) {
        setInModel(inAddress('view') === '3d' && Boolean(modelOf(home)));
        showHouse(home);
      } else hideHouse();
    };
    if (inAddress('dom')) follow();
    window.addEventListener('popstate', follow);
    return () => window.removeEventListener('popstate', follow);
  }, [homes, showHouse, hideHouse]);

  // Order buttons fill in the description; phone and e-mail stay as the visitor typed them.
  const order = (close: () => void) => (comment: string) => {
    close();
    // Once the dialog has closed and released the page.
    afterExit(() => {
      setPrefill({ comment });
      setToastOpen(true);
      scrollToId('order-form');
      if (window.matchMedia('(hover: hover)').matches) {
        window.setTimeout(() => phone.current?.focus({ preventScroll: true }), 900);
      }
    }, 80);
  };
  useEffect(() => {
    if (!toastOpen) return undefined;
    const timer = window.setTimeout(() => setToastOpen(false), 7000);
    return () => window.clearTimeout(timer);
  }, [toastOpen, prefill]);

  const openByTitle = (title: string) => {
    const home = homes?.find((item) => item.title === title);
    if (home) openHouse(home);
    else scrollToId('homes');
  };

  return (
    <>
      <div className={`scene is-${state}`} aria-hidden="true">
        <canvas ref={canvas} />
      </div>
      <Header />
      <main>
        <Hero
          stage={stage}
          live={state === 'ready'}
          homes={homes}
          look={look}
          onLook={chooseLook}
          onOpen={openHouse}
          onCatalog={(next: Material) => {
            setMaterial(next);
            scrollToId('homes');
          }}
        />
        <div className="cover">
          <Intro />
          <Catalog
            homes={homes}
            failed={failed}
            material={material}
            onMaterial={setMaterial}
            onOpen={openHouse}
          />
          <Lumber onOpen={lumber.show} />
        </div>
        <Story photoRef={photo} onOpenHouse={openByTitle} />
        <div className="cover">
          <Reasons />
          <Advantages />
          <Faq />
          <MapSection />
        </div>
        <Order prefill={prefill} phoneRef={phone} />
      </main>
      <Footer />
      {house.item && (
        <HouseDialog
          key={house.item.id}
          home={house.item}
          preferred={material === 'all' ? look : material}
          inModel={inModel}
          onModel={showModel}
          shown={house.shown}
          onClose={closeHouse}
          onOrder={order(closeHouse)}
        />
      )}
      {lumber.item && (
        <LumberDialog
          key={lumber.item.id}
          item={lumber.item}
          shown={lumber.shown}
          onClose={lumber.hide}
          onOrder={order(lumber.hide)}
        />
      )}
      {toastMounted && (
        <div className={`toast${toastShown ? ' is-shown' : ''}`} role="status">
          {nb('Описание заказа заполнено. Оставьте телефон или e-mail — мы свяжемся с вами.')}
          <button type="button" aria-label="Скрыть" onClick={() => setToastOpen(false)}>
            <Close size={20} />
          </button>
        </div>
      )}
    </>
  );
};
