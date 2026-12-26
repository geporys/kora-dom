// Russian plural: plural(5, ['проект', 'проекта', 'проектов']) → 'проектов'.
export const plural = (n, [one, few, many]) => {
  const n10 = n % 10;
  const n100 = n % 100;
  if (n10 === 1 && n100 !== 11) return one;
  if (n10 >= 2 && n10 <= 4 && (n100 < 10 || n100 >= 20)) return few;
  return many;
};

// Wall materials from home.json: material is 'timber', 'frame' (frame houses) or 'stone' (brick
// and blocks), or a list when the house can be built of any of them. Without it a house is timber.
export const MATERIAL_LABELS = { timber: 'Брус', frame: 'Каркас', stone: 'Кирпич' };
export const materialsOf = (home) => {
  const known = [].concat(home.material || []).filter((material) => MATERIAL_LABELS[material]);
  return known.length ? known : ['timber'];
};
// «Брус, каркас»
export const materialLabel = (home) =>
  materialsOf(home)
    .map((material, i) => (i ? MATERIAL_LABELS[material].toLowerCase() : MATERIAL_LABELS[material]))
    .join(', ');

const toNumber = (value) => Number(String(value || '').replace(/[^\d]/g, '')) || 0;
export const formatPrice = (value) => toNumber(value).toLocaleString('ru-RU');
// «7 000 000 ₽» with non-breaking spaces, so the sign never wraps to the next line.
export const money = (value) => `${formatPrice(value).replace(/\s/g, '\u00a0')}\u00a0₽`;
export const priceText = ({ value, from }) => `${from ? 'от\u00a0' : ''}${money(value)}`;

// '20x135x6000' → «20 × 135 × 6000 мм», in one piece.
export const boardSize = (size) => `${size.split('x').join('\u00a0×\u00a0')}\u00a0мм`;

// Price keys that apply to a house: only timber houses have prices that depend on options.
const priceKeys = (home) => {
  if (materialsOf(home).indexOf('timber') === -1) return ['price'];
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
export const startingPrice = (home) => {
  const values = priceKeys(home)
    .map((key) => toNumber(home[key]))
    .filter(Boolean);
  if (!values.length) return null;
  return {
    value: Math.min(...values),
    from: Boolean(home.priceFrom) || values.some((v) => v !== values[0]),
  };
};

// choice = { size: '' | 'LSize', bowl: '' | 'Bowl', drying: '' | 'Drying' }
export const optionPrice = (home, { size = '', bowl = '', drying = '' }) => {
  const key =
    size && bowl && drying
      ? 'withAll'
      : size || bowl || drying
        ? `with${size}${bowl}${drying}`
        : 'price';
  return home[key] || home.price;
};

export const metaLine = (home) => (home.description || '').replace(/м2/g, 'м²');
