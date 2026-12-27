import { useState } from 'react';
import { INFO, timberKit, type InfoKey } from '../content/data';
import beam145 from '../img/timber/beam-145.webp';
import beam195 from '../img/timber/beam-195.webp';
import bowl from '../img/timber/bowl.webp';
import warmCorner from '../img/timber/warm-corner.webp';
import {
  MATERIAL_LABELS,
  materialLabel,
  materialsOf,
  metaLine,
  modelOf,
  optionPrice,
  priceText,
  type Home,
  type Material,
} from '../lib/homes';
import { usePresence } from '../lib/motion';
import { nb } from '../lib/typo';
import { PhoneLink } from './bits';
import { Gallery } from './Gallery';
import { Check, Share } from './icons';
import { InfoDialog, OptionGroup, ProductDialog, type Choice } from './ProductDialog';

type Group = { name: 'material' | 'size' | 'bowl' | 'drying'; legend: string; options: Choice[] };

// Options of a timber house.
const GROUPS: Group[] = [
  {
    name: 'size',
    legend: 'Брус',
    options: [
      { value: '', label: '145×145', img: beam145 },
      { value: 'LSize', label: '145×195', img: beam195 },
    ],
  },
  {
    name: 'bowl',
    legend: 'Угол',
    options: [
      { value: '', label: 'Тёплый угол', img: warmCorner, info: 'warmCorner' },
      { value: 'Bowl', label: 'В чашу', img: bowl, info: 'bowl' },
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

const copyText = async (text: string) => {
  if (navigator.clipboard) {
    await navigator.clipboard.writeText(text);
    return;
  }
  // Pages without HTTPS (a local copy of the site) have no clipboard API.
  const field = document.createElement('textarea');
  field.value = text;
  field.style.position = 'fixed';
  field.style.opacity = '0';
  document.body.append(field);
  field.select();
  document.execCommand('copy');
  field.remove();
};

const ShareButton = ({ title }: { title: string }) => {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = window.location.href;
    const touch = window.matchMedia('(hover: none)').matches;
    try {
      if (touch && navigator.share) await navigator.share({ title: `KORA DOM — ${title}`, url });
      else {
        await copyText(url);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // The visitor closed the system sheet, or the browser did not allow copying.
    }
  };
  return (
    <button type="button" className="icon-btn" onClick={share} aria-label="Поделиться ссылкой">
      {copied ? <Check size={22} /> : <Share size={22} />}
      <span className={`tip${copied ? ' is-shown' : ''}`} role="status">
        {copied ? 'Ссылка скопирована' : ''}
      </span>
    </button>
  );
};

type HouseDialogProps = {
  home: Home;
  // The material chosen on the first screen or in the filter, if the house can be built of it.
  preferred?: Material;
  // The card shows the 3D model, not the photos.
  inModel: boolean;
  onModel: (on: boolean) => void;
  shown: boolean;
  onClose: () => void;
  onOrder: (comment: string) => void;
};

export const HouseDialog = ({
  home,
  preferred,
  inModel,
  onModel,
  shown,
  onClose,
  onOrder,
}: HouseDialogProps) => {
  const materials = materialsOf(home);
  const [choice, setChoice] = useState({
    material: preferred && materials.includes(preferred) ? preferred : materials[0],
    size: '',
    bowl: '',
    drying: '',
  });
  const [info, setInfo] = useState<InfoKey | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const [infoMounted, infoShown] = usePresence(infoOpen);
  const openInfo = (key: InfoKey) => {
    setInfo(key);
    setInfoOpen(true);
  };

  // A house that can be built of several materials offers the choice; only timber has more
  // options (size, corner, drying).
  const timber = choice.material === 'timber';
  const groups: Group[] = [
    ...(materials.length > 1
      ? [
          {
            name: 'material' as const,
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
      actions={<ShareButton title={home.title} />}
      shown={shown}
      onClose={onClose}
      media={
        <Gallery
          images={home.imgs}
          title={home.title}
          model={modelOf(home)}
          inModel={inModel}
          onModel={onModel}
        />
      }
      bar={
        <>
          <span className="modal__price" aria-live="polite">
            {priceText({ value: price, from: Boolean(home.priceFrom) })}
          </span>
          <button type="button" className="btn btn--primary" onClick={order}>
            Заказать
          </button>
        </>
      }
      overlay={
        infoMounted &&
        info && (
          <InfoDialog info={INFO[info]} shown={infoShown} onClose={() => setInfoOpen(false)} />
        )
      }
    >
      <p className="modal__meta">{nb(metaLine(home))}</p>
      {home.about && <p>{nb(home.about)}</p>}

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
        <div>
          <h3 className="modal__h">Что входит в заказ</h3>
          <ul className="kit">
            {timberKit(Boolean(choice.size)).map(({ text, info: key }) => (
              <li key={text}>
                <Check size={18} />
                <span>
                  {nb(text)}{' '}
                  {key && (
                    <button type="button" className="link" onClick={() => openInfo(key)}>
                      Подробнее
                    </button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="note">
        {nb(
          timber
            ? 'Кровлю и фундамент подбираем под ваш участок — уточните по телефону'
            : 'Комплектацию, кровлю и фундамент подбираем под ваш участок — уточните по телефону'
        )}{' '}
        <PhoneLink />.
      </p>
    </ProductDialog>
  );
};
