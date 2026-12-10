import * as THREE from 'three';
import { TreeNodeData } from './tree3dLayout';

export type TreeSeasonPreference =
  | 'auto'
  | 'default'
  | 'spring'
  | 'summer'
  | 'autumn'
  | 'winter';

export type ResolvedTreeSeason =
  | 'default'
  | 'spring'
  | 'summer'
  | 'autumn'
  | 'winter';

export interface SeasonLightingConfig {
  bgHex: string;
  fogHex: string;
  fogDensity: number;
  exposure: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  keyColor: number;
  keyIntensity: number;
  keyPosition: [number, number, number];
  rimColor: number;
  rimIntensity: number;
  hasLeaves: boolean;
  leafPalette: string[];
  nodeLeafHex: number;
  moundHex: number;
  barkTintHex: number;
  woodBranchHex: string;
}

export interface SeasonalEnvironmentHandle {
  group: THREE.Group;
  hasAnimation: boolean;
  update: (elapsed: number, delta: number) => void;
}

/**
 * Detects the current astronomical season in Brazil (Southern Hemisphere).
 * - Primavera: 22 Sep – 20 Dec
 * - Verão:     21 Dec – 19 Mar
 * - Outono:    20 Mar – 20 Jun
 * - Inverno:   21 Jun – 21 Sep
 */
export function detectCurrentSeason(
  date: Date = new Date()
): Exclude<ResolvedTreeSeason, 'default'> {
  const month = date.getMonth() + 1; // 1..12
  const day = date.getDate();
  const md = month * 100 + day;

  if (md >= 922 && md <= 1220) return 'spring';
  if (md >= 1221 || md <= 319) return 'summer';
  if (md >= 320 && md <= 620) return 'autumn';
  return 'winter';
}

export const SEASON_LABELS: Record<ResolvedTreeSeason, string> = {
  default: 'Padrão',
  spring: 'Primavera',
  summer: 'Verão',
  autumn: 'Outono',
  winter: 'Inverno',
};

export const SEASON_LIGHTING: Record<ResolvedTreeSeason, SeasonLightingConfig> = {
  default: {
    bgHex: '#080F1D',
    fogHex: '#080F1D',
    fogDensity: 0.0105,
    exposure: 1.1,
    hemiSky: 0x93c5fd,
    hemiGround: 0x0f172a,
    hemiIntensity: 0.85,
    keyColor: 0xfff5e8,
    keyIntensity: 1.45,
    keyPosition: [14, 24, 16],
    rimColor: 0x38bdf8,
    rimIntensity: 0.8,
    hasLeaves: true,
    leafPalette: ['#134E4A', '#166534', '#14532D', '#1E3A5F', '#0F766E'],
    nodeLeafHex: 0x166534,
    moundHex: 0x132a24,
    barkTintHex: 0x523a2c,
    woodBranchHex: '#4E3829',
  },
  spring: {
    bgHex: '#7CC6FE',
    fogHex: '#CBEBFF',
    fogDensity: 0.0068,
    exposure: 1.16,
    hemiSky: 0xbfe7ff,
    hemiGround: 0x4d8b31,
    hemiIntensity: 1.1,
    keyColor: 0xfff8e1,
    keyIntensity: 1.75,
    keyPosition: [18, 28, 18],
    rimColor: 0x93c5fd,
    rimIntensity: 0.55,
    hasLeaves: true,
    leafPalette: ['#22C55E', '#4ADE80', '#16A34A', '#86EFAC', '#15803D'],
    nodeLeafHex: 0x22c55e,
    moundHex: 0x2f8f3c,
    barkTintHex: 0x6b4c35,
    woodBranchHex: '#634631',
  },
  summer: {
    bgHex: '#38BDF8',
    fogHex: '#BAE6FD',
    fogDensity: 0.0052,
    exposure: 1.32,
    hemiSky: 0xe0f2fe,
    hemiGround: 0x3f8f29,
    hemiIntensity: 1.25,
    keyColor: 0xfff6c2,
    keyIntensity: 2.35,
    keyPosition: [22, 34, 14],
    rimColor: 0xfde047,
    rimIntensity: 0.65,
    hasLeaves: true,
    leafPalette: ['#15803D', '#22C55E', '#65A30D', '#16A34A', '#4D7C0F'],
    nodeLeafHex: 0x16a34a,
    moundHex: 0x1f7a2c,
    barkTintHex: 0x694930,
    woodBranchHex: '#60422B',
  },
  autumn: {
    bgHex: '#C26D3A',
    fogHex: '#E8A872',
    fogDensity: 0.0075,
    exposure: 1.14,
    hemiSky: 0xfde68a,
    hemiGround: 0x92400e,
    hemiIntensity: 1.0,
    keyColor: 0xffd29d,
    keyIntensity: 1.72,
    keyPosition: [-18, 22, 18],
    rimColor: 0xf59e0b,
    rimIntensity: 0.72,
    hasLeaves: true,
    leafPalette: ['#EA580C', '#F59E0B', '#DC2626', '#D97706', '#B45309'],
    nodeLeafHex: 0xea580c,
    moundHex: 0xa1551c,
    barkTintHex: 0x5c3c28,
    woodBranchHex: '#5A3A26',
  },
  winter: {
    bgHex: '#1B2A44',
    fogHex: '#334E6E',
    fogDensity: 0.0082,
    exposure: 1.12,
    hemiSky: 0xcbe4ff,
    hemiGround: 0xcbd5e1,
    hemiIntensity: 0.95,
    keyColor: 0xe2f1ff,
    keyIntensity: 1.48,
    keyPosition: [12, 26, 18],
    rimColor: 0x7dd3fc,
    rimIntensity: 0.78,
    hasLeaves: false,
    leafPalette: [],
    nodeLeafHex: 0x94a3b8,
    moundHex: 0xe2e8f0,
    barkTintHex: 0x4c4846,
    woodBranchHex: '#4A4644',
  },
};

