import {
  AmbientLight,
  BoxGeometry,
  Color,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  PointLight,
  Quaternion,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';
import {
  CHIMNEY,
  brickWalls,
  framedWalls,
  frameParts,
  roofParts,
  timberWalls,
  windowParts,
  type Part,
} from './house';
import { makeHouseUniforms, orderRange, partsMesh, stackKit } from './parts';
import {
  createFlakes,
  createGround,
  createSky,
  makeFlakeUniforms,
  makeGroundUniforms,
  makeSkyUniforms,
  setSky,
} from './world';
import { createForest, makeTreeUniforms } from './trees';
import { createGlass, createRoofSnow, createSmoke, createWire, makeSnowUniforms } from './details';
import { createPlan } from './plan';
import { PHOTO, photoPose } from './photo';
import {
  copyMood,
  mixMood,
  moods,
  palettes,
  seasons,
  type Look,
  type Mood,
  type Season,
} from './moods';

export type Chapter = 'hero' | 'story' | 'night';
export type Cue = {
  chapter: Chapter;
  // 0…1 through the chapter.
  p: number;
  // The part of the screen that text and cards leave free: the house is fitted into it. Pixels.
  area: Area;
  // Middle of the site photo on the screen and its scale, for the last step of the story.
  photo?: { x: number; y: number; scale: number };
};
export type Area = { left: number; top: number; right: number; bottom: number };

export type StageOptions = {
  season: Season;
  // Motion the visitor did not ask for is left out.
  still: boolean;
  // Called before every frame. null: the picture is covered, nothing to draw.
  cue: () => Cue | null;
  onReady?: () => void;
};

export type Stage = {
  setLook: (look: Look) => void;
  drag: (dx: number) => void;
  release: () => void;
  resize: () => void;
  dispose: () => void;
  debug: { force: Cue | null; time: number };
};

// Height of the plinth over the ground, and the middle of the house on the plan.
const BASE = 0.38;
const CENTER = new Vector3(7.4, 0, 4);

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const damp = (a: number, b: number, rate: number, dt: number) =>
  lerp(a, b, 1 - Math.exp(-rate * dt));
const rad = (d: number) => (d * Math.PI) / 180;

// A camera on an orbit around a point, as far away as it takes to fit w × h metres into the free
// part of the screen. az: degrees from the terrace axis towards the entrance side.
type Shot = {
  az: number;
  el: number;
  at: [number, number, number];
  w: number;
  h: number;
  fov: number;
};

const mixShot = (a: Shot, b: Shot, t: number): Shot => ({
  az: lerp(a.az, b.az, t),
  el: lerp(a.el, b.el, t),
  at: [0, 1, 2].map((i) => lerp(a.at[i], b.at[i], t)) as Shot['at'],
  w: lerp(a.w, b.w, t),
  h: lerp(a.h, b.h, t),
  fov: lerp(a.fov, b.fov, t),
});

// sx, sy: where the middle of the view is on the screen, −1…1, up and right.
type Rig = {
  position: Vector3;
  quaternion: Quaternion;
  fov: number;
  sx: number;
  sy: number;
  dist: number;
};

export const createStage = (canvas: HTMLCanvasElement, options: StageOptions): Stage => {
  const phone = Math.min(window.innerWidth, window.innerHeight) < 700;
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  let ratio = Math.min(window.devicePixelRatio || 1, phone ? 1.75 : 2);

  const scene = new Scene();
  scene.fog = new Fog('#ffffff', 34, 118);
  const camera = new PerspectiveCamera(30, 1, 0.5, 400);

  // Light.
  const sun = new DirectionalLight('#ffffff', 3);
  sun.castShadow = true;
  const half = 27;
  sun.shadow.camera.left = -half;
  sun.shadow.camera.right = half;
  sun.shadow.camera.top = half * 0.72;
  sun.shadow.camera.bottom = -half * 0.72;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 130;
  sun.shadow.mapSize.set(phone ? 2048 : 4096, phone ? 2048 : 3072);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 2.2;
  const sky = new HemisphereLight('#ffffff', '#ffffff', 1);
  const fill = new AmbientLight('#ffffff', 0);
  const terraceLamp = new PointLight('#ffb765', 0, 11, 1.6);
  terraceLamp.position.set(6.2, 2.9 + BASE, 0);
  const porchLamp = new PointLight('#ffb765', 0, 7, 1.7);
  porchLamp.position.set(-1.2, 2.3 + BASE, 4.6);
  scene.add(sun, sun.target, sky, fill, terraceLamp, porchLamp);

  // World.
  const skyUniforms = makeSkyUniforms();
  const groundUniforms = makeGroundUniforms();
  const treeUniforms = makeTreeUniforms();
  const flakeUniforms = makeFlakeUniforms();
  const houseUniforms = makeHouseUniforms();
  scene.add(createSky(skyUniforms));
  const ground = createGround(groundUniforms);
  scene.add(ground);
  const forest = createForest(treeUniforms, !phone);
  forest.forEach((mesh) => scene.add(mesh));
  const flakes = createFlakes(phone ? 700 : 1500, flakeUniforms);
  scene.add(flakes);

  // House.
  const house = new Group();
  house.position.set(-CENTER.x, BASE, -CENTER.z);
  scene.add(house);

  const timber = timberWalls();
  const shared = frameParts();
  const roof = roofParts();
  const { parts: trims, panes } = windowParts();
  const range = orderRange(timber, shared, roof, trims);
  const stacks = stackKit([timber, shared, roof], -BASE);
  const common: Part[] = [...shared, ...roof, ...trims];

  const timberMesh = partsMesh(timber, {
    uniforms: houseUniforms,
    bevel: 0.014,
    roughness: 0.78,
    stack: stacks.poses,
    range,
  });
  const commonMesh = partsMesh(common, {
    uniforms: houseUniforms,
    bevel: 0.01,
    roughness: 0.76,
    stack: stacks.poses,
    range,
  });
  house.add(timberMesh.mesh, commonMesh.mesh);
  // The other two are made when first asked for.
  const walls: Record<Look, ReturnType<typeof partsMesh> | null> = {
    timber: timberMesh,
    frame: null,
    stone: null,
  };
  const wallsOf = (look: Look) => {
    let mesh = walls[look];
    if (!mesh) {
      const parts = look === 'frame' ? framedWalls() : brickWalls();
      mesh = partsMesh(parts, {
        uniforms: houseUniforms,
        bevel: look === 'frame' ? 0.009 : 0,
        roughness: look === 'frame' ? 0.7 : 0.88,
        range: [0, 1e9],
      });
      mesh.sweep.x = 0;
      mesh.mesh.visible = false;
      walls[look] = mesh;
      house.add(mesh.mesh);
    }
    return mesh;
  };

  const glass = createGlass(panes, range, skyUniforms, houseUniforms);
  const roofSnowUniforms = makeSnowUniforms();
  const roofSnow = createRoofSnow(roofSnowUniforms);
  const plan = createPlan(!phone);
  plan.mesh.position.y = 0.012;
  const wire = createWire();
  house.add(glass, roofSnow, plan.mesh, wire.wire);

  // Foundation, porch and steps.
  const stone = new MeshStandardMaterial({ color: '#b9bcbb', roughness: 0.9 });
  const paper = new Color(1.3, 1.36, 1.4);
  const stoneDay = new Color('#aeb1af');
  const slab = (x0: number, x1: number, z0: number, z1: number, top: number) => {
    const mesh = new Mesh(new BoxGeometry(x1 - x0, 1, z1 - z0), stone);
    mesh.position.set((x0 + x1) / 2, top - 0.5, (z0 + z1) / 2);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    house.add(mesh);
  };
  slab(-0.16, 15.2, -0.16, 8.16, 0);
  slab(3.45, 7.55, 8.1, 9.2, -0.03);
  slab(4.9, 7.3, 9.15, 9.55, -0.2);
  slab(15.1, 15.55, 2.6, 5.4, -0.19);

  // Strips under the stacks.
  const stripMaterial = new MeshStandardMaterial({ color: '#8d6a48', roughness: 0.9 });
  const strips = stacks.strips.map(({ c, s, until }) => {
    const mesh = new Mesh(new BoxGeometry(...s), stripMaterial);
    mesh.position.set(...c);
    mesh.castShadow = true;
    mesh.visible = false;
    house.add(mesh);
    return { mesh, until: (until - range[0]) / (range[1] - range[0]) };
  });

  // Chimney of the brick house.
  const chimney = new Group();
  {
    const brick = new MeshStandardMaterial({ color: '#97462f', roughness: 0.9 });
    const cap = new MeshStandardMaterial({ color: '#3a3f43', roughness: 0.6 });
    const body = new Mesh(new BoxGeometry(CHIMNEY.w, 2.6, CHIMNEY.d), brick);
    body.position.set(CHIMNEY.x, CHIMNEY.top - 1.3, CHIMNEY.z);
    const lid = new Mesh(new BoxGeometry(CHIMNEY.w + 0.2, 0.06, CHIMNEY.d + 0.2), cap);
    lid.position.set(CHIMNEY.x, CHIMNEY.top + 0.16, CHIMNEY.z);
    const collar = new Mesh(new BoxGeometry(CHIMNEY.w + 0.12, 0.09, CHIMNEY.d + 0.12), cap);
    collar.position.set(CHIMNEY.x, CHIMNEY.top, CHIMNEY.z);
    [body, lid, collar].forEach((mesh) => {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      chimney.add(mesh);
    });
  }
  chimney.visible = false;
  house.add(chimney);
  const smoke = createSmoke(phone ? 14 : 22);
  smoke.points.position.set(CHIMNEY.x, CHIMNEY.top + 0.2, CHIMNEY.z);
  house.add(smoke.points);

  // Season.
  const season = seasons[options.season];
  groundUniforms.uGround.value.set(season.ground);
  groundUniforms.uGroundDark.value.set(season.groundDark);
  groundUniforms.uGrass.value = season.grass;
  groundUniforms.uSparkle.value = season.snow;
  treeUniforms.uDark.value.set(season.treeDark);
  treeUniforms.uTip.value.set(season.treeTip);
  treeUniforms.uSnowOn.value = season.snow;
  flakes.visible = season.snow > 0;

  // -------------------------------------------------------------------------------------------
  // State.

  const debug: Stage['debug'] = { force: null, time: 0 };
  let width = 1;
  let height = 1;
  let look: Look = 'timber';
  let previous: Look | null = null;
  let sweep = 1;
  let intro = options.still ? 1 : 0;
  let introDelay = 0.25;
  let yaw = 0;
  let yawSpeed = 0;
  let dragging = false;
  let chapter: Chapter | null = null;
  let progress = 0;
  let time = 0;
  let ready = false;
  const now: Mood = copyMood(moods.day);
  const paletteNow = houseUniforms.uPal.value as Color[];
  palettes.timber.forEach((c, i) => paletteNow[i].copy(c));

  const rig: Rig = {
    position: new Vector3(),
    quaternion: new Quaternion(),
    fov: 30,
    sx: 0,
    sy: 0,
    dist: 40,
  };
  const area: Area = { left: 0, top: 0, right: 1, bottom: 1 };
  const eye = new Matrix4();
  const at = new Vector3();
  const UP = new Vector3(0, 1, 0);
  // Tall windows get a wider lens, or the house would be lost in the mist far away.
  const tall = () => clamp((1.25 - width / height) / 0.75);
  const place = (shot: Shot) => {
    const [az, el] = [rad(shot.az), rad(shot.el)];
    const fov = shot.fov * lerp(1, 1.34, tall());
    const lens = 2 * Math.tan(rad(fov) / 2);
    const free = {
      w: Math.max(0.1, (area.right - area.left) / width),
      h: Math.max(0.1, (area.bottom - area.top) / height),
    };
    const dist = Math.max(shot.w / (lens * (width / height) * free.w), shot.h / (lens * free.h));
    at.set(...shot.at);
    rig.position
      .set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az))
      .multiplyScalar(dist)
      .add(at);
    eye.lookAt(rig.position, at, UP);
    rig.quaternion.setFromRotationMatrix(eye);
    rig.fov = fov;
    rig.dist = dist;
    rig.sx = (area.left + area.right) / width - 1;
    rig.sy = 1 - (area.top + area.bottom) / height;
  };

  const heroShot = (p: number): Shot => {
    const settle = 1 - smooth(0, 1, intro);
    return {
      az: 43 + settle * 18 - p * 8 + yaw,
      el: 6.8 + settle * 3 + p * 3,
      at: [0.3, 2.45, 0],
      w: 21 + settle * 2.5,
      h: 8.2,
      fov: 28,
    };
  };

  // The story, by progress.
  const STORY: ({ p: number } & Shot)[] = [
    { p: 0, az: 48, el: 9, at: [0.3, 2.3, 0], w: 20, h: 8.4, fov: 28 },
    { p: 0.2, az: 64, el: 52, at: [0, 0.6, 0.6], w: 20.5, h: 17, fov: 30 },
    { p: 0.29, az: 72, el: 56, at: [0, 0.6, 0.6], w: 20, h: 16.6, fov: 30 },
    { p: 0.43, az: 20, el: 9, at: [3.94, 1.15, 10.87], w: 10.6, h: 5.2, fov: 34 },
    { p: 0.52, az: 27, el: 10, at: [3.4, 1.2, 8.6], w: 12.5, h: 6.2, fov: 34 },
    { p: 0.68, az: 52, el: 17, at: [0.6, 1.7, 2.4], w: 23, h: 12, fov: 30 },
    { p: 0.82, az: 45, el: 6, at: [0.3, 2.2, 0], w: 20, h: 8.4, fov: 30 },
  ];
  const storyShot = (p: number): Shot => {
    let i = 0;
    while (i < STORY.length - 2 && p > STORY[i + 1].p) i += 1;
    const [a, b] = [STORY[i], STORY[i + 1]];
    return mixShot(a, b, smooth(a.p, b.p, p));
  };

  const nightShot = (p: number): Shot => ({
    az: lerp(56, 40, p),
    el: 5.5,
    at: [0.3, 2.4, 0],
    w: 19.6,
    h: 8,
    fov: 30,
  });

  const pose = photoPose();
  pose.position.sub(CENTER).add(new Vector3(0, BASE, 0));
  const photoRig: Rig = { ...pose, fov: 40, sx: 0, sy: 0, dist: 14 };

  // -------------------------------------------------------------------------------------------

  let shadowKey = '';
  const drawShadowsIfChanged = (...values: number[]) => {
    const key = values.map((v) => v.toFixed(3)).join();
    if (key !== shadowKey) {
      shadowKey = key;
      renderer.shadowMap.needsUpdate = true;
    }
  };

  const frame = (dt: number, cue: Cue) => {
    time += dt;
    const jump = chapter !== cue.chapter;
    chapter = cue.chapter;
    progress = jump || options.still ? cue.p : damp(progress, cue.p, 7, dt);
    (Object.keys(area) as (keyof Area)[]).forEach((side) => {
      area[side] = jump || options.still ? cue.area[side] : damp(area[side], cue.area[side], 6, dt);
    });
    const p = progress;

    // Turning the house by hand; it slowly comes back.
    if (!dragging) {
      yaw += yawSpeed * dt;
      yawSpeed = damp(yawSpeed, 0, 2.6, dt);
      if (Math.abs(yawSpeed) < 1) yaw = damp(yaw, Math.round(yaw / 360) * 360, 0.35, dt);
    }

    let build = 1;
    let drop = 1;
    let stock = 0;
    let planned = 0;
    let wired = 0;
    let snow = season.snow;
    let toSite = 0;
    let shown: Look = look;

    if (chapter === 'hero') {
      if (introDelay > 0) introDelay -= dt;
      else if (intro < 1) intro = Math.min(1, intro + dt / 3.4);
      build = intro;
      snow *= smooth(0.8, 1, intro);
      mixMood(moods.day, moods.gold, p * 0.35, now);
      place(heroShot(p));
    } else if (chapter === 'story') {
      shown = 'timber';
      const down = smooth(0.04, 0.17, p);
      const up = clamp((p - 0.5) / 0.27);
      build = p < 0.4 ? 1 - down : up;
      drop = p < 0.36 ? 1 : 0;
      planned = smooth(0.13, 0.24, p);
      wired = smooth(0.18, 0.27, p) * (1 - smooth(0.3, 0.37, p));
      stock = clamp((p - 0.33) / 0.13);
      snow *=
        p < 0.4 ? 1 - smooth(0.02, 0.07, p) : smooth(0.78, 0.83, p) * (1 - smooth(0.84, 0.89, p));
      toSite = smooth(0.8, 0.9, p);
      mixMood(moods.day, moods.gold, smooth(0.28, 0.44, p), now);
      place(storyShot(p));
      const match = smooth(0.8, 0.915, p);
      if (match > 0 && cue.photo) {
        const { x, y, scale } = cue.photo;
        photoRig.fov = (2 * Math.atan(height / 2 / (scale * PHOTO.focal)) * 180) / Math.PI;
        photoRig.sx = (x - width / 2) / (width / 2);
        photoRig.sy = -(y - height / 2) / (height / 2);
        rig.position.lerp(photoRig.position, match);
        rig.quaternion.slerp(photoRig.quaternion, match);
        rig.fov = lerp(rig.fov, photoRig.fov, match);
        rig.sx = lerp(rig.sx, photoRig.sx, match);
        rig.sy = lerp(rig.sy, photoRig.sy, match);
        rig.dist = lerp(rig.dist, photoRig.dist, match);
      }
    } else {
      mixMood(moods.gold, moods.night, smooth(-0.3, 0.3, p), now);
      place(nightShot(p));
    }

    // Walls: the chosen look sweeps over the previous one.
    if (sweep < 1) sweep = options.still ? 1 : Math.min(1, sweep + dt / 1.25);
    const eased = sweep;
    (Object.keys(walls) as Look[]).forEach((name) => {
      const mesh = walls[name];
      if (!mesh) return;
      const incoming = name === shown;
      const outgoing = chapter !== 'story' && sweep < 1 && name === previous;
      mesh.mesh.visible = incoming || outgoing;
      mesh.sweep.x = incoming ? (chapter === 'story' ? 1 : eased) : eased;
      mesh.sweep.y = incoming ? 1 : 0;
    });
    const target = palettes[shown];
    paletteNow.forEach((c, i) => {
      if (chapter === 'story') c.copy(target[i]).lerp(palettes.site[i], toSite);
      else if (previous && sweep < 1) c.lerpColors(palettes[previous][i], target[i], sweep);
      else c.copy(target[i]);
    });
    // Each set of walls has its own colour: the palette follows the one that comes in, so the
    // outgoing walls would change colour on the way. They leave fast enough not to show it.

    const stoneOn = shown === 'stone' ? eased : previous === 'stone' && sweep < 1 ? 1 - eased : 0;
    chimney.visible = stoneOn > 0.02 && build > 0.98;
    chimney.position.y = -2.2 * (1 - stoneOn);
    smoke.points.visible = chimney.visible;
    smoke.uniforms.uOn.value = stoneOn * (season.snow ? 1 : 0.5);

    houseUniforms.uBuild.value = build;
    houseUniforms.uDrop.value = drop;
    houseUniforms.uStock.value = stock;
    houseUniforms.uRoofOn.value = smooth(0.72, 0.95, build);
    houseUniforms.uSpan.value = drop ? 0.16 : 0.07;
    roofSnowUniforms.uSnow.value = Math.max(0.001, snow);
    roofSnow.visible = snow > 0.01 && build > 0.9;
    plan.mesh.visible = planned > 0 && build < 0.6;
    plan.uniforms.uDrawn.value = planned;
    wire.wire.visible = wired > 0.001;
    wire.uniforms.uDrawn.value = wired;
    const taken = build * (1 + houseUniforms.uSpan.value);
    strips.forEach(({ mesh, until }) => {
      mesh.visible = stock > 0.3 && drop === 0 && taken <= until + 0.01;
    });
    stone.color.copy(stoneDay).lerp(paper, planned * (1 - smooth(0.5, 0.75, build)));
    groundUniforms.uHouseOn.value = 0.35 + 0.65 * smooth(0, 0.4, build);

    // Light.
    const [az, el] = [rad(now.az), rad(now.el)];
    const direction = skyUniforms.uSunDir.value;
    direction.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
    const lift = chapter === 'story' ? 3 * smooth(0.3, 0.45, p) * (1 - smooth(0.55, 0.7, p)) : 0;
    sun.target.position.set(0, 0, lift);
    sun.target.updateMatrixWorld();
    sun.position.copy(direction).multiplyScalar(62).add(sun.target.position);
    sun.color.copy(now.sun);
    sun.intensity = now.sunPower;
    sky.color.copy(now.sky);
    sky.groundColor.copy(now.bounce);
    sky.intensity = now.ambient;
    setSky(skyUniforms, now);
    skyUniforms.uStars.value = now.stars;
    const fog = scene.fog as Fog;
    fog.color.copy(now.horizon);
    fog.near = rig.dist - 4;
    fog.far = rig.dist + 82;
    houseUniforms.uGlow.value = now.glow;
    groundUniforms.uGlowOn.value = now.glow * 1.5;
    terraceLamp.intensity = now.glow * 34;
    porchLamp.intensity = now.glow * 9;
    flakeUniforms.uTint.value.copy(now.flakes);
    smoke.uniforms.uTint.value.copy(now.flakes);

    // Camera.
    camera.position.copy(rig.position);
    if (camera.position.y < 0.7) camera.position.y = 0.7;
    camera.quaternion.copy(rig.quaternion);
    camera.fov = rig.fov;
    camera.setViewOffset(
      width,
      height,
      (-rig.sx * width) / 2,
      (rig.sy * height) / 2,
      width,
      height
    );
    camera.updateMatrixWorld();

    const flat = Math.hypot(camera.position.x, camera.position.z);
    treeUniforms.uEye.value.set(camera.position.x / flat, camera.position.z / flat);
    treeUniforms.uEyeDist.value = flat;
    if (!options.still) treeUniforms.uTime.value = time;
    flakeUniforms.uTime.value = options.still ? 0 : time;
    flakeUniforms.uCenter.value.set(camera.position.x * 0.45, 7, camera.position.z * 0.45);
    smoke.uniforms.uTime.value = time;

    drawShadowsIfChanged(
      build,
      drop,
      stock,
      now.az,
      now.el,
      eased,
      snow,
      Math.round(Math.atan2(camera.position.z, camera.position.x) * 40),
      Object.keys(walls).indexOf(shown)
    );
    renderer.render(scene, camera);
  };

  // -------------------------------------------------------------------------------------------

  const resize = () => {
    width = canvas.clientWidth || window.innerWidth;
    height = canvas.clientHeight || window.innerHeight;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const px = height * ratio;
    flakeUniforms.uSize.value = px * 1.6;
    smoke.uniforms.uSize.value = px * 1.7;
  };
  resize();

  // Slow devices get fewer pixels rather than fewer frames.
  let slow = 0;
  let last = 0;
  let raf = 0;
  const loop = (stamp: number) => {
    raf = window.requestAnimationFrame(loop);
    const cue = debug.force || options.cue();
    const dt = Math.min(0.05, last ? (stamp - last) / 1000 : 0.016);
    const gap = last ? stamp - last : 16;
    last = stamp;
    if (!cue) return;
    frame(debug.time ? debug.time : dt, cue);
    if (!ready) {
      ready = true;
      options.onReady?.();
    }
    if (gap < 200) slow = gap > 30 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 45 && ratio > 1) {
      ratio = Math.max(1, ratio - 0.35);
      slow = 0;
      resize();
    }
  };
  raf = window.requestAnimationFrame(loop);

  return {
    debug,
    setLook: (next) => {
      if (next === look) return;
      wallsOf(next);
      previous = look;
      look = next;
      sweep = 0;
    },
    drag: (dx) => {
      dragging = true;
      yaw -= dx * 0.32;
      yawSpeed = damp(yawSpeed, -dx * 0.32 * 60, 14, 0.016);
    },
    release: () => {
      dragging = false;
    },
    resize,
    dispose: () => {
      window.cancelAnimationFrame(raf);
      renderer.dispose();
    },
  };
};
