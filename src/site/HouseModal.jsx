import React, { useState } from 'react';
import Gallery from './Gallery';
import InfoDialog from './InfoDialog';
import ProductDialog, { OptionGroup } from './ProductDialog';
import { usePresence } from './motion';
import { INFO, timberKit } from './data';
import {
  MATERIAL_LABELS,
  materialLabel,
  materialsOf,
  metaLine,
  money,
  optionPrice,
  priceText,
} from './util';
import { nb } from './typo';
import { CONTACT_PHONE, CONTACT_PHONE_LINK } from '../contacts';

const IMG = 'https://storage.yandexcloud.net/for-projects/kora-dom/lamess';

// Options of a timber house.
const GROUPS = [
  {
    name: 'size',
    legend: 'Брус',
    options: [
      { value: '', label: '145×145', img: `${IMG}/ds145.png` },
      { value: 'LSize', label: '145×195', img: `${IMG}/ds195.png` },
    ],
  },
  {
    name: 'bowl',
    legend: 'Угол',
    options: [
      { value: '', label: 'Тёплый угол', img: `${IMG}/hotCorn.png`, info: 'warmCorner' },
      { value: 'Bowl', label: 'В чашу', img: `${IMG}/bowl.png`, info: 'bowl' },
    ],
  },
  {
    name: 'drying',
    legend: 'Влажность',
    options: [
      { value: '', label: 'Естественная влажность', info: 'naturalHumidity' },
      { value: 'Drying', label: 'Камерная сушка', info: 'chamberDrying' },
    ],
  },
];

const HouseModal = ({ home, startIndex = 0, shown, onClose, onOrder }) => {
  const materials = materialsOf(home);
  const [choice, setChoice] = useState({
    material: materials[0],
    size: '',
    bowl: '',
    drying: '',
  });
  const [info, setInfo] = useState(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const [infoMounted, infoShown] = usePresence(infoOpen);
  const openInfo = (key) => {
    setInfo(INFO[key]);
    setInfoOpen(true);
  };

  // A house that can be built of several materials offers the choice; only timber has more
  // options (corner, drying).
  const timber = choice.material === 'timber';
  const groups = [
    ...(materials.length > 1
      ? [
          {
            name: 'material',
            legend: 'Материал',
            options: materials.map((value) => ({ value, label: MATERIAL_LABELS[value] })),
          },
        ]
      : []),
    ...(timber
      ? GROUPS.filter((group) => group.name !== 'size' || home.timberChoice !== false)
      : []),
  ];
  const price = optionPrice(home, timber ? choice : {});

  const order = () => {
    const parts = [home.title];
    if (materials.length > 1) parts.push(MATERIAL_LABELS[choice.material]);
    if (timber) {
      if (home.timberChoice !== false) parts.push(choice.size ? '145x195' : '145x145');
      parts.push(choice.bowl ? 'Чаша присутствует' : 'Чаша отсутствует');
      parts.push(choice.drying ? 'Камерная сушка' : 'Естественная влажность');
    }
    parts.push(`${home.priceFrom ? 'от ' : ''}${price} ₽`);
    onOrder(parts.join(' / '));
  };

  return (
    <ProductDialog
      title={home.title}
      badge={materialLabel(home)}
      shown={shown}
      onClose={onClose}
      media={<Gallery images={home.imgs} title={home.title} startIndex={startIndex} />}
      bar={
        <>
          <span className="modal__bar-price" aria-live="polite">
            {home.priceFrom ? priceText({ value: price, from: true }) : money(price)}
          </span>
          <button type="button" className="btn btn--primary" onClick={order}>
            Заказать
          </button>
        </>
      }
      overlay={
        infoMounted &&
        info && <InfoDialog info={info} shown={infoShown} onClose={() => setInfoOpen(false)} />
      }
    >
      <p className="modal__desc">{nb(metaLine(home))}</p>

      {home.about && <p className="modal__about">{nb(home.about)}</p>}

      {groups.map((group) => (
        <OptionGroup
          key={group.name}
          {...group}
          value={choice[group.name]}
          onChange={(value) => setChoice({ ...choice, [group.name]: value })}
          onInfo={openInfo}
        />
      ))}

      {timber && (
        <>
          <h3 className="modal__h">Что входит в заказ</h3>
          <ul className="kit">
            {timberKit(choice.size).map((item) => (
              <li key={item.text}>
                {nb(item.text)}
                {item.info && (
                  <button type="button" className="link-btn" onClick={() => openInfo(item.info)}>
                    Подробнее
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="note">
        {nb(
          timber
            ? 'Кровлю и фундамент подбираем под ваш участок — уточните по телефону'
            : 'Комплектацию, кровлю и фундамент подбираем под ваш участок — уточните по телефону'
        )}{' '}
        <a href={CONTACT_PHONE_LINK}>{CONTACT_PHONE.replace(/ /g, '\u00a0')}</a>.
      </p>
    </ProductDialog>
  );
};

export default HouseModal;