function makePrng(initialSeed: number) {
  let seed = initialSeed;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

/**
 * Procedural sky dome with vertical seasonal gradient (BackSide sphere)
 */
function createSkyDome(
  topHex: string,
  midHex: string,
  horizonHex: string,
  groundHex: string
): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, topHex);
  grad.addColorStop(0.34, midHex);
  grad.addColorStop(0.54, horizonHex);
  grad.addColorStop(0.62, groundHex);
  grad.addColorStop(1.0, groundHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  const geo = new THREE.SphereGeometry(96, 28, 20);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'SeasonalSkyDome';
  return mesh;
}

/**
 * Procedural seasonal ground texture (sRGB grass / high-contrast summer grass / amber autumn grass / sparkling snow)
 */
function createSeasonalGroundTexture(
  season: Exclude<ResolvedTreeSeason, 'default'>,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = makePrng(season === 'spring' ? 1101 : season === 'summer' ? 2202 : season === 'autumn' ? 3303 : 4404);

  if (season === 'spring') {
    ctx.fillStyle = '#3B9E47';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 420; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 8 + rand() * 24;
      ctx.fillStyle =
        rand() > 0.45 ? 'rgba(102, 204, 92, 0.28)' : 'rgba(34, 128, 52, 0.25)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 900; i++) {
      const x = rand() * size;
      const y = rand() * size;
      ctx.strokeStyle =
        rand() > 0.5 ? 'rgba(134, 239, 172, 0.45)' : 'rgba(22, 101, 52, 0.35)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rand() - 0.5) * 4, y - 4 - rand() * 6);
      ctx.stroke();
    }
  } else if (season === 'summer') {
    // High-contrast sunlit grass with rich emerald pockets & vivid lime highlights
    ctx.fillStyle = '#2E8B22';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 360; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 10 + rand() * 28;
      ctx.fillStyle =
        rand() > 0.5 ? 'rgba(132, 230, 56, 0.38)' : 'rgba(13, 74, 24, 0.42)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 1050; i++) {
      const x = rand() * size;
      const y = rand() * size;
      ctx.strokeStyle =
        rand() > 0.45 ? 'rgba(190, 242, 100, 0.58)' : 'rgba(10, 58, 22, 0.5)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rand() - 0.5) * 5, y - 5 - rand() * 7);
      ctx.stroke();
    }
  } else if (season === 'autumn') {
    // Warm amber & burnt-orange autumn grass with fallen leaf speckles
    ctx.fillStyle = '#B8661E';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 380; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 10 + rand() * 26;
      const pick = rand();
      ctx.fillStyle =
        pick > 0.6
          ? 'rgba(245, 158, 11, 0.34)'
          : pick > 0.25
          ? 'rgba(217, 119, 6, 0.32)'
          : 'rgba(146, 64, 14, 0.35)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 750; i++) {
      const x = rand() * size;
      const y = rand() * size;
      ctx.strokeStyle =
        rand() > 0.5 ? 'rgba(251, 191, 36, 0.48)' : 'rgba(120, 53, 15, 0.42)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rand() - 0.5) * 5, y - 4 - rand() * 6);
      ctx.stroke();
    }
    // Scattered fallen leaf dots on ground
    const leafCols = ['#EA580C', '#DC2626', '#F59E0B', '#9A3412'];
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = leafCols[i % leafCols.length];
      ctx.beginPath();
      ctx.ellipse(
        rand() * size,
        rand() * size,
        2.5 + rand() * 2.5,
        1.4 + rand() * 1.4,
        rand() * Math.PI,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  } else {
    // Winter snow blanket with cool powder drifts and frost sparkle
    ctx.fillStyle = '#E8F1FA';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 240; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 14 + rand() * 34;
      ctx.fillStyle =
        rand() > 0.45 ? 'rgba(255, 255, 255, 0.55)' : 'rgba(186, 214, 240, 0.36)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 320; i++) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.fillRect(rand() * size, rand() * size, 2, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createRadialGlowSprite(
  innerRgba: string,
  midRgba: string,
  outerRgba: string,
  scale: number
): THREE.Sprite {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, innerRgba);
  g.addColorStop(0.38, midRgba);
  g.addColorStop(1, outerRgba);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scale, scale, 1);
  return sprite;
}

function createCloudCluster(scale: number, tint = 0xffffff): THREE.Group {
  const cloud = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: tint,
    roughness: 0.92,
    metalness: 0.0,
    transparent: true,
    opacity: 0.92,
  });
  const puffs: [number, number, number, number][] = [
    [0, 0.25, 0, 1.35],
    [-1.25, 0, 0.15, 1.0],
    [1.3, -0.05, -0.1, 1.05],
    [-0.55, 0.62, -0.25, 0.92],
    [0.65, 0.55, 0.2, 0.88],
  ];
  for (const [x, y, z, r] of puffs) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat);
    m.position.set(x, y, z);
    m.scale.set(1.15, 0.72, 0.85);
    cloud.add(m);
  }
  cloud.scale.setScalar(scale);
  return cloud;
}

interface AnimatedBird {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  orbitRadius: number;
  orbitHeight: number;
  speed: number;
  phase: number;
  perched: boolean;
  basePos: THREE.Vector3;
}

