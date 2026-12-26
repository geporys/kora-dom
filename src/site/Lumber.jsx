import React, { useState } from 'react';
import ProductDialog, { OptionGroup } from './ProductDialog';
import { Reveal } from './motion';
import { LUMBER, LUMBER_NOTE } from './data';
import { boardSize } from './util';
import { nb } from './typo';
import { CONTACT_PHONE, CONTACT_PHONE_LINK } from '../contacts';

// Cut-out boards on a transparent background. 4:3, 1000 px wide; -s is a 480 px copy for cards,
// -m is a square picture for the narrow cards of tablets and phones.
const picture = (id, suffix = '') => require(`./img/lumber/${id}${suffix}.webp`);

const PhoneLink = () => <a href={CONTACT_PHONE_LINK}>{CONTACT_PHONE.replace(/ /g, '\u00a0')}</a>;

const LumberCard = ({ item, onOpen }) => (
  <button type="button" className="card" onClick={onOpen}>
    <div className="card__media">
      <picture>
        <source media="(max-width: 1100px)" srcSet={picture(item.id, '-m')} />
        <img src={picture(item.id, '-s')} alt="" loading="lazy" />
      </picture>
    </div>
    <div className="card__body">
      <h3 className="card__title">{nb(item.title)}</h3>
      <p className="card__meta">{nb(item.use)}</p>
      <ul className="card__sizes">
        {item.sizes.map((size) => (
          <li key={size}>{boardSize(size)}</li>
        ))}
        {!item.sizes.length && <li>{nb(item.sizeNote)}</li>}
      </ul>
    </div>
  </button>
);

export const LumberDialog = ({ item, shown, onClose, onOrder }) => {
  const [size, setSize] = useState(item.sizes[0] || '');

  return (
    <ProductDialog
      title={nb(item.title)}
      shown={shown}
      onClose={onClose}
      media={
        <div className="modal__picture">
          <img src={picture(item.id)} alt={item.title} />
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
      <p className="modal__desc">
        {item.sizes.length === 1
          ? boardSize(size)
          : nb(item.sizes.length ? item.use : item.sizeNote)}
      </p>
      <p className="modal__about">{nb(item.text)}</p>
      {item.sizes.length > 1 && (
        <OptionGroup
          name="board"
          legend="Размер"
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

const Lumber = ({ onOpen }) => (
  <section className="section" id="lumber">
    <div className="container">
      <Reveal as="h2" className="section__title">
        Пиломатериалы
      </Reveal>
      <div className="lumber">
        {LUMBER.map((item, index) => (
          <Reveal className="grid__item" key={item.id} delay={(index % 5) * 60}>
            <LumberCard item={item} onOpen={() => onOpen(item)} />
          </Reveal>
        ))}
      </div>
      <p className="note">
        {nb(`${LUMBER_NOTE} Цену уточните по телефону`)} <PhoneLink />.
      </p>
    </div>
  </section>
);

export default Lumber;
