import {
  Color,
  DirectionalLight,
  Fog,
  HemisphereLight,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  PointLight,
  Scene,
  Vector3,
  WebGLRenderer,
  type Camera,
} from 'three';
import { makeSnowUniforms } from '../details';
import { copyMood, mixMood, moods, seasons, type Mood, type Season } from '../moods';
import { createForest, makeTreeUniforms } from '../trees';
import {
  createFlakes,
  createGround,
  createSky,
  makeFlakeUniforms,
  makeGroundUniforms,
  makeSkyUniforms,
  setSky,
} from '../world';
import { buildHouse } from './build';
import type { House, P3 } from './types';

// One house of the catalogue on its own plot: it puts itself together, then can be turned.

export type ViewerOptions = {
  house: House;
  season: Season;
  evening: boolean;
  // Motion the visitor did not ask for is left out.
  still: boolean;
  onReady?: () => void;
};

export type Viewer = {
  setSeason: (season: Season) => void;
  setEvening: (on: boolean) => void;
  // By how many pixels the pointer has moved.
  drag: (dx: number, dy: number) => void;
  release: () => void;
  // Turns the house by itself, in degrees.
  turn: (by: number) => void;
  // Closer or farther, as a factor.
  zoom: (by: number) => void;
  // Nothing is drawn while the picture is out of sight.
  pause: (on: boolean) => void;
  // Puts the house together once more.
  replay: () => void;
  resize: () => void;
  dispose: () => void;
  debug: {
    turn: (az: number, el?: number) => void;
    // Draws one frame through any camera, in the coordinates of the house.
    shoot: (camera: Camera, clean?: boolean) => void;
    parts: number;
  };
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const damp = (a: number, b: number, rate: number, dt: number) =>
  lerp(a, b, 1 - Math.exp(-rate * dt));
const rad = (d: number) => (d * Math.PI) / 180;

const LAWN = ['#7c9857', '#567742'];
const FOV = 27;
const BUILD_TIME = 3.6;
const SLOWING = 2.8;

export const createViewer = (canvas: HTMLCanvasElement, options: ViewerOptions): Viewer => {
  const { house } = options;
  const phone = Math.min(window.innerWidth, window.innerHeight) < 700;
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  let ratio = Math.min(window.devicePixelRatio || 1, 2);

  const scene = new Scene();
  const fog = new Fog('#ffffff', 34, 118);
  scene.fog = fog;
  const camera = new PerspectiveCamera(FOV, 1, 0.5, 400);

  // World.
  const skyUniforms = makeSkyUniforms();
  const groundUniforms = makeGroundUniforms();
  const treeUniforms = makeTreeUniforms();
  const flakeUniforms = makeFlakeUniforms();
  const snowUniforms = makeSnowUniforms();
  scene.add(createSky(skyUniforms));

  const model = buildHouse(house, skyUniforms, snowUniforms);
  const { bounds, uniforms } = model;
  const middle = [0, 1, 2].map((k) => (bounds.from[k] + bounds.to[k]) / 2) as P3;
  const extent = [0, 1, 2].map((k) => bounds.to[k] - bounds.from[k]) as P3;
  model.group.position.set(-middle[0], house.base, -middle[2]);
  scene.add(model.group);

  scene.add(
    createGround(groundUniforms, {
      name: 'model',
      head: /* glsl */ `
        uniform highp sampler3D uShade;
        uniform vec3 uPlot, uPlotSize;
        uniform float uRoofOn;`,
      body: /* glsl */ `
        vec4 near = texture(uShade, vec3((g - uPlot.xz) / uPlotSize.xz, .12 / uPlotSize.y + .03).xzy);
        float shade = mix(1., mix(.3, 1., near.r), uRoofOn);
        float glow = near.b * near.b * 1.5;`,
      uniforms: {
        uShade: uniforms.uShade,
        uRoofOn: uniforms.uRoofOn,
        uPlot: { value: uniforms.uShadeFrom.value.clone().add(model.group.position) },
        uPlotSize: uniforms.uShadeSize,
      },
    })
  );
  createForest(treeUniforms, !phone, false).forEach((mesh) => scene.add(mesh));
  const flakes = createFlakes(phone ? 350 : 700, flakeUniforms);
  scene.add(flakes);

  // Light.
  const sun = new DirectionalLight('#ffffff', 3);
  sun.castShadow = true;
  const half = Math.hypot(extent[0], extent[2]) / 2 + 2;
  sun.shadow.camera.left = -half;
  sun.shadow.camera.right = half;
  sun.shadow.camera.top = half;
  sun.shadow.camera.bottom = -half;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 110;
  sun.shadow.mapSize.set(phone ? 2048 : 3072, phone ? 2048 : 3072);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.025;
  sun.shadow.radius = 2.2;
  const skyLight = new HemisphereLight('#ffffff', '#ffffff', 1);
  // Stands behind the viewer and lights the sides turned away from the sun.
  const fill = new DirectionalLight('#ffffff', 0);
  scene.add(sun, sun.target, skyLight, fill);
  const lampAt: P3[] =
    house.lamps ||
    (house.decks || [])
      .filter(({ thick }) => !thick)
      .slice(0, 2)
      .map(({ x, z, y = 0 }) => [(x[0] + x[1]) / 2, y + 2.3, (z[0] + z[1]) / 2]);
  const lamps = lampAt.map(([x, y, z]) => {
    const lamp = new PointLight('#ffb765', 0, 9, 1.6);
    lamp.position.set(x - middle[0], y + house.base, z - middle[2]);
    scene.add(lamp);
    return lamp;
  });

  // ------------------------------------------------------------------------------------------

  let width = 1;
  let height = 1;
  let { season, evening } = options;
  let winter = season === 'winter' ? 1 : 0;
  let night = evening ? 1 : 0;
  let build = options.still ? 1 : 0;
  let delay = 0.15;
  let az = house.view.az;
  let el = house.view.el ?? 9;
  let azSpeed = 0;
  let zoom = 1;
  let zoomNow = 1;
  let paused = false;
  let dragging = false;
  let time = 0;
  let dirty = true;
  let ready = false;
  const now: Mood = copyMood(moods.day);
  const day: Mood = copyMood(moods.day);

  const corners: Vector3[] = [];
  [0, 1].forEach((i) =>
    [0, 1].forEach((j) =>
      [0, 1].forEach((k) =>
        corners.push(
          new Vector3((i ? 0.5 : -0.5) * extent[0], j ? extent[1] : 0, (k ? 0.5 : -0.5) * extent[2])
        )
      )
    )
  );
  // The nearest the camera can come from this side with the whole house in the picture.
  const target = new Vector3(0, extent[1] * 0.46, 0);
  const ahead = new Vector3();
  const right = new Vector3();
  const up = new Vector3();
  const from = new Vector3();
  const distance = (turn: number, tilt: number) => {
    const [a, e] = [rad(turn), rad(tilt)];
    ahead.set(-Math.cos(e) * Math.cos(a), -Math.sin(e), -Math.cos(e) * Math.sin(a));
    right.set(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(-1);
    up.crossVectors(right, ahead).normalize();
    const tanY = Math.tan(rad(camera.fov) / 2) * 0.86;
    const tanX = Math.tan(rad(camera.fov) / 2) * (width / height) * 0.93;
    return corners.reduce((far, corner) => {
      from.copy(corner).sub(target);
      const depth = from.dot(ahead);
      return Math.max(
        far,
        Math.abs(from.dot(right)) / tanX - depth,
        Math.abs(from.dot(up)) / tanY - depth
      );
    }, 0);
  };
  const farthest = () => {
    let far = 0;
    for (let a = 0; a < 360; a += 15) far = Math.max(far, distance(a, 9));
    return far;
  };
  let widest = 0;
  // The camera stays outside the walls.
  const nearest = Math.hypot(extent[0], extent[2]) * 0.5 + 2.5;

  const light = () => {
    const s = seasons[winter > 0.5 ? 'winter' : 'summer'];
    groundUniforms.uGround.value.set(winter > 0.5 ? s.ground : LAWN[0]);
    groundUniforms.uGroundDark.value.set(winter > 0.5 ? s.groundDark : LAWN[1]);
    groundUniforms.uGrass.value = s.grass;
    groundUniforms.uSparkle.value = s.snow;
    treeUniforms.uDark.value.set(s.treeDark);
    treeUniforms.uTip.value.set(s.treeTip);
    treeUniforms.uSnowOn.value = s.snow;
    mixMood(moods.summer, moods.day, winter > 0.5 ? 1 : 0, day);
    // The sun stands to one side of the usual view, wherever the house looks.
    day.az = house.view.az + (house.view.sun ?? 38);
    // Snow lights the evening by itself; without it the roofs would be black.
    const moon = winter > 0.5 ? {} : { sunPower: 1.3, ambient: 1.6 };
    mixMood(day, { ...moods.night, ...moon, az: day.az + 14 }, night, now);
  };

  const draw = (view: Camera) => {
    light();
    const snow = winter * smooth(0.86, 1, build);
    uniforms.uBuild.value = build;
    uniforms.uRoofOn.value = smooth(0.7, 0.95, build);
    uniforms.uGlow.value = now.glow;
    snowUniforms.uSnow.value = Math.max(0.001, snow);
    model.cover.visible = snow > 0.01;
    model.clear.forEach((mesh) => (mesh.visible = build > 0.93));
    flakes.visible = winter > 0.5;

    const [a, e] = [rad(now.az), rad(now.el)];
    const direction = skyUniforms.uSunDir.value;
    direction.set(Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a));
    sun.position.copy(direction).multiplyScalar(50);
    sun.color.copy(now.sun);
    sun.intensity = now.sunPower;
    skyLight.color.copy(now.sky);
    skyLight.groundColor.copy(now.bounce);
    skyLight.intensity = now.ambient;
    setSky(skyUniforms, now);
    skyUniforms.uStars.value = now.stars;
    fog.color.copy(now.horizon);
    groundUniforms.uGlowOn.value = now.glow * 1.5;
    lamps.forEach((lamp) => (lamp.intensity = now.glow * 15 * smooth(0.8, 1, build)));
    flakeUniforms.uTint.value.copy(now.flakes);

    view.updateMatrixWorld();
    const eye = view.getWorldPosition(from);
    const flat = Math.max(1, Math.hypot(eye.x, eye.z));
    const against = 0.5 - ((eye.x / flat) * Math.cos(a) + (eye.z / flat) * Math.sin(a)) / 2;
    fill.position.copy(eye);
    fill.color.copy(now.sky);
    fill.intensity = now.sunPower * 0.42 * smooth(0.3, 0.9, against);
    treeUniforms.uEye.value.set(eye.x / flat, eye.z / flat);
    treeUniforms.uEyeDist.value = flat;
    fog.near = flat - 4;
    fog.far = flat + 82;
    flakeUniforms.uTime.value = options.still ? 0 : time;
    flakeUniforms.uCenter.value.set(eye.x * 0.45, 7, eye.z * 0.45);
    renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, view);
  };

  const frame = (dt: number) => {
    time += dt;
    if (delay > 0) delay -= dt;
    else if (build < 1) build = Math.min(1, build + dt / BUILD_TIME);
    const step = options.still ? 1 : dt / 0.7;
    night = evening ? Math.min(1, night + step) : Math.max(0, night - step);
    if (!dragging) {
      az += azSpeed * dt;
      azSpeed = damp(azSpeed, 0, SLOWING, dt);
    }
    const arrive = 1 - smooth(0, 1, build);
    const turn = az + arrive * 32;
    const tilt = el + arrive * 7;
    zoomNow = options.still ? zoom : damp(zoomNow, zoom, 9, dt);
    const whole = lerp(distance(turn, tilt), widest, 0.45) * (1 + arrive * 0.12);
    const dist = Math.max(Math.min(whole, nearest), whole / zoomNow);
    const [a, e] = [rad(turn), rad(tilt)];
    camera.position
      .set(Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a))
      .multiplyScalar(dist)
      .add(target);
    camera.position.y = Math.max(0.6, camera.position.y);
    camera.lookAt(target);
    draw(camera);
  };

  const moving = () =>
    build < 1 ||
    dragging ||
    Math.abs(azSpeed) > 0.4 ||
    Math.abs(zoom - zoomNow) > 0.002 ||
    night !== (evening ? 1 : 0) ||
    (winter > 0.5 && !options.still);

  const resize = () => {
    width = canvas.clientWidth || 640;
    height = canvas.clientHeight || 420;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Tall pictures get a wider lens, or the house would be lost in the mist far away.
    camera.fov = FOV * lerp(1, 1.3, clamp((1.25 - camera.aspect) / 0.75));
    camera.updateProjectionMatrix();
    flakeUniforms.uSize.value = height * ratio * 1.6;
    widest = farthest();
    dirty = true;
  };
  resize();

  let raf = 0;
  let last = 0;
  let slow = 0;
  const loop = (stamp: number) => {
    raf = window.requestAnimationFrame(loop);
    const gap = last ? stamp - last : 16;
    last = stamp;
    if (paused || (!dirty && !moving())) {
      slow = 0;
      return;
    }
    dirty = false;
    frame(Math.min(0.05, gap / 1000));
    if (!ready) {
      ready = true;
      options.onReady?.();
    }
    // Slow devices get fewer pixels rather than fewer frames.
    if (gap < 200) slow = gap > 32 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 40 && ratio > 1) {
      ratio = Math.max(1, ratio - 0.35);
      slow = 0;
      resize();
    }
  };
  raf = window.requestAnimationFrame(loop);

  return {
    setSeason: (next) => {
      season = next;
      winter = season === 'winter' ? 1 : 0;
      dirty = true;
    },
    setEvening: (on) => {
      evening = on;
      dirty = true;
    },
    drag: (dx, dy) => {
      dragging = true;
      az -= dx * 0.34;
      el = clamp(el + dy * 0.2, 1.5, 62);
      azSpeed = damp(azSpeed, -dx * 0.34 * 60, 14, 0.016);
      dirty = true;
    },
    release: () => {
      dragging = false;
      dirty = true;
    },
    turn: (by) => {
      azSpeed += by * SLOWING;
      dirty = true;
    },
    zoom: (by) => {
      zoom = clamp(zoom * by, 1, 2.6);
      dirty = true;
    },
    pause: (on) => {
      paused = on;
      dirty = true;
    },
    replay: () => {
      build = options.still ? 1 : 0;
      delay = 0.1;
      dirty = true;
    },
    resize,
    dispose: () => {
      window.cancelAnimationFrame(raf);
      scene.traverse((item) => {
        const { geometry, material } = item as {
          geometry?: { dispose: () => void };
          material?: { dispose: () => void };
        };
        geometry?.dispose();
        material?.dispose();
      });
      uniforms.uShade.value?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
    debug: {
      parts: model.count,
      turn: (nextAz, nextEl) => {
        az = nextAz;
        if (nextEl !== undefined) el = nextEl;
        build = 1;
        frame(0);
      },
      shoot: (view, clean = false) => {
        build = 1;
        view.position.add(model.group.position);
        const hidden = clean
          ? scene.children.filter((item) => item !== model.group && !('isLight' in item))
          : [];
        hidden.forEach((item) => (item.visible = false));
        if (clean) scene.background = new Color('#ffffff');
        draw(view);
        hidden.forEach((item) => (item.visible = true));
        scene.background = null;
        view.position.sub(model.group.position);
      },
    },
  };
};