function createStylizedBird(bodyHex: number, wingHex: number, scale = 1): {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
} {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyHex,
    roughness: 0.5,
    metalness: 0.05,
  });
  const wingMat = new THREE.MeshStandardMaterial({
    color: wingHex,
    roughness: 0.5,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const beakMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.35,
  });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), bodyMat);
  body.scale.set(0.85, 0.8, 1.45);
  group.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), bodyMat);
  head.position.set(0, 0.12, 0.25);
  group.add(head);

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 6), beakMat);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.11, 0.4);
  group.add(beak);

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24, 5), wingMat);
  tail.rotation.x = -Math.PI / 2.2;
  tail.position.set(0, 0.04, -0.34);
  group.add(tail);

  const wingGeo = new THREE.BoxGeometry(0.46, 0.03, 0.22);
  wingGeo.translate(0.23, 0, 0);
  const leftWing = new THREE.Mesh(wingGeo, wingMat);
  leftWing.position.set(0.08, 0.06, 0.02);
  group.add(leftWing);

  const rightWingGeo = new THREE.BoxGeometry(0.46, 0.03, 0.22);
  rightWingGeo.translate(-0.23, 0, 0);
  const rightWing = new THREE.Mesh(rightWingGeo, wingMat);
  rightWing.position.set(-0.08, 0.06, 0.02);
  group.add(rightWing);

  group.scale.setScalar(scale);
  return { group, leftWing, rightWing };
}

function createSmallRabbit(furHex = 0xf5efe6): THREE.Group {
  const g = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({ color: furHex, roughness: 0.78 });
  const earInnerMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.7 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), furMat);
  body.scale.set(0.9, 0.85, 1.25);
  body.position.y = 0.26;
  body.castShadow = true;
  g.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), furMat);
  head.position.set(0, 0.48, 0.28);
  g.add(head);

  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), furMat);
  tail.position.set(0, 0.24, -0.36);
  g.add(tail);

  [-0.07, 0.07].forEach((ox) => {
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.22, 4, 6), furMat);
    ear.position.set(ox, 0.74, 0.24);
    ear.rotation.z = -ox * 1.6;
    ear.rotation.x = -0.15;
    g.add(ear);
  });

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), earInnerMat);
  nose.position.set(0, 0.47, 0.48);
  g.add(nose);

  return g;
}

function createSmallSquirrel(): THREE.Group {
  const g = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.75 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.8 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), furMat);
  body.scale.set(0.85, 1.05, 1.15);
  body.position.y = 0.22;
  body.castShadow = true;
  g.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), furMat);
  head.position.set(0, 0.42, 0.16);
  g.add(head);

  // Iconic curled bushy tail
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.18, -0.18),
    new THREE.Vector3(0, 0.45, -0.34),
    new THREE.Vector3(0, 0.66, -0.16),
  ]);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 10, 0.11, 7, false), furMat);
  g.add(tail);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), bellyMat);
  belly.position.set(0, 0.22, 0.12);
  g.add(belly);

  return g;
}

interface AnimatedButterfly {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  center: THREE.Vector3;
  radius: number;
  speed: number;
  phase: number;
}

function createButterfly(wingHex: number, accentHex: number): {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
} {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.5 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.18, 4, 6), bodyMat);
  body.rotation.x = Math.PI / 2;
  group.add(body);

  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.bezierCurveTo(0.16, 0.22, 0.36, 0.18, 0.32, 0.02);
  wingShape.bezierCurveTo(0.28, -0.14, 0.14, -0.2, 0, -0.06);
  wingShape.closePath();

  const wingGeo = new THREE.ShapeGeometry(wingShape);
  const wingMat = new THREE.MeshStandardMaterial({
    color: wingHex,
    emissive: accentHex,
    emissiveIntensity: 0.35,
    roughness: 0.35,
    side: THREE.DoubleSide,
  });

  const leftWing = new THREE.Mesh(wingGeo, wingMat);
  leftWing.rotation.x = -Math.PI / 2;
  group.add(leftWing);

  const rightWing = new THREE.Mesh(wingGeo, wingMat);
  rightWing.rotation.x = -Math.PI / 2;
  rightWing.scale.x = -1;
  group.add(rightWing);

  group.scale.setScalar(1.25);
  return { group, leftWing, rightWing };
}

/**
 * Builds a backlit dark silhouette of Santa's sleigh pulled by 3 reindeer
 * gliding across the distant winter sky behind the tree!
 */
