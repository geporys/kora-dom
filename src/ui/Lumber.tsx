import { useState } from 'react';
import { LUMBER, type Board } from '../content/data';
import { boardSize, plural } from '../lib/homes';
import { Reveal } from '../lib/motion';
import { nb } from '../lib/typo';
import { PhoneLink } from './bits';
import { OptionGroup, ProductDialog } from './ProductDialog';

// Cut-out boards on a transparent background, 1000 × 750; -s is a 480 px copy. In every picture
// the board leaves through the top right corner, so it can run off the edge of the screen.
const FILES = import.meta.glob<string>('../img/lumber/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});
const picture = (id: string, suffix = '') => FILES[`../img/lumber/${id}${suffix}.webp`];

const sizesLine = (item: Board) => {
  if (!item.sizes.length) return nb(item.sizeNote || '');
  if (item.sizes.length === 1) return boardSize(item.sizes[0]);
  return `${item.sizes.length}\u00a0${plural(item.sizes.length, ['размер', 'размера', 'размеров'])}`;
};

export const Lumber = ({ onOpen }: { onOpen: (item: Board) => void }) => {
  const [active, setActive] = useState(0);
  return (
    <section className="section lumber" id="lumber">
      <div className="wrap">
        <Reveal as="h2" className="title">
          Пиломатериалы
        </Reveal>
        <div className="lumber__in">
          <ul className="boards">
            {LUMBER.map((item, i) => (
              <li key={item.id}>
                <button
                  type="button"
                  className={`board${i === active ? ' is-active' : ''}`}
                  onPointerEnter={(e) => e.pointerType === 'mouse' && setActive(i)}
                  onFocus={() => setActive(i)}
                  onClick={() => onOpen(item)}
                >
                  <span className="board__title">{nb(item.title)}</span>
                  <span className="board__use">{nb(item.use)}</span>
                  <span className="board__size">{sizesLine(item)}</span>
                  <img
                    className="board__img"
                    src={picture(item.id, '-s')}
                    alt=""
                    width="480"
                    height="360"
                    loading="lazy"
                  />
                </button>
              </li>
            ))}
          </ul>
          <div className="lumber__view" aria-hidden="true">
            {LUMBER.map((item, i) => (
              <img
                key={item.id}
                className={i === active ? 'is-active' : undefined}
                src={picture(item.id)}
                alt=""
                width="1000"
                height="750"
                loading="lazy"
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export const LumberDialog = ({
  item,
  shown,
  onClose,
  onOrder,
}: {
  item: Board;
  shown: boolean;
  onClose: () => void;
  onOrder: (comment: string) => void;
}) => {
  const [size, setSize] = useState(item.sizes[0] || '');
  return (
    <ProductDialog
      title={nb(item.title)}
      shown={shown}
      onClose={onClose}
      media={
        <div className="modal__board">
          <img src={picture(item.id)} alt={item.title} width="1000" height="750" />
        </div>
      }
      bar={
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => onOrder([item.title, size && boardSize(size)].filter(Boolean).join(' / '))}
        >
          Заказать
        </button>
      }
    >
      <p className="modal__meta">{item.sizes.length > 1 ? nb(item.use) : sizesLine(item)}</p>
      <p>{nb(item.text)}</p>
      {item.sizes.length > 1 && (
        <OptionGroup
          name="board"
          legend="Размер"
          list
          options={item.sizes.map((value) => ({ value, label: boardSize(value) }))}
          value={size}
          onChange={setSize}
        />
      )}
      <p className="note">
        {nb('Цену и наличие уточните по телефону')} <PhoneLink />.
      </p>
    </ProductDialog>
  );
};
