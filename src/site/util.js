// Russian plural: plural(5, ['проект', 'проекта', 'проектов']) → 'проектов'.
export const plural = (n, [one, few, many]) => {
  const n10 = n % 10;
  const n100 = n % 100;
  if (n10 === 1 && n100 !== 11) return one;
  if (n10 >= 2 && n10 <= 4 && (n100 < 10 || n100 >= 20)) return few;
  return many;
};

// Wall material from home.json: material: 'stone' (brick and blocks) or 'frame' (frame
// houses); a house without it is timber. Only timber houses have options (corner, drying).
const MATERIAL_LABELS = { timber: 'Брус', stone: 'Кирпич', frame: 'Каркас' };
export const materialOf = (home) =>
  home.material === 'stone' || home.material === 'frame' ? home.material : 'timber';
export const isTimber = (home) => materialOf(home) === 'timber';
export const materialLabel = (home) => MATERIAL_LABELS[materialOf(home)];

const toNumber = (value) => Number(String(value || '').replace(/[^\d]/g, '')) || 0;
export const formatPrice = (value) => toNumber(value).toLocaleString('ru-RU');
// «7 000 000 ₽» with non-breaking spaces, so the sign never wraps to the next line.
export const money = (value) => `${formatPrice(value).replace(/\s/g, '\u00a0')}\u00a0₽`;

// Price keys that apply to a house: only timber houses have prices that depend on options.
const priceKeys = (home) => {
  if (!isTimber(home)) return ['price'];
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

// The lowest price and whether options change it (then it is shown as «от …»).
export const startingPrice = (home) => {
  const values = priceKeys(home)
    .map((key) => toNumber(home[key]))
    .filter(Boolean);
  if (!values.length) return null;
  return { value: Math.min(...values), from: values.some((v) => v !== values[0]) };
};

// choice = { size: '' | 'LSize', bowl: '' | 'Bowl', drying: '' | 'Drying' }
export const optionPrice = (home, { size, bowl, drying }) => {
  const key =
    size && bowl && drying
      ? 'withAll'
      : size || bowl || drying
        ? `with${size}${bowl}${drying}`
        : 'price';
  return home[key] || home.price;
};

export const metaLine = (home) => (home.description || '').replace(/м2/g, 'м²');