function createSantaSilhouette(): THREE.Group {
  const root = new THREE.Group();
  root.name = 'SantaSleighSilhouette';

  const silMat = new THREE.MeshBasicMaterial({
    color: 0x09111f,
    transparent: true,
    opacity: 0.92,
    fog: false,
  });
  const lanternMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    fog: false,
  });
  const rudolphMat = new THREE.MeshBasicMaterial({
    color: 0xef4444,
    fog: false,
  });

  // Sleigh body (curved silhouette shape)
  const sleighShape = new THREE.Shape();
  sleighShape.moveTo(-2.0, 0.0);
  sleighShape.lineTo(1.5, 0.0);
  sleighShape.quadraticCurveTo(2.1, 0.15, 2.2, 0.85);
  sleighShape.lineTo(1.75, 0.85);
  sleighShape.quadraticCurveTo(1.4, 0.45, 0.4, 0.55);
  sleighShape.lineTo(-0.5, 1.3);
  sleighShape.quadraticCurveTo(-1.45, 1.45, -1.9, 0.85);
  sleighShape.closePath();
  const sleighMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(sleighShape, { depth: 0.25, bevelEnabled: false }), silMat);
  root.add(sleighMesh);

  // Sleigh runners
  const runnerCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.3, -0.32, 0.12),
    new THREE.Vector3(0.0, -0.35, 0.12),
    new THREE.Vector3(2.2, -0.25, 0.12),
    new THREE.Vector3(2.7, 0.3, 0.12),
  ]);
  const runner = new THREE.Mesh(new THREE.TubeGeometry(runnerCurve, 14, 0.08, 6, false), silMat);
  root.add(runner);

  // Santa torso + sack + hat silhouette
  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.68, 10, 8), silMat);
  sack.position.set(-0.95, 1.25, 0.12);
  root.add(sack);

  const santaBody = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), silMat);
  santaBody.scale.set(0.95, 1.2, 0.7);
  santaBody.position.set(0.3, 1.2, 0.12);
  root.add(santaBody);

  const santaHead = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), silMat);
  santaHead.position.set(0.35, 1.9, 0.12);
  root.add(santaHead);

  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.65, 8), silMat);
  hat.position.set(0.18, 2.3, 0.12);
  hat.rotation.z = 0.45;
  root.add(hat);

  // Tiny warm sleigh lantern
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), lanternMat);
  lantern.position.set(2.15, 0.95, 0.12);
  root.add(lantern);

  // 3 Leaping Reindeer silhouettes ahead of the sleigh
  const reinOffsets = [4.6, 7.2, 9.8];
  reinOffsets.forEach((rx, idx) => {
    const deer = new THREE.Group();
    deer.position.set(rx, 0.35 + (idx % 2 === 0 ? 0.25 : -0.05), 0.12);

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.85, 4, 8), silMat);
    torso.rotation.z = Math.PI / 2 - 0.14;
    deer.add(torso);

    const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.48, 4, 6), silMat);
    neck.position.set(0.52, 0.34, 0);
    neck.rotation.z = -0.45;
    deer.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 8), silMat);
    head.scale.set(1.3, 0.85, 0.8);
    head.position.set(0.75, 0.62, 0);
    deer.add(head);

    // Antlers
    const antler = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.55, 5), silMat);
    antler.position.set(0.66, 0.96, 0);
    antler.rotation.z = 0.28;
    deer.add(antler);

    // Leaping legs
    const frontLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.65, 5), silMat);
    frontLeg.position.set(0.45, -0.35, 0);
    frontLeg.rotation.z = 0.65;
    deer.add(frontLeg);

    const backLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.65, 5), silMat);
    backLeg.position.set(-0.45, -0.35, 0);
    backLeg.rotation.z = -0.65;
    deer.add(backLeg);

    // Subtle red nose on lead reindeer!
    if (idx === reinOffsets.length - 1) {
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), rudolphMat);
      nose.position.set(0.98, 0.61, 0);
      deer.add(nose);
    }

    root.add(deer);
  });

  // Slender reins linking sleigh to lead reindeer
  const reinsCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.7, 1.35, 0.12),
    new THREE.Vector3(4.5, 0.9, 0.12),
    new THREE.Vector3(10.2, 1.0, 0.12),
  ]);
  const reins = new THREE.Mesh(new THREE.TubeGeometry(reinsCurve, 12, 0.035, 5, false), silMat);
  root.add(reins);

  root.scale.setScalar(1.05);
  return root;
}

/**
 * Builds the complete 3D seasonal world + live animation updater for Tree mode.
 * Returns an empty non-animated group for 'default' (which uses the tactical dark stage).
 */
