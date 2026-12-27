// ?scene=off and ?season=summer show what other visitors get: no WebGL, another half of the year.
export const asked = (name: string) => new URLSearchParams(window.location.search).get(name);

export const canDraw = () => {
  if (asked('scene') === 'off') return false;
  try {
    const context = document.createElement('canvas').getContext('webgl2');
    context?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(context);
  } catch {
    return false;
  }
};
