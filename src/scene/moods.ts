import { Color, Vector3 } from 'three';

// Colours of the house in its three materials, and of the day around it.

export type Look = 'timber' | 'frame' | 'stone';

// Wall, beam, trim, rafter, roof, window frame, core.
const PALETTES: Record<Look | 'site', string[]> = {
  // БП-90
  timber: ['#ddb27a', '#c8965f', '#74503b', '#c08f60', '#3b4145', '#4d3629', '#a89c8c'],
  // КД-11
  frame: ['#e4dac5', '#efe8d9', '#3a3f43', '#cdbfa6', '#3a4146', '#24282b', '#b9b2a5'],
  // КД-10
  stone: ['#a25a43', '#d9d2c5', '#d5cec1', '#5f4a3a', '#33383c', '#292d30', '#bdb5a8'],
  // БП-90 on site, before the finish
  site: ['#d8ccb4', '#ddd2bb', '#dd9a58', '#d48f4e', '#3b4045', '#e0b078', '#a89c8c'],
};
export const palettes = Object.fromEntries(
  Object.entries(PALETTES).map(([name, list]) => [name, list.map((c) => new Color(c))])
) as Record<Look | 'site', Color[]>;

export type Mood = {
  top: Color;
  middle: Color;
  horizon: Color;
  halo: Color;
  sun: Color;
  sunPower: number;
  sky: Color;
  bounce: Color;
  ambient: number;
  // Direction to the sun: degrees from the terrace axis towards the entrance side, and height.
  az: number;
  el: number;
  glow: number;
  stars: number;
  flakes: Vector3;
};

const mood = (
  sky: [string, string, string],
  halo: string,
  sun: [string, number],
  ambient: [string, string, number],
  az: number,
  el: number,
  glow: number,
  stars: number,
  flakes: [number, number, number]
): Mood => ({
  top: new Color(sky[0]),
  middle: new Color(sky[1]),
  horizon: new Color(sky[2]),
  halo: new Color(halo),
  sun: new Color(sun[0]),
  sunPower: sun[1],
  sky: new Color(ambient[0]),
  bounce: new Color(ambient[1]),
  ambient: ambient[2],
  az,
  el,
  glow,
  stars,
  flakes: new Vector3(...flakes),
});

export const moods = {
  day: mood(
    ['#a9c8de', '#d5e4ee', '#edf3f7'],
    '#fff0d8',
    ['#ffedd2', 3.3],
    ['#c6dcee', '#e9e4dc', 1.75],
    118,
    21,
    0,
    0,
    [1, 1, 1]
  ),
  // A clear day in June, for the houses of the catalogue.
  summer: mood(
    ['#6fa6d8', '#b5d5ec', '#e3eef4'],
    '#fff2d6',
    ['#fff0d6', 3.5],
    ['#d3e1ef', '#cfcfb8', 2.7],
    40,
    41,
    0,
    0,
    [1, 1, 1]
  ),
  // The low sun of the site photo.
  gold: mood(
    ['#7fafd9', '#c3dbec', '#eef0ee'],
    '#ffe0a8',
    ['#ffe7c6', 3.6],
    ['#c2d8ec', '#ece8e1', 1.72],
    52,
    17,
    0,
    0,
    [1, 1, 1]
  ),
  night: mood(
    ['#071820', '#0f2c35', '#20454c'],
    '#12303a',
    ['#a9bfe0', 0.5],
    ['#5f7396', '#3c4658', 0.78],
    128,
    46,
    1,
    1,
    [0.72, 0.82, 0.88]
  ),
};

export const mixMood = (a: Mood, b: Mood, t: number, out: Mood) => {
  (['top', 'middle', 'horizon', 'halo', 'sun', 'sky', 'bounce'] as const).forEach((key) =>
    out[key].lerpColors(a[key], b[key], t)
  );
  (['sunPower', 'ambient', 'az', 'el', 'glow', 'stars'] as const).forEach((key) => {
    out[key] = a[key] + (b[key] - a[key]) * t;
  });
  out.flakes.lerpVectors(a.flakes, b.flakes, t);
  return out;
};

export const copyMood = (m: Mood): Mood =>
  mixMood(m, m, 0, {
    ...m,
    top: new Color(),
    middle: new Color(),
    horizon: new Color(),
    halo: new Color(),
    sun: new Color(),
    sky: new Color(),
    bounce: new Color(),
    flakes: new Vector3(),
  });

// Ground, trees and roof in winter and in the green half of the year.
export const seasons = {
  winter: {
    ground: '#f4f8fb',
    groundDark: '#e1ebf2',
    treeDark: '#15291f',
    treeTip: '#3b664a',
    snow: 1,
    grass: 0,
    bounce: null as string | null,
  },
  summer: {
    ground: '#a2b974',
    groundDark: '#78984f',
    treeDark: '#1b3a28',
    treeTip: '#5c8f55',
    snow: 0,
    grass: 1,
    bounce: '#b9c79a' as string | null,
  },
};
export type Season = keyof typeof seasons;

// Snow lies in Kostroma from mid-November to the end of March.
export const seasonOf = (date: Date): Season => {
  const day = (date.getMonth() + 1) * 100 + date.getDate();
  return day >= 1115 || day <= 331 ? 'winter' : 'summer';
};
