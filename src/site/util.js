// Russian plural: plural(5, ['проект', 'проекта', 'проектов']) → 'проектов'.
export const plural = (n, [one, few, many]) => {
  const n10 = n % 10;
  const n100 = n % 100;
  if (n10 === 1 && n100 !== 11) return one;
  if (n10 >= 2 && n10 <= 4 && (n100 < 10 || n100 >= 20)) return few;
  return many;
};

// Brick and block houses are marked with material: 'stone' in home.json.
export const isStone = (home) => home.material === 'stone';
export const materialLabel = (home) => (isStone(home) ? 'Кирпич' : 'Брус');

const toNumber = (value) => Number(String(value || '').replace(/[^\d]/g, '')) || 0;
export const formatPrice = (value) => toNumber(value).toLocaleString('ru-RU');
// «7 000 000 ₽» with non-breaking spaces, so the sign never wraps to the next line.
export const money = (value) => `${formatPrice(value).replace(/\s/g, '\u00a0')}\u00a0₽`;

// Price keys that apply to a house: stone houses have one price, the rest depend on options.
const priceKeys = (home) => {
  if (isStone(home)) return ['price'];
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
