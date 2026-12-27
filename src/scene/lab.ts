// Scene playground for development: ?at=story:0.5&look=stone&season=summer
import { createStage, type Chapter } from './stage';
import type { Look, Season } from './moods';

const q = new URLSearchParams(window.location.search);
const [chapter, p] = (q.get('at') || 'hero:0').split(':');
const stage = createStage(document.getElementById('c') as HTMLCanvasElement, {
  season: (q.get('season') as Season) || 'winter',
  still: q.has('still'),
  cue: () => {
    const scale = Math.max(window.innerWidth / 1280, window.innerHeight / 960);
    return {
      chapter: chapter as Chapter,
      p: Number(p),
      area: { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight },
      photo: { x: window.innerWidth / 2, y: window.innerHeight / 2, scale },
    };
  },
});
const look = q.get('look') as Look | null;
if (look) stage.setLook(look);
window.addEventListener('resize', stage.resize);
Object.assign(window, { stage });
