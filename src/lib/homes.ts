import { useEffect, useState } from 'react';
import models from '../content/models.json';
import plans from '../content/plans.json';

const STORAGE = 'https://storage.yandexcloud.net/for-projects/kora-dom/';
// The catalogue lives in the cloud, so houses change without a rebuild. VITE_HOMES_URL lets a
// local build preview a new list before it is published.
const HOMES_URL: string = import.meta.env.VITE_HOMES_URL || `${STORAGE}home.json`;

export type Material = 'timber' | 'frame' | 'stone';
export type PriceKey =
  | 'price'
  | 'withLSize'
  | 'withBowl'
  | 'withDrying'
  | 'withLSizeBowl'
  | 'withLSizeDrying'
  | 'withBowlDrying'
  | 'withAll';
export type Home = {
  id: number;
  title: string;
  description?: string;
  about?: string;
  imgs: string[];
  floors?: number;
  // 'timber', 'frame' (frame houses) or 'stone' (brick and blocks), or a list when the house can
  // be built of any of them. Without it a house is timber.
  material?: Material | Material[];
  timberChoice?: boolean;
  priceFrom?: boolean;
  // Addresses of the floor plans, first floor first. The older houses are in plans.json.
  plans?: string[];
} & Partial<Record<PriceKey, string>>;

export const MATERIAL_LABELS: Record<Material, string> = {
  timber: 'Брус',
  frame: 'Каркас',
  stone: 'Кирпич',
};

// Russian plural: plural(5, ['проект', 'проекта', 'проектов']) → 'проектов'.
export const plural = (n: number, [one, few, many]: [string, string, string]) => {
  const n10 = n % 10;
  const n100 = n % 100;
  if (n10 === 1 && n100 !== 11) return one;
  if (n10 >= 2 && n10 <= 4 && (n100 < 10 || n100 >= 20)) return few;
  return many;
};

export const materialsOf = (home: Home): Material[] => {
  const known = ([] as Material[])
    .concat(home.material || [])
    .filter((material) => MATERIAL_LABELS[material]);
  return known.length ? known : ['timber'];
};

// «Брус, каркас»
export const materialLabel = (home: Home) =>
  materialsOf(home)
    .map((material, i) => (i ? MATERIAL_LABELS[material].toLowerCase() : MATERIAL_LABELS[material]))
    .join(', ');

const toNumber = (value?: string | number) =>
  Number(String(value || '').replace(/[^\d]/g, '')) || 0;
// «7 000 000 ₽» with non-breaking spaces, so the sign never wraps to the next line.
export const money = (value?: string | number) =>
  `${toNumber(value).toLocaleString('ru-RU').replace(/\s/g, '\u00a0')}\u00a0₽`;
export type Price = { value: number; from: boolean };
export const priceText = ({ value, from }: { value?: string | number; from: boolean }) =>
  `${from ? 'от\u00a0' : ''}${money(value)}`;

// '20x135x6000' → «20 × 135 × 6000 мм», in one piece.
export const boardSize = (size: string) => `${size.split('x').join('\u00a0×\u00a0')}\u00a0мм`;

// Price keys that apply to a house: only timber houses have prices that depend on options.
const priceKeys = (home: Home): PriceKey[] => {
  if (!materialsOf(home).includes('timber')) return ['price'];
  if (home.timberChoice === false) return ['price', 'withBowl', 'withDrying', 'withBowlDrying'];
  return [
    'price',
    'withLSize',
    'withBowl',
    'withDrying',
    'withLSizeBowl',
    'withLSizeDrying',
    'withBowlDrying',
    'withAll',
  ];
};

// The lowest price. It is shown as «от …» when options change it or the house has priceFrom.
export const startingPrice = (home: Home): Price | null => {
  const values = priceKeys(home)
    .map((key) => toNumber(home[key]))
    .filter(Boolean);
  if (!values.length) return null;
  return {
    value: Math.min(...values),
    from: Boolean(home.priceFrom) || values.some((v) => v !== values[0]),
  };
};

export type TimberChoice = { size?: string; bowl?: string; drying?: string };
// choice = { size: '' | 'LSize', bowl: '' | 'Bowl', drying: '' | 'Drying' }
export const optionPrice = (home: Home, { size = '', bowl = '', drying = '' }: TimberChoice) => {
  let key = 'price';
  if (size && bowl && drying) key = 'withAll';
  else if (size || bowl || drying) key = `with${size}${bowl}${drying}`;
  return home[key as PriceKey] || home.price;
};

export const metaLine = (home: Home) => (home.description || '').replace(/м2/g, 'м²');

export const plansOf = (home: Home): string[] =>
  home.plans ||
  ((plans as Record<string, string[]>)[home.title] || [])
    .map((path) => STORAGE + path)
    .filter((url) => home.imgs.includes(url));

// Small copies made by scripts/photos.mjs; Photo falls back to the original without one.
export const smallCopy = (url: string, kind: 'cover' | 'thumb') =>
  url.startsWith(STORAGE)
    ? `/photos/${kind}/${url
        .slice(STORAGE.length)
        .replace(/\//g, '_')
        .replace(/\.\w+$/, '')}.webp`
    : url;

// «БП-90» → bp-90, for links to a house.
const LATIN: Record<string, string> = Object.fromEntries(
  'а:a б:b в:v г:g д:d е:e ё:e ж:zh з:z и:i й:y к:k л:l м:m н:n о:o п:p р:r с:s т:t у:u ф:f х:h ц:c ч:ch ш:sh щ:sch ъ: ы:y ь: э:e ю:yu я:ya'
    .split(' ')
    .map((pair) => pair.split(':') as [string, string])
);
export const slugOf = (home: Home) =>
  home.title
    .toLowerCase()
    .replace(/[а-яё]/g, (c) => LATIN[c] ?? c)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

// Houses that can be seen in 3D: src/scene/model/houses. The list and the pictures of the models
// are made by scripts/models.mjs.
export const modelOf = (home: Home): string | undefined => {
  const slug = slugOf(home);
  return (models as string[]).includes(slug) ? slug : undefined;
};
export const modelPicture = (slug: string, kind: 'cover' | 'thumb') =>
  `/photos/model/${slug}${kind === 'thumb' ? '-thumb' : ''}.webp`;

export const useHomes = () => {
  const [homes, setHomes] = useState<Home[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    fetch(HOMES_URL)
      .then((response) => {
        if (!response.ok) throw new Error(String(response.status));
        return response.json();
      })
      .then((data) => setHomes(Array.isArray(data) ? data : []))
      .catch(() => setFailed(true));
  }, []);
  return { homes, failed };
};
