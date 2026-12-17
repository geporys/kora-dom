// Russian typography for every text on the page: non-breaking spaces keep short
// words with the next word, particles and dashes with the previous one, and numbers
// with their units, so a line never ends with «в» or starts with «—». Only plain
// spaces are touched; line breaks stay.
const NBSP = ' ';
// Particles (ли, же, бы) go with the previous word instead, see below.
const SHORT = '(?!(?:ли|же|бы) )[а-яёa-z]{1,2}|для|без|над|под|при|про|изо|обо|ото|или|что|как|чем';

const shortWord = new RegExp(`(^|[\\s«„"(/])(${SHORT}) +(?=\\S)`, 'giu');
const particle = / +(ли|же|бы)(?=[\s.,!?;:)»]|$)/giu;
const dash = / +(—)(?= )/g;
const numberGroups = /(\d) +(?=\d{3}(?!\d))/g;
const numberWord = /(\d) +(?=[^\s\d—–(-])/g;
const abbreviation = /(^|\s)(ул|г|д|т|см|стр|им)\. +/giu;

export const nb = (text) => {
  if (typeof text !== 'string') return text;
  let s = text
    .replace(/ {2,}/g, ' ')
    // "16 – 28 см" is a range; a spaced en dash or hyphen between words is a dash.
    .replace(/(\d) [–-] (\d)/g, '$1–$2')
    .replace(/ [–-] /g, ' — ');
  // Twice, for runs of short words: «и в доме».
  s = s.replace(shortWord, `$1$2${NBSP}`).replace(shortWord, `$1$2${NBSP}`);
  return s
    .replace(particle, `${NBSP}$1`)
    .replace(dash, `${NBSP}$1`)
    .replace(numberGroups, `$1${NBSP}`)
    .replace(numberWord, `$1${NBSP}`)
    .replace(abbreviation, `$1$2.${NBSP}`);
};