export function buildSeasonalEnvironment(
  season: ResolvedTreeSeason,
  nodes: TreeNodeData[],
  maxAnisotropy: number,
  sobrietyMode: boolean
): SeasonalEnvironmentHandle {
  const group = new THREE.Group();
  group.name = `SeasonalEnv_${season}`;

  if (season === 'default') {
    return { group, hasAnimation: false, update: () => {} };
  }

  const rand = makePrng(
    season === 'spring' ? 7711 : season === 'summer' ? 7722 : season === 'autumn' ? 7733 : 7744
  );

  // 1. Seasonal Sky Dome
  if (season === 'spring') {
    group.add(createSkyDome('#2563EB', '#60A5FA', '#DBEAFE', '#4ADE80'));
  } else if (season === 'summer') {
    group.add(createSkyDome('#0284C7', '#38BDF8', '#E0F2FE', '#2E8B22'));
  } else if (season === 'autumn') {
    group.add(createSkyDome('#7C2D12', '#D97706', '#FDE68A', '#9A3412'));
  } else {
    group.add(createSkyDome('#0B162C', '#1E3A5F', '#64748B', '#CBD5E1'));
  }

  // 2. Seasonal Ground Terrain Plane (flushed at y = 0.01 so roots & animals rest naturally)
  const groundTex = createSeasonalGroundTexture(season, maxAnisotropy);
  const groundGeo = new THREE.CircleGeometry(68, 48);
  groundGeo.rotateX(-Math.PI / 2);
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundTex,
    roughness: season === 'winter' ? 0.58 : season === 'summer' ? 0.82 : 0.9,
    metalness: season === 'winter' ? 0.08 : 0.02,
  });
  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.position.y = 0.01;
  groundMesh.receiveShadow = true;
  group.add(groundMesh);

  // Pre-allocated animation helpers (zero allocations per frame)
  const dummy = new THREE.Object3D();
  const updaters: Array<(elapsed: number, delta: number) => void> = [];

  // =========================================================================
  // SPRING: Blue sky, drifting clouds, green meadow + flowers, birds & small animals
  // =========================================================================
  if (season === 'spring') {
    // Drifting fluffy white clouds
    const clouds: { mesh: THREE.Group; baseX: number; speed: number }[] = [];
    const cloudSpots: [number, number, number, number][] = [
      [-24, 24, -28, 2.3],
      [-5, 27, -34, 2.8],
      [18, 25, -26, 2.2],
      [30, 22, -20, 1.8],
      [-32, 21, -18, 1.9],
    ];
    cloudSpots.forEach(([cx, cy, cz, cs], i) => {
      const c = createCloudCluster(cs, 0xffffff);
      c.position.set(cx, cy, cz);
      group.add(c);
      clouds.push({ mesh: c, baseX: cx, speed: 0.45 + i * 0.08 });
    });

    // Instanced Meadow Wildflowers (petals + stems)
    const flowerCount = 85;
    const stemGeo = new THREE.CylinderGeometry(0.025, 0.03, 0.34, 5);
    stemGeo.translate(0, 0.17, 0);
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.8 });
    const stemInst = new THREE.InstancedMesh(stemGeo, stemMat, flowerCount);

    const bloomGeo = new THREE.DodecahedronGeometry(0.14, 0);
    bloomGeo.scale(1.15, 0.55, 1.15);
    bloomGeo.translate(0, 0.36, 0);
    const bloomMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.45,
      emissive: 0x111111,
      emissiveIntensity: 0.15,
    });
    const bloomInst = new THREE.InstancedMesh(bloomGeo, bloomMat, flowerCount);

    const flowerPalette = [
      new THREE.Color('#F472B6'),
      new THREE.Color('#FACC15'),
      new THREE.Color('#FFFFFF'),
      new THREE.Color('#C084FC'),
      new THREE.Color('#FB7185'),
      new THREE.Color('#38BDF8'),
    ];
    const tmpCol = new THREE.Color();

    for (let i = 0; i < flowerCount; i++) {
      const a = rand() * Math.PI * 2;
      const r = 3.2 + rand() * 24;
      const fx = Math.cos(a) * r;
      const fz = Math.sin(a) * r;
      const s = 0.75 + rand() * 0.65;
      dummy.position.set(fx, 0.01, fz);
      dummy.rotation.set(0, rand() * Math.PI * 2, (rand() - 0.5) * 0.16);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      stemInst.setMatrixAt(i, dummy.matrix);
      bloomInst.setMatrixAt(i, dummy.matrix);
      tmpCol.copy(flowerPalette[i % flowerPalette.length]);
      bloomInst.setColorAt(i, tmpCol);
    }
    stemInst.instanceMatrix.needsUpdate = true;
    bloomInst.instanceMatrix.needsUpdate = true;
    if (bloomInst.instanceColor) bloomInst.instanceColor.needsUpdate = true;
    stemInst.computeBoundingSphere();
    bloomInst.computeBoundingSphere();
    group.add(stemInst);
    group.add(bloomInst);

    // Animated Birds (4 flying around the crown + 3 perched near Gate/triage branches)
    const birds: AnimatedBird[] = [];
    const birdPalettes: [number, number][] = [
      [0x2563eb, 0x60a5fa],
      [0xf59e0b, 0xfcd34d],
      [0xef4444, 0xfca5a5],
      [0x0ea5e9, 0xbae6fd],
    ];
    for (let i = 0; i < 4; i++) {
      const [bc, wc] = birdPalettes[i % birdPalettes.length];
      const b = createStylizedBird(bc, wc, 0.95);
      group.add(b.group);
      birds.push({
        ...b,
        orbitRadius: 11 + i * 3.2,
        orbitHeight: 15.2 + (i % 2) * 2.8,
        speed: 0.36 + i * 0.06,
        phase: (i / 4) * Math.PI * 2,
        perched: false,
        basePos: new THREE.Vector3(),
      });
    }

    // Perched birds resting on gate/triage limbs
    const branchTargets = nodes.filter(
      (n) => n.kind === 'triage_rito' || n.kind === 'triage_objeto' || n.kind === 'gate'
    );
    branchTargets.slice(0, 3).forEach((bn, idx) => {
      const [bc, wc] = birdPalettes[(idx + 1) % birdPalettes.length];
      const b = createStylizedBird(bc, wc, 0.85);
      const pos = new THREE.Vector3(
        bn.position.x + (idx === 0 ? -0.75 : 0.75),
        bn.position.y + 0.58,
        bn.position.z + 0.45
      );
      b.group.position.copy(pos);
      b.group.rotation.y = idx * 1.4 - 0.6;
      group.add(b.group);
      birds.push({
        ...b,
        orbitRadius: 0,
        orbitHeight: 0,
        speed: 2.2 + idx * 0.5,
        phase: idx * 2.1,
        perched: true,
        basePos: pos,
      });
    });

    // Small ground animals: 2 rabbits on the meadow + 1 squirrel near the trunk root flare
    const rabbit1 = createSmallRabbit(0xf8f4ec);
    rabbit1.position.set(-4.6, 0.02, 5.2);
    rabbit1.rotation.y = 0.65;
    group.add(rabbit1);

    const rabbit2 = createSmallRabbit(0xd6c7b2);
    rabbit2.position.set(5.4, 0.02, 4.1);
    rabbit2.rotation.y = -0.85;
    group.add(rabbit2);

    const squirrel = createSmallSquirrel();
    squirrel.position.set(2.1, 0.14, 2.3);
    squirrel.rotation.y = -0.45;
    group.add(squirrel);

    updaters.push((elapsed) => {
      for (const c of clouds) {
        c.mesh.position.x = ((c.baseX + elapsed * c.speed + 48) % 96) - 48;
      }
      for (const b of birds) {
        if (b.perched) {
          const hop = Math.max(0, Math.sin(elapsed * b.speed + b.phase)) ** 6 * 0.18;
          b.group.position.y = b.basePos.y + hop;
          const flutter = hop > 0.02 ? Math.sin(elapsed * 22) * 0.45 : 0.12;
          b.leftWing.rotation.z = flutter;
          b.rightWing.rotation.z = -flutter;
        } else {
          const a = elapsed * b.speed + b.phase;
          const nx = Math.cos(a) * b.orbitRadius;
          const nz = Math.sin(a) * b.orbitRadius * 0.72;
          const ny = b.orbitHeight + Math.sin(elapsed * 1.6 + b.phase) * 0.85;
          b.group.position.set(nx, ny, nz);
          b.group.rotation.y = Math.atan2(-Math.sin(a) * b.orbitRadius, Math.cos(a) * b.orbitRadius * 0.72);
          const flap = Math.sin(elapsed * 11 + b.phase) * 0.68;
          b.leftWing.rotation.z = flap;
          b.rightWing.rotation.z = -flap;
        }
      }
      // Subtle rabbit hopping/breathing & squirrel head bob
      const hop1 = Math.max(0, Math.sin(elapsed * 1.9)) ** 8 * 0.24;
      rabbit1.position.y = 0.02 + hop1;
      const hop2 = Math.max(0, Math.sin(elapsed * 1.6 + 2.4)) ** 8 * 0.22;
      rabbit2.position.y = 0.02 + hop2;
      squirrel.rotation.z = Math.sin(elapsed * 3.1) * 0.06;
    });
  }

  // =========================================================================
  // SUMMER: Bright sunlit atmosphere, glowing 3D sun, high-contrast grass
  // =========================================================================
  if (season === 'summer') {
    const sunGroup = new THREE.Group();
    sunGroup.position.set(26, 29, -36);

    const sunCore = new THREE.Mesh(
      new THREE.SphereGeometry(2.8, 20, 16),
      new THREE.MeshBasicMaterial({ color: 0xfffbeb, fog: false })
    );
    sunGroup.add(sunCore);

    const sunHalo = createRadialGlowSprite(
      'rgba(255, 253, 224, 0.98)',
      'rgba(253, 224, 71, 0.55)',
      'rgba(250, 204, 21, 0)',
      22
    );
    sunGroup.add(sunHalo);
    group.add(sunGroup);

    // 3 crisp summer clouds high on the opposite horizon
    const summerClouds: { mesh: THREE.Group; baseX: number; speed: number }[] = [];
    [
      [-26, 25, -34, 2.2],
      [-6, 28, -40, 2.5],
      [10, 24, -38, 1.7],
    ].forEach(([cx, cy, cz, cs], i) => {
      const c = createCloudCluster(cs, 0xfffdf7);
      c.position.set(cx, cy, cz);
      group.add(c);
      summerClouds.push({ mesh: c, baseX: cx, speed: 0.32 + i * 0.06 });
    });

    // Floating warm sunlit pollen/light motes
    const moteCount = 65;
    const motePositions = new Float32Array(moteCount * 3);
    const moteBases: [number, number, number, number][] = [];
    for (let i = 0; i < moteCount; i++) {
      const a = rand() * Math.PI * 2;
      const r = 3 + rand() * 18;
      const y = 1.5 + rand() * 14;
      motePositions[i * 3] = Math.cos(a) * r;
      motePositions[i * 3 + 1] = y;
      motePositions[i * 3 + 2] = Math.sin(a) * r;
      moteBases.push([motePositions[i * 3], y, motePositions[i * 3 + 2], rand() * Math.PI * 2]);
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
    const moteSprite = createRadialGlowSprite(
      'rgba(255, 251, 235, 0.95)',
      'rgba(253, 224, 71, 0.45)',
      'rgba(253, 224, 71, 0)',
      1
    );
    const moteMat = new THREE.PointsMaterial({
      size: 0.48,
      map: (moteSprite.material as THREE.SpriteMaterial).map,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    moteSprite.material.dispose();
    const motes = new THREE.Points(moteGeo, moteMat);
    group.add(motes);

    updaters.push((elapsed) => {
      const pulse = 21.5 + Math.sin(elapsed * 1.4) * 1.4;
      sunHalo.scale.set(pulse, pulse, 1);
      for (const c of summerClouds) {
        c.mesh.position.x = ((c.baseX + elapsed * c.speed + 48) % 96) - 48;
      }
      const posAttr = moteGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < moteCount; i++) {
        const [bx, by, bz, ph] = moteBases[i];
        posAttr.setXYZ(
          i,
          bx + Math.sin(elapsed * 0.7 + ph) * 0.75,
          by + Math.cos(elapsed * 0.9 + ph) * 0.55,
          bz + Math.cos(elapsed * 0.6 + ph) * 0.65
        );
      }
      posAttr.needsUpdate = true;
    });
  }

  // =========================================================================
  // AUTUMN: Amber/orange grass, falling colorful leaves, breeze ribbons, butterflies & insects
  // =========================================================================
  if (season === 'autumn') {
    // 1. Falling Autumn Leaves (InstancedMesh)
    const fallLeafShape = new THREE.Shape();
    fallLeafShape.moveTo(0, 0);
    fallLeafShape.bezierCurveTo(0.11, 0.08, 0.14, 0.24, 0, 0.36);
    fallLeafShape.bezierCurveTo(-0.14, 0.24, -0.11, 0.08, 0, 0);
    const fallGeo = new THREE.ShapeGeometry(fallLeafShape);
    fallGeo.center();
    const fallMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.62,
      side: THREE.DoubleSide,
    });

    const leafCount = 72;
    const fallInst = new THREE.InstancedMesh(fallGeo, fallMat, leafCount);
    const autumnPalette = [
      new THREE.Color('#EA580C'),
      new THREE.Color('#F59E0B'),
      new THREE.Color('#DC2626'),
      new THREE.Color('#D97706'),
      new THREE.Color('#FBBF24'),
    ];
    const leafStates: {
      x: number;
      y: number;
      z: number;
      fallSpeed: number;
      swayPhase: number;
      scale: number;
    }[] = [];

    const tmpC = new THREE.Color();
    for (let i = 0; i < leafCount; i++) {
      const a = rand() * Math.PI * 2;
      const r = 1.5 + rand() * 17;
      const st = {
        x: Math.cos(a) * r,
        y: 1.5 + rand() * 15.5,
        z: Math.sin(a) * r * 0.8,
        fallSpeed: 0.75 + rand() * 0.85,
        swayPhase: rand() * Math.PI * 2,
        scale: 0.75 + rand() * 0.65,
      };
      leafStates.push(st);
      dummy.position.set(st.x, st.y, st.z);
      dummy.scale.setScalar(st.scale);
      dummy.updateMatrix();
      fallInst.setMatrixAt(i, dummy.matrix);
      tmpC.copy(autumnPalette[i % autumnPalette.length]);
      fallInst.setColorAt(i, tmpC);
    }
    fallInst.instanceMatrix.needsUpdate = true;
    if (fallInst.instanceColor) fallInst.instanceColor.needsUpdate = true;
    fallInst.computeBoundingSphere();
    group.add(fallInst);

    // 2. Visible Autumn Breeze Ribbons sweeping across the scene
    const breezeRibbons: { mesh: THREE.Mesh; baseY: number; baseZ: number; speed: number; phase: number }[] = [];
    for (let i = 0; i < 5; i++) {
      const bCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-4.5, 0, 0),
        new THREE.Vector3(-1.5, 0.55, 0.4),
        new THREE.Vector3(1.5, -0.35, -0.35),
        new THREE.Vector3(4.5, 0.4, 0.2),
      ]);
      const bGeo = new THREE.TubeGeometry(bCurve, 22, 0.032, 6, false);
      const bMat = new THREE.MeshBasicMaterial({
        color: 0xfef3c7,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      });
      const bMesh = new THREE.Mesh(bGeo, bMat);
      const baseY = 5.2 + i * 2.4;
      const baseZ = -4.5 + i * 2.6;
      bMesh.position.set(-20 + i * 9, baseY, baseZ);
      group.add(bMesh);
      breezeRibbons.push({
        mesh: bMesh,
        baseY,
        baseZ,
        speed: 5.8 + i * 0.85,
        phase: i * 1.4,
      });
    }

    // 3. Animated Butterflies fluttering around branches and gate boughs
    const butterflies: AnimatedButterfly[] = [];
    const bflyColors: [number, number][] = [
      [0xf97316, 0xea580c],
      [0xfacc15, 0xd97706],
      [0xfb923c, 0xc2410c],
      [0xfde047, 0xca8a04],
      [0xf43f5e, 0xbe123c],
      [0xf59e0b, 0xb45309],
    ];
    const gateAnchors = nodes.filter((n) => n.kind === 'gate');
    for (let i = 0; i < 6; i++) {
      const anchor = gateAnchors[i % Math.max(1, gateAnchors.length)];
      const center = anchor
        ? new THREE.Vector3(
            anchor.position.x + (i % 2 === 0 ? -1.4 : 1.4),
            anchor.position.y + 0.8 + (i % 3) * 0.7,
            anchor.position.z + 1.1
          )
        : new THREE.Vector3((i - 2.5) * 4, 8.5, 1.5);
      const [wc, ac] = bflyColors[i % bflyColors.length];
      const bf = createButterfly(wc, ac);
      bf.group.position.copy(center);
      group.add(bf.group);
      butterflies.push({
        ...bf,
        center,
        radius: 1.8 + (i % 3) * 0.75,
        speed: 0.95 + i * 0.14,
        phase: i * 1.15,
      });
    }

    // 4. Small Insects (glinting beetles & tiny darting dragonflies/gnats around branches)
    const insectCount = 16;
    const insectGeo = new THREE.OctahedronGeometry(0.085, 0);
    insectGeo.scale(1.4, 0.75, 0.85);
    const insectMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xd97706,
      emissiveIntensity: 0.75,
      roughness: 0.25,
      metalness: 0.65,
    });
    const insectInst = new THREE.InstancedMesh(insectGeo, insectMat, insectCount);
    const insectOrbits: { cx: number; cy: number; cz: number; r: number; spd: number; ph: number }[] = [];
    for (let i = 0; i < insectCount; i++) {
      const a = (i / insectCount) * Math.PI * 2;
      const rad = 2.2 + rand() * 11.5;
      insectOrbits.push({
        cx: Math.cos(a) * rad,
        cy: 3.4 + rand() * 9.5,
        cz: Math.sin(a) * rad * 0.7,
        r: 0.45 + rand() * 0.75,
        spd: 2.2 + rand() * 2.4,
        ph: rand() * Math.PI * 2,
      });
    }
    group.add(insectInst);

    updaters.push((elapsed, delta) => {
      // Falling autumn leaves drifting with the breeze
      for (let i = 0; i < leafCount; i++) {
        const st = leafStates[i];
        st.y -= st.fallSpeed * delta;
        st.x += (1.15 + Math.sin(elapsed * 1.4 + st.swayPhase) * 0.55) * delta;
        if (st.y < 0.08) {
          st.y = 14.5 + (i % 5) * 0.8;
          st.x = -14 + ((i * 3.7) % 24);
        }
        if (st.x > 22) st.x = -22;
        dummy.position.set(
          st.x,
          st.y,
          st.z + Math.cos(elapsed * 1.2 + st.swayPhase) * 0.4
        );
        dummy.rotation.set(
          elapsed * 1.8 + st.swayPhase,
          elapsed * 1.1 + st.swayPhase,
          Math.sin(elapsed * 2.2 + st.swayPhase) * 0.9
        );
        dummy.scale.setScalar(st.scale);
        dummy.updateMatrix();
        fallInst.setMatrixAt(i, dummy.matrix);
      }
      fallInst.instanceMatrix.needsUpdate = true;

      // Sweeping autumn breeze ribbons
      for (const br of breezeRibbons) {
        const span = 56;
        const x = ((elapsed * br.speed + br.phase * 7) % span) - span / 2;
        const fade = Math.sin(((x + span / 2) / span) * Math.PI);
        br.mesh.position.set(x, br.baseY + Math.sin(elapsed * 1.6 + br.phase) * 0.55, br.baseZ);
        (br.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, fade * 0.36);
      }

      // Fluttering butterflies
      for (const bf of butterflies) {
        const a = elapsed * bf.speed + bf.phase;
        const nx = bf.center.x + Math.cos(a) * bf.radius;
        const ny = bf.center.y + Math.sin(a * 1.7) * 0.75;
        const nz = bf.center.z + Math.sin(a) * bf.radius * 0.75;
        bf.group.position.set(nx, ny, nz);
        bf.group.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a));
        const flap = Math.sin(elapsed * 15 + bf.phase) * 0.95;
        bf.leftWing.rotation.y = flap;
        bf.rightWing.rotation.y = -flap;
      }

      // Hovering insects around branches
      for (let i = 0; i < insectCount; i++) {
        const io = insectOrbits[i];
        const t = elapsed * io.spd + io.ph;
        dummy.position.set(
          io.cx + Math.cos(t) * io.r,
          io.cy + Math.sin(t * 1.5) * 0.32,
          io.cz + Math.sin(t) * io.r
        );
        dummy.rotation.set(0, -t, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        insectInst.setMatrixAt(i, dummy.matrix);
      }
      insectInst.instanceMatrix.needsUpdate = true;
    });
  }

  // =========================================================================
  // WINTER: Snow-covered ground, falling snow, NO leaves, Santa silhouette in background sky!
  // =========================================================================
  if (season === 'winter') {
    // 1. Luminous Winter Full Moon in the distant background sky (backlighting Santa!)
    const moonGroup = new THREE.Group();
    moonGroup.position.set(0, 22, -46);

    const moonDisk = new THREE.Mesh(
      new THREE.SphereGeometry(5.6, 24, 18),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc, fog: false })
    );
    moonGroup.add(moonDisk);

    const moonGlow = createRadialGlowSprite(
      'rgba(241, 245, 249, 0.9)',
      'rgba(186, 230, 253, 0.35)',
      'rgba(125, 211, 252, 0)',
      32
    );
    moonGroup.add(moonGlow);
    group.add(moonGroup);

    // 2. Santa Claus & Reindeer Silhouette flying smoothly across the background sky
    const santa = createSantaSilhouette();
    santa.position.set(-34, 21.5, -36);
    group.add(santa);

    // 3. Soft snow mounds scattered around the wintry meadow
    const driftMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.65,
      metalness: 0.04,
    });
    const driftCoords: [number, number, number, number][] = [
      [-10, 0.01, -6, 3.6],
      [11, 0.01, -5, 4.1],
      [-7, 0.01, 8, 2.8],
      [8, 0.01, 7, 3.1],
    ];
    for (const [dx, dy, dz, dr] of driftCoords) {
      const drift = new THREE.Mesh(new THREE.SphereGeometry(dr, 14, 10), driftMat);
      drift.scale.set(1.4, 0.16, 1.1);
      drift.position.set(dx, dy, dz);
      drift.receiveShadow = true;
      group.add(drift);
    }

    // 4. Falling Snowflakes (Points)
    const snowCount = 340;
    const snowPositions = new Float32Array(snowCount * 3);
    const snowSpeeds = new Float32Array(snowCount);
    const snowPhases = new Float32Array(snowCount);

    for (let i = 0; i < snowCount; i++) {
      snowPositions[i * 3] = (rand() - 0.5) * 46;
      snowPositions[i * 3 + 1] = rand() * 24;
      snowPositions[i * 3 + 2] = (rand() - 0.5) * 38;
      snowSpeeds[i] = 1.2 + rand() * 1.4;
      snowPhases[i] = rand() * Math.PI * 2;
    }

    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));

    const flakeCanvas = document.createElement('canvas');
    flakeCanvas.width = 64;
    flakeCanvas.height = 64;
    const fctx = flakeCanvas.getContext('2d')!;
    const fg = fctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    fg.addColorStop(0, 'rgba(255, 255, 255, 1)');
    fg.addColorStop(0.55, 'rgba(224, 242, 254, 0.78)');
    fg.addColorStop(1, 'rgba(224, 242, 254, 0)');
    fctx.fillStyle = fg;
    fctx.fillRect(0, 0, 64, 64);

    const flakeTex = new THREE.CanvasTexture(flakeCanvas);
    flakeTex.colorSpace = THREE.SRGBColorSpace;

    const snowMat = new THREE.PointsMaterial({
      size: 0.44,
      map: flakeTex,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const snowPoints = new THREE.Points(snowGeo, snowMat);
    snowPoints.name = 'WinterSnowfall';
    group.add(snowPoints);

    updaters.push((elapsed, delta) => {
      // Snow gently drifting down
      const attr = snowGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < snowCount; i++) {
        let sx = attr.getX(i) + Math.sin(elapsed * 0.9 + snowPhases[i]) * 0.35 * delta;
        let sy = attr.getY(i) - snowSpeeds[i] * delta;
        const sz = attr.getZ(i) + Math.cos(elapsed * 0.7 + snowPhases[i]) * 0.25 * delta;
        if (sy < 0.05) {
          sy = 23.5;
          sx = ((i * 5.13) % 44) - 22;
        }
        attr.setXYZ(i, sx, sy, sz);
      }
      attr.needsUpdate = true;

      // Santa sleigh silhouette gliding serenely across the moonlit winter background
      const travelSpan = 88;
      const sx = ((elapsed * 3.1) % travelSpan) - travelSpan / 2;
      const sy = 21.0 + Math.sin(elapsed * 1.15) * 1.15;
      santa.position.set(sx, sy, -36);
      santa.rotation.z = Math.cos(elapsed * 1.15) * 0.06;
    });
  }

  return {
    group,
    hasAnimation: !sobrietyMode && updaters.length > 0,
    update: (elapsed: number, delta: number) => {
      if (sobrietyMode) return;
      for (const fn of updaters) {
        fn(elapsed, delta);
      }
    },
  };
}
