import { useMemo, useState } from 'react';
import {
  materialLabel,
  materialsOf,
  metaLine,
  modelOf,
  modelPicture,
  plansOf,
  plural,
  priceText,
  slugOf,
  smallCopy,
  startingPrice,
  type Home,
  type Material,
} from '../lib/homes';
import { fitFor, usePictures } from '../lib/photoFit';
import { Reveal } from '../lib/motion';
import { nb } from '../lib/typo';
import { PhoneLink, Photo, Segmented } from './bits';

export type MaterialFilter = Material | 'all';
type View = 'photo' | 'plan' | 'model';

const MATERIALS: { value: MaterialFilter; label: string }[] = [
  { value: 'all', label: 'Все' },
  { value: 'timber', label: 'Брус' },
  { value: 'frame', label: 'Каркас' },
  { value: 'stone', label: 'Кирпич' },
];
const FLOORS = [
  { value: 0, label: 'Любая' },
  { value: 1, label: '1 этаж' },
  { value: 2, label: '2 этажа' },
];
const VIEWS: { value: View; label: string }[] = [
  { value: 'photo', label: 'Фото' },
  { value: 'plan', label: 'Планировка' },
  { value: 'model', label: '3D' },
];
// Cards shown at first: rows of three, and an even number for two columns.
const FIRST = 12;
const FRAME = 3 / 2;

// The picture of the card grows into the open house; inModel: into its 3D model.
export type OpenHouse = (home: Home, picture?: HTMLElement | null, inModel?: boolean) => void;

const HouseCard = ({ home, view, onOpen }: { home: Home; view: View; onOpen: OpenHouse }) => {
  const price = startingPrice(home);
  const [plan] = plansOf(home);
  const planSrc = plan && smallCopy(plan, 'cover');
  const [pictures, measure] = usePictures();
  const fit = planSrc ? fitFor(pictures[planSrc], FRAME) : null;
  const showPlan = view === 'plan' && Boolean(plan);
  const model = modelOf(home);
  const inModel = view === 'model' && Boolean(model);
  const [modelReady, setModelReady] = useState(false);

  return (
    <a
      className="card"
      href={`?dom=${slugOf(home)}`}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        const picture = e.currentTarget.querySelector<HTMLElement>(
          inModel ? '.card__model' : '.card__photo'
        );
        onOpen(home, picture, inModel);
      }}
    >
      <div className="card__media">
        <Photo
          className="card__photo"
          src={smallCopy(home.imgs[0], 'cover')}
          original={home.imgs[0]}
          alt={`${home.title}, ${materialLabel(home).toLowerCase()}`}
          loading="lazy"
        />
        {plan && view === 'plan' && (
          <Photo
            className={`card__plan${showPlan && fit ? ' is-shown' : ''}`}
            src={planSrc}
            original={plan}
            crossOrigin="anonymous"
            alt={`Планировка ${home.title}`}
            style={
              fit ? { objectFit: fit.fit, backgroundColor: fit.background || undefined } : undefined
            }
            onLoad={(e) => measure(planSrc, e.currentTarget)}
          />
        )}
        {model && inModel && (
          <img
            className={`card__model${modelReady ? ' is-shown' : ''}`}
            src={modelPicture(model, 'cover')}
            alt={`3D-модель ${home.title}`}
            loading="lazy"
            onLoad={() => setModelReady(true)}
          />
        )}
        <span className="badge card__badge">{materialLabel(home)}</span>
      </div>
      <h3 className="card__title">{home.title}</h3>
      {price && <span className="card__price">{priceText(price)}</span>}
      <p className="card__meta">{nb(metaLine(home))}</p>
    </a>
  );
};

type CatalogProps = {
  homes: Home[] | null;
  failed: boolean;
  material: MaterialFilter;
  onMaterial: (material: MaterialFilter) => void;
  onOpen: OpenHouse;
};

export const Catalog = ({ homes, failed, material, onMaterial, onOpen }: CatalogProps) => {
  const [floors, setFloors] = useState(0);
  const [view, setView] = useState<View>('photo');
  const [all, setAll] = useState(false);

  const found = useMemo(
    () =>
      (homes || []).filter(
        (home) =>
          (material === 'all' || materialsOf(home).includes(material)) &&
          (!floors || home.floors === floors)
      ),
    [homes, material, floors]
  );
  const shown = all ? found : found.slice(0, FIRST);

  return (
    <section className="section" id="homes">
      <div className="wrap">
        <Reveal as="h2" className="title">
          Проекты домов
          {homes && (
            <span className="title__count" aria-live="polite">
              {'\u00a0'}
              {found.length}
              <span className="sr-only">
                {' '}
                {plural(found.length, ['проект', 'проекта', 'проектов'])}
              </span>
            </span>
          )}
        </Reveal>

        <div className="filters">
          <Segmented label="Материал" options={MATERIALS} value={material} onChange={onMaterial} />
          <Segmented label="Этажность" options={FLOORS} value={floors} onChange={setFloors} />
          <Segmented label="На карточках" options={VIEWS} value={view} onChange={setView} />
        </div>

        {failed && (
          <p className="empty">
            {nb('Не удалось загрузить каталог. Обновите страницу или позвоните нам:')} <PhoneLink />
            .
          </p>
        )}
        {!homes && !failed && (
          <>
            <noscript>
              <p className="empty">
                {nb(
                  'Каталог откроется, если включить JavaScript. О проектах расскажем по телефону'
                )}{' '}
                <PhoneLink />.
              </p>
            </noscript>
            <div className="cards" aria-hidden="true">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div className="skeleton" key={i} />
              ))}
            </div>
          </>
        )}
        {homes && !found.length && (
          <p className="empty">
            Нет проектов с такими параметрами.{' '}
            <button
              type="button"
              className="link"
              onClick={() => {
                onMaterial('all');
                setFloors(0);
              }}
            >
              Сбросить фильтры
            </button>
          </p>
        )}
        {shown.length > 0 && (
          <div className="cards" key={`${material}-${floors}`}>
            {shown.map((home, i) => (
              <Reveal key={home.id} delay={(i % 3) * 70}>
                <HouseCard home={home} view={view} onOpen={onOpen} />
              </Reveal>
            ))}
          </div>
        )}
        {shown.length < found.length && (
          <button type="button" className="btn btn--line more" onClick={() => setAll(true)}>
            Показать все {found.length} {plural(found.length, ['проект', 'проекта', 'проектов'])}
          </button>
        )}
      </div>
    </section>
  );
};
