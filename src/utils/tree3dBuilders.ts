import * as THREE from 'three';
import { OrbitRingSpec, TreeEdgeData, TreeLayoutMode, TreeNodeData } from './tree3dLayout';
import { ResolvedTreeSeason, SEASON_LIGHTING } from './tree3dSeasons';

export const RAYCAST_LAYER = 1;

export interface BuiltNodeHandle {
  node: TreeNodeData;
  group: THREE.Group;
  hitProxy: THREE.Mesh;
  statusMaterials: THREE.MeshStandardMaterial[];
  baseMaterials: THREE.MeshStandardMaterial[];
  glowSprite?: THREE.Sprite;
  labelSprite: THREE.Sprite;
  baseY: number;
}

export interface BuiltEdgeHandle {
  edge: TreeEdgeData;
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
}

/**
 * Procedural soft radial star halo texture (used for constellation stars & point glow)
 */
function createStarGlowTexture(hexColor: string): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const col = new THREE.Color(hexColor);
  const r = Math.round(col.r * 255);
  const g = Math.round(col.g * 255);
  const b = Math.round(col.b * 255);

  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  grad.addColorStop(0, `rgba(255, 255, 255, 0.95)`);
  grad.addColorStop(0.22, `rgba(${r}, ${g}, ${b}, 0.72)`);
  grad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, 0.20)`);
  grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a crisp procedural CanvasTexture label (sRGB + max anisotropy)
 */
function createLabelTexture(
  primaryText: string,
  secondaryText: string | null,
  accentHex: string,
  isMuted: boolean,
  maxAnisotropy: number
): { texture: THREE.CanvasTexture; aspect: number } {
  const width = 512;
  const height = secondaryText ? 148 : 104;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, width, height);

  const pad = 10;
  const radius = 18;
  const w = width - pad * 2;
  const h = height - pad * 2;

  ctx.beginPath();
  ctx.moveTo(pad + radius, pad);
  ctx.lineTo(pad + w - radius, pad);
  ctx.quadraticCurveTo(pad + w, pad, pad + w, pad + radius);
  ctx.lineTo(pad + w, pad + h - radius);
  ctx.quadraticCurveTo(pad + w, pad + h, pad + w - radius, pad + h);
  ctx.lineTo(pad + radius, pad + h);
  ctx.quadraticCurveTo(pad, pad + h, pad, pad + h - radius);
  ctx.lineTo(pad, pad + radius);
  ctx.quadraticCurveTo(pad, pad, pad + radius, pad);
  ctx.closePath();

  ctx.fillStyle = isMuted ? 'rgba(11, 18, 32, 0.52)' : 'rgba(11, 18, 32, 0.88)';
  ctx.fill();

  ctx.lineWidth = 3;
  ctx.strokeStyle = isMuted ? 'rgba(100, 116, 139, 0.45)' : accentHex;
  ctx.stroke();

  ctx.fillStyle = isMuted ? 'rgba(100, 116, 139, 0.4)' : accentHex;
  ctx.fillRect(pad + 24, pad + 3, w - 48, 4);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = isMuted ? '#94A3B8' : '#F8FAFC';
  ctx.font = '700 30px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillText(primaryText, width / 2, secondaryText ? height * 0.4 : height * 0.53, w - 36);

  if (secondaryText) {
    ctx.fillStyle = isMuted ? '#64748B' : '#CBD5E1';
    ctx.font = '500 22px "IBM Plex Mono", monospace';
    ctx.fillText(secondaryText, width / 2, height * 0.72, w - 36);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;

  return { texture, aspect: width / height };
}

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  s.moveTo(x + radius, y);
  s.lineTo(x + width - radius, y);
  s.quadraticCurveTo(x + width, y, x + width, y + radius);
  s.lineTo(x + width, y + height - radius);
  s.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  s.lineTo(x + radius, y + height);
  s.quadraticCurveTo(x, y + height, x, y + height - radius);
  s.lineTo(x, y + radius);
  s.quadraticCurveTo(x, y, x + radius, y);
  return s;
}

/**
 * Creates architectural dark floor grid + soft contact grounding plane + multi-depth starfield
 */
export function buildTacticalStage(maxAnisotropy: number): {
  stageGroup: THREE.Group;
  starfield: THREE.Points;
} {
  const stageGroup = new THREE.Group();
  stageGroup.name = 'TacticalStage';

  // 1. Matte dark architectural base floor
  const floorGeo = new THREE.PlaneGeometry(120, 120);
  floorGeo.rotateX(-Math.PI / 2);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x080f1d,
    roughness: 0.88,
    metalness: 0.14,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.y = 0;
  floorMesh.receiveShadow = true;
  stageGroup.add(floorMesh);

  // 2. Procedural fine architectural coordinate grid
  const gridCanvas = document.createElement('canvas');
  gridCanvas.width = 512;
  gridCanvas.height = 512;
  const gctx = gridCanvas.getContext('2d')!;
  gctx.clearRect(0, 0, 512, 512);

  gctx.strokeStyle = 'rgba(148, 163, 184, 0.065)';
  gctx.lineWidth = 1;
  for (let i = 0; i <= 8; i++) {
    const p = i * 64;
    gctx.beginPath();
    gctx.moveTo(p, 0);
    gctx.lineTo(p, 512);
    gctx.stroke();
    gctx.beginPath();
    gctx.moveTo(0, p);
    gctx.lineTo(512, p);
    gctx.stroke();
  }
  gctx.strokeStyle = 'rgba(56, 189, 248, 0.13)';
  gctx.lineWidth = 2;
  gctx.strokeRect(0, 0, 512, 512);

  const gridTex = new THREE.CanvasTexture(gridCanvas);
  gridTex.colorSpace = THREE.SRGBColorSpace;
  gridTex.wrapS = THREE.RepeatWrapping;
  gridTex.wrapT = THREE.RepeatWrapping;
  gridTex.repeat.set(18, 18);
  gridTex.anisotropy = maxAnisotropy;

  const gridGeo = new THREE.PlaneGeometry(92, 92);
  gridGeo.rotateX(-Math.PI / 2);
  const gridMat = new THREE.MeshBasicMaterial({
    map: gridTex,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const gridMesh = new THREE.Mesh(gridGeo, gridMat);
  gridMesh.position.y = 0.02;
  stageGroup.add(gridMesh);

  // 3. Soft radial grounding glow under footprint
  const radialCanvas = document.createElement('canvas');
  radialCanvas.width = 256;
  radialCanvas.height = 256;
  const rctx = radialCanvas.getContext('2d')!;
  const grad = rctx.createRadialGradient(128, 128, 10, 128, 128, 124);
  grad.addColorStop(0, 'rgba(37, 99, 235, 0.22)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.10)');
  grad.addColorStop(1, 'rgba(8, 15, 29, 0)');
  rctx.fillStyle = grad;
  rctx.fillRect(0, 0, 256, 256);

  const radialTex = new THREE.CanvasTexture(radialCanvas);
  radialTex.colorSpace = THREE.SRGBColorSpace;
  const shadowGeo = new THREE.PlaneGeometry(42, 42);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: radialTex,
    transparent: true,
    depthWrite: false,
  });
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.position.set(0, 0.03, 0);
  stageGroup.add(shadowPlane);

  // 4. Deterministic 3D Starfield Backdrop (Points) for celestial depth
  const starCount = 340;
  const positions = new Float32Array(starCount * 3);
  const colors = new Float32Array(starCount * 3);
  const palette = [
    new THREE.Color('#93C5FD'),
    new THREE.Color('#E2E8F0'),
    new THREE.Color('#38BDF8'),
    new THREE.Color('#CBD5E1'),
  ];

  // Deterministic pseudo-random generator for reproducible starry dome
  let seed = 14133;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < starCount; i++) {
    const theta = rand() * Math.PI * 2;
    const radius = 20 + rand() * 38;
    const height = 1.5 + rand() * 28;
    positions[i * 3] = Math.cos(theta) * radius;
    positions[i * 3 + 1] = height;
    positions[i * 3 + 2] = Math.sin(theta) * radius;

    const c = palette[i % palette.length];
    const brightness = 0.45 + rand() * 0.55;
    colors[i * 3] = c.r * brightness;
    colors[i * 3 + 1] = c.g * brightness;
    colors[i * 3 + 2] = c.b * brightness;
  }

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const starDotTex = createStarGlowTexture('#93C5FD');
  const starMat = new THREE.PointsMaterial({
    size: 0.42,
    map: starDotTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });

  const starfield = new THREE.Points(starGeo, starMat);
  starfield.name = 'ConstellationStarfield';
  stageGroup.add(starfield);

  return { stageGroup, starfield };
}

/**
 * Builds tilted orbital guide tracks for Orbit layout mode
 */
export function buildOrbitGuideRings(rings: OrbitRingSpec[]): THREE.Group {
  const group = new THREE.Group();
  for (const r of rings) {
    const geo = new THREE.TorusGeometry(r.radius, 0.025, 8, 96);
    geo.rotateX(Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(r.colorHex),
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = r.centerY;
    mesh.rotation.x = r.tiltX;
    mesh.rotation.z = r.tiltZ;
    group.add(mesh);
  }
  return group;
}

/**
 * Builds celestial star-node composite geometry for Constellation and Orbit modes:
 * - Lit (answered) items shine with crystalline star cores + additive halo + metallic astrolabe rings
 * - Unlit (pending) items appear as dormant guide stars (dark core + slender wireframe-like halo ring)
 *   so progress visibly ignites point-by-point along the branches!
 */
function buildCelestialNodeGroup(
  node: TreeNodeData,
  sobrietyMode: boolean,
  maxAnisotropy: number
): BuiltNodeHandle {
  const group = new THREE.Group();
  group.position.set(node.position.x, node.position.y, node.position.z);

  const statusMaterials: THREE.MeshStandardMaterial[] = [];
  const baseMaterials: THREE.MeshStandardMaterial[] = [];

  const isDiscarded = Boolean(node.isDiscarded);
  const isLit = node.isLit && !isDiscarded;
  const mainColor = new THREE.Color(isLit ? node.colorHex : '#334155');
  const emissiveColor = new THREE.Color(isLit ? node.emissiveHex : '#1E293B');
  const emissiveScale = sobrietyMode ? 0.35 : 1.15;

  const trimMat = new THREE.MeshStandardMaterial({
    color: isLit ? 0xcbd5e1 : 0x475569,
    roughness: 0.2,
    metalness: 0.9,
    transparent: !isLit || isDiscarded,
    opacity: isDiscarded ? 0.25 : isLit ? 1 : 0.45,
  });
  baseMaterials.push(trimMat);

  const statusMat = new THREE.MeshStandardMaterial({
    color: mainColor,
    emissive: emissiveColor,
    emissiveIntensity: isDiscarded ? 0.08 : isLit ? emissiveScale : 0.16,
    roughness: isLit ? 0.18 : 0.55,
    metalness: isLit ? 0.25 : 0.6,
    transparent: !isLit || isDiscarded,
    opacity: isDiscarded ? 0.28 : isLit ? 1 : 0.52,
  });
  statusMaterials.push(statusMat);

  let hitRadius = 0.9;
  let labelOffsetY = 0.95;
  let labelScale = 1.95;
  let secondaryLabel: string | null = null;
  let glowSprite: THREE.Sprite | undefined;

  if (node.kind === 'root') {
    // 5-part Astrolabe Sun Core
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.92, 1), statusMat);
    group.add(core);

    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.045, 12, 48), trimMat);
    ring1.rotation.x = Math.PI / 2.2;
    group.add(ring1);

    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.035, 10, 48), statusMat);
    ring2.rotation.x = Math.PI / 3;
    ring2.rotation.y = Math.PI / 4;
    group.add(ring2);

    const nadirLine = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.045, node.position.y - 0.5, 6),
      trimMat
    );
    nadirLine.position.y = -(node.position.y - 0.5) / 2 - 0.5;
    group.add(nadirLine);

    if (!sobrietyMode) {
      const glowTex = createStarGlowTexture(node.colorHex);
      const glowMat = new THREE.SpriteMaterial({
        map: glowTex,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      glowSprite = new THREE.Sprite(glowMat);
      glowSprite.scale.set(5.4, 5.4, 1);
      group.add(glowSprite);
    }

    hitRadius = 1.65;
    labelOffsetY = 2.05;
    labelScale = 3.5;
    secondaryLabel = node.title.slice(0, 26);
  } else if (
    node.kind === 'triage_rito' ||
    node.kind === 'triage_discarded' ||
    node.kind === 'triage_objeto' ||
    node.kind === 'triage_triggers'
  ) {
    // 3-part Diamond Guide Star
    const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), statusMat);
    diamond.scale.set(1, 1.25, 1);
    group.add(diamond);

    const orbitRing = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.03, 10, 32), trimMat);
    orbitRing.rotation.x = Math.PI / 2.4;
    group.add(orbitRing);

    const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), trimMat);
    cap.position.y = 0.78;
    group.add(cap);

    if (isLit && !sobrietyMode) {
      const glowTex = createStarGlowTexture(node.colorHex);
      glowSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          transparent: true,
          opacity: 0.55,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      glowSprite.scale.set(2.8, 2.8, 1);
      group.add(glowSprite);
    }

    hitRadius = 1.05;
    labelOffsetY = 1.15;
    labelScale = 2.65;
  } else if (node.kind === 'gate') {
    // 4-part Constellation Major Star (Gate Hub)
    const starCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.76, 1), statusMat);
    group.add(starCore);

    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.045, 10, 36), statusMat);
    innerRing.rotation.x = Math.PI / 2;
    group.add(innerRing);

    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.03, 10, 36), trimMat);
    outerRing.rotation.x = Math.PI / 2.8;
    outerRing.rotation.z = Math.PI / 6;
    group.add(outerRing);

    // Subtle vertical beacon drop to ground plane
    const dropPin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, node.position.y, 6),
      new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.6,
        metalness: 0.4,
        transparent: true,
        opacity: 0.3,
      })
    );
    dropPin.position.y = -node.position.y / 2;
    group.add(dropPin);

    if (isLit && !sobrietyMode) {
      const glowTex = createStarGlowTexture(node.colorHex);
      glowSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          transparent: true,
          opacity: 0.65,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      glowSprite.scale.set(4.1, 4.1, 1);
      group.add(glowSprite);
    }

    hitRadius = 1.45;
    labelOffsetY = 1.65;
    labelScale = 3.2;
    secondaryLabel = node.progressText ?? null;
  } else {
    // Leaf Constellation Star Point
    // 1. Core crystal (larger & glowing when lit; smaller dormant core when pending)
    const coreRadius = isLit ? 0.44 : 0.28;
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(coreRadius, isLit ? 1 : 0),
      statusMat
    );
    group.add(core);

    // 2. Astrolabe guide ring (thin subtle ring when dormant, crisp status ring when lit)
    const ringMat = isLit
      ? statusMat
      : new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.25,
          roughness: 0.4,
          metalness: 0.5,
          transparent: true,
          opacity: 0.42,
        });
    if (!isLit) statusMaterials.push(ringMat);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, isLit ? 0.042 : 0.024, 8, 28),
      ringMat
    );
    ring.rotation.x = Math.PI / 2;
    group.add(ring);

    // 3. Polar axis trim pin
    const axisPin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, isLit ? 0.92 : 0.56, 6),
      trimMat
    );
    group.add(axisPin);

    // 4. Critical blocker inclined orbital ring
    if (node.isCritical) {
      const critColor =
        node.status === 'S' || node.status === 'NA' ? 0x94a3b8 : 0xf87171;
      const critMat = new THREE.MeshStandardMaterial({
        color: critColor,
        emissive: node.status === 'S' || node.status === 'NA' ? 0x0f172a : 0xdc2626,
        emissiveIntensity: sobrietyMode ? 0.2 : isLit ? 0.85 : 0.35,
        roughness: 0.25,
        metalness: 0.65,
        transparent: !isLit,
        opacity: isLit ? 0.95 : 0.45,
      });
      statusMaterials.push(critMat);
      const critOrbit = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.026, 8, 28), critMat);
      critOrbit.rotation.x = Math.PI / 3;
      critOrbit.rotation.y = Math.PI / 4;
      group.add(critOrbit);
    }

    // 5. Trap ("Pegadinha TJCE") amber orbiting starlet
    if (node.isTrap) {
      const trapMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: sobrietyMode ? 0.25 : 0.95,
        roughness: 0.2,
        metalness: 0.4,
      });
      statusMaterials.push(trapMat);
      const trapStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), trapMat);
      trapStar.position.set(0.58, 0.36, 0);
      group.add(trapStar);
    }

    // 6. Soft additive radial star glow ONLY when lit (so filled stars unmistakably shine!)
    if (isLit && !sobrietyMode) {
      const glowTex = createStarGlowTexture(node.colorHex);
      glowSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          transparent: true,
          opacity: node.status === 'NA' ? 0.32 : 0.68,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      glowSprite.scale.set(2.45, 2.45, 1);
      group.add(glowSprite);
    }

    hitRadius = 0.88;
    labelOffsetY = 0.96;
    labelScale = 1.85;
  }

  // Procedural nameplate sprite above star
  const { texture, aspect } = createLabelTexture(
    node.shortLabel,
    secondaryLabel,
    isLit ? node.colorHex : '#475569',
    !isLit || isDiscarded,
    maxAnisotropy
  );
  const spriteMat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    opacity: isDiscarded ? 0.35 : isLit ? 1.0 : 0.68,
    depthTest: true,
    depthWrite: false,
  });
  const labelSprite = new THREE.Sprite(spriteMat);
  labelSprite.position.set(0, labelOffsetY, 0);
  labelSprite.scale.set(labelScale, labelScale / aspect, 1);
  group.add(labelSprite);

  // Invisible raycast proxy strictly on RAYCAST_LAYER
  const hitProxy = new THREE.Mesh(
    new THREE.SphereGeometry(hitRadius, 12, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.layers.set(RAYCAST_LAYER);
  hitProxy.userData = { nodeId: node.id };
  group.add(hitProxy);

  return {
    node,
    group,
    hitProxy,
    statusMaterials,
    baseMaterials,
    glowSprite,
    labelSprite,
    baseY: node.position.y,
  };
}

/**
 * Generates a procedural organic wood/bark albedo CanvasTexture (sRGB)
 */
function createBarkTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#3B2B22';
  ctx.fillRect(0, 0, w, h);

  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Vertical organic bark fibers & subtle fissures
  for (let i = 0; i < 160; i++) {
    const x = rand() * w;
    const width = 1 + rand() * 3.5;
    const shade = rand() > 0.5 ? 'rgba(84, 62, 48, 0.42)' : 'rgba(28, 19, 14, 0.55)';
    ctx.fillStyle = shade;
    ctx.fillRect(x, 0, width, h);
  }
  for (let i = 0; i < 65; i++) {
    const x = rand() * w;
    const y = rand() * h;
    ctx.strokeStyle = 'rgba(20, 14, 11, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + (rand() - 0.5) * 10, y + 18, x + (rand() - 0.5) * 10, y + 36, x, y + 54);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 3);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds an organically tapered curved 3D branch geometry (thick at base -> slender at tip)
 */
function createTaperedBranchGeometry(
  curve: THREE.CatmullRomCurve3,
  tubularSegments: number,
  radiusStart: number,
  radiusEnd: number,
  radialSegments = 8
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const P = new THREE.Vector3();
  const vertex = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments;
    curve.getPointAt(u, P);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    // Smooth organic taper with slight organic swell near start
    const radius = THREE.MathUtils.lerp(radiusStart, radiusEnd, Math.pow(u, 0.85));

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);

      vertex.x = P.x + radius * (cos * N.x + sin * B.x);
      vertex.y = P.y + radius * (cos * N.y + sin * B.y);
      vertex.z = P.z + radius * (cos * N.z + sin * B.z);

      positions.push(vertex.x, vertex.y, vertex.z);
      uvs.push(j / radialSegments, u * 3);
    }
  }

  const stride = radialSegments + 1;
  for (let i = 1; i <= tubularSegments; i++) {
    for (let j = 1; j <= radialSegments; j++) {
      const a = stride * (i - 1) + (j - 1);
      const b = stride * i + (j - 1);
      const c = stride * i + j;
      const d = stride * (i - 1) + j;
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a pointed organic botanical leaf Shape for ExtrudeGeometry
 */
function createLeafShape(scale = 1): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.22 * scale, 0.14 * scale, 0.28 * scale, 0.48 * scale, 0, 0.72 * scale);
  s.bezierCurveTo(-0.28 * scale, 0.48 * scale, -0.22 * scale, 0.14 * scale, 0, 0);
  return s;
}

/**
 * Builds sculptural LatheGeometry fruit profile (plump organic pear-apple silhouette)
 */
function createFruitLatheGeometry(scale = 1): THREE.LatheGeometry {
  const points: THREE.Vector2[] = [
    new THREE.Vector2(0.001, -0.58 * scale),
    new THREE.Vector2(0.18 * scale, -0.56 * scale),
    new THREE.Vector2(0.42 * scale, -0.42 * scale),
    new THREE.Vector2(0.56 * scale, -0.16 * scale),
    new THREE.Vector2(0.54 * scale, 0.14 * scale),
    new THREE.Vector2(0.40 * scale, 0.38 * scale),
    new THREE.Vector2(0.22 * scale, 0.52 * scale),
    new THREE.Vector2(0.08 * scale, 0.56 * scale),
    new THREE.Vector2(0.001, 0.54 * scale),
  ];
  return new THREE.LatheGeometry(points, 24);
}

/**
 * Builds lush stylized InstancedMesh canopy foliage clusters around the 3 Gate boughs
 * (per-instance ±15% scale & botanical tint variation; never blocks fruit readability)
 */
export function buildOrganicCanopyFoliage(
  nodes: TreeNodeData[],
  season: ResolvedTreeSeason = 'default'
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'OrganicCanopyFoliage';

  const cfg = SEASON_LIGHTING[season];
  if (!cfg.hasLeaves) return group;

  const gateNodes = nodes.filter((n) => n.kind === 'gate');
  if (gateNodes.length === 0) return group;

  const leafGeo = new THREE.ExtrudeGeometry(createLeafShape(0.42), {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 1,
  });
  leafGeo.center();

  const leafMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: season === 'summer' ? 0.42 : 0.54,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });

  const leavesPerGate = 9;
  const totalLeaves = gateNodes.length * leavesPerGate;
  const instanced = new THREE.InstancedMesh(leafGeo, leafMat, totalLeaves);

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const foliagePalette = cfg.leafPalette.map((hex) => new THREE.Color(hex));

  let seed = 91827;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  let idx = 0;
  for (const gn of gateNodes) {
    for (let i = 0; i < leavesPerGate; i++) {
      const theta = (i / leavesPerGate) * Math.PI * 2 + (rand() - 0.5) * 0.4;
      const radius = 0.85 + rand() * 1.15;
      const lift = 0.55 + rand() * 0.85;

      dummy.position.set(
        gn.position.x + Math.cos(theta) * radius,
        gn.position.y + lift,
        gn.position.z + Math.sin(theta) * radius * 0.85
      );
      dummy.rotation.set(
        (rand() - 0.5) * 0.9,
        theta + (rand() - 0.5) * 0.6,
        (rand() - 0.5) * 0.8
      );
      const s = 0.65 + rand() * 0.25;
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      instanced.setMatrixAt(idx, dummy.matrix);

      color.copy(foliagePalette[idx % foliagePalette.length]);
      if (gn.badgeUnlocked && season === 'default') {
        color.lerp(new THREE.Color('#15803D'), 0.35);
      }
      instanced.setColorAt(idx, color);
      idx += 1;
    }
  }

  instanced.instanceMatrix.needsUpdate = true;
  if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
  instanced.computeBoundingSphere();
  group.add(instanced);

  return group;
}

/**
 * Builds organic botanical 3D node meshes for Tree mode:
 * - Root: Grounded sculptural tree trunk (LatheGeometry) + 5 sinuous buttress roots + luminous heart emblem
 * - Triage: Organic wooden branch burls/nodes with glowing sap collar + paired sprouting leaves
 * - Gate: Major wooden limb knots with glowing phase collar & foliage crown
 * - Item: Hanging 3D Botanical Fruits (LatheGeometry plump fruit + calyx + curved stem + 2 leaves + critical/trap accents)
 */
function buildOrganicTreeNodeGroup(
  node: TreeNodeData,
  sobrietyMode: boolean,
  maxAnisotropy: number,
  season: ResolvedTreeSeason = 'default'
): BuiltNodeHandle {
  const group = new THREE.Group();
  group.position.set(node.position.x, node.position.y, node.position.z);

  const cfg = SEASON_LIGHTING[season];
  const statusMaterials: THREE.MeshStandardMaterial[] = [];
  const baseMaterials: THREE.MeshStandardMaterial[] = [];

  const isDiscarded = Boolean(node.isDiscarded);
  const isLit = node.isLit && !isDiscarded;
  const mainColor = new THREE.Color(node.colorHex);
  const emissiveColor = new THREE.Color(node.emissiveHex);
  const emissiveScale = sobrietyMode ? 0.28 : 0.82;

  const barkTex =
    node.kind === 'root' || node.kind === 'gate' || node.kind.startsWith('triage')
      ? createBarkTexture(maxAnisotropy)
      : null;

  const createWoodMat = (tint = cfg.barkTintHex) => {
    const m = new THREE.MeshStandardMaterial({
      color: isDiscarded ? 0x475569 : tint,
      map: isDiscarded ? null : barkTex,
      roughness: 0.82,
      metalness: 0.08,
      transparent: isDiscarded,
      opacity: isDiscarded ? 0.36 : 1,
    });
    baseMaterials.push(m);
    return m;
  };

  const createFoliageMat = (hex = 0x166534) => {
    const m = new THREE.MeshStandardMaterial({
      color: isDiscarded ? 0x475569 : hex,
      roughness: 0.45,
      metalness: 0.1,
      transparent: isDiscarded,
      opacity: isDiscarded ? 0.3 : 1,
    });
    baseMaterials.push(m);
    return m;
  };

  const createFruitMat = () => {
    const isNeutralNa = node.status === 'NA';
    const isBud = node.status === null;
    const m = new THREE.MeshPhysicalMaterial({
      color: mainColor,
      emissive: emissiveColor,
      emissiveIntensity: isDiscarded
        ? 0.08
        : isBud
        ? sobrietyMode
          ? 0.15
          : 0.35
        : isNeutralNa
        ? 0.18
        : emissiveScale,
      roughness: isNeutralNa ? 0.65 : isBud ? 0.35 : 0.18,
      metalness: isNeutralNa ? 0.25 : 0.08,
      clearcoat: isNeutralNa ? 0.15 : isBud ? 0.45 : 0.9,
      clearcoatRoughness: 0.14,
      transparent: isBud || isDiscarded,
      opacity: isDiscarded ? 0.32 : isBud ? 0.78 : 1.0,
    });
    statusMaterials.push(m);
    return m;
  };

  let hitRadius = 1.0;
  let labelOffsetY = 1.05;
  let labelScale = 2.15;
  let secondaryLabel: string | null = null;
  let glowSprite: THREE.Sprite | undefined;

  if (node.kind === 'root') {
    // 7-part Grounded Organic Tree Trunk + Buttress Roots + Shield Heart
    const woodMat = createWoodMat(cfg.barkTintHex);
    const statusMat = createFruitMat();

    // 1. Sculpted LatheGeometry main trunk grounded flush at y = 0 (local y = -node.position.y)
    const trunkH = node.position.y + 0.55;
    const trunkPts = [
      new THREE.Vector2(1.42, 0),
      new THREE.Vector2(1.02, trunkH * 0.18),
      new THREE.Vector2(0.76, trunkH * 0.52),
      new THREE.Vector2(0.72, trunkH * 0.82),
      new THREE.Vector2(0.84, trunkH),
    ];
    const trunkGeo = new THREE.LatheGeometry(trunkPts, 16);
    const trunkMesh = new THREE.Mesh(trunkGeo, woodMat);
    trunkMesh.position.y = -node.position.y;
    trunkMesh.castShadow = true;
    trunkMesh.receiveShadow = true;
    group.add(trunkMesh);

    // 2. 5 Sinuous surface roots flaring smoothly across the earth floor
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      const rCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 0.65, -node.position.y + 1.05, Math.sin(a) * 0.65),
        new THREE.Vector3(Math.cos(a + 0.12) * 1.9, -node.position.y + 0.38, Math.sin(a + 0.12) * 1.9),
        new THREE.Vector3(Math.cos(a - 0.08) * 3.4, -node.position.y + 0.08, Math.sin(a - 0.08) * 3.4),
      ]);
      const rootBranch = new THREE.Mesh(
        createTaperedBranchGeometry(rCurve, 12, 0.38, 0.06, 7),
        woodMat
      );
      rootBranch.castShadow = true;
      group.add(rootBranch);
    }

    // 3. Luminous Sap Heart Band encircling the trunk fork
    const sapRing = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.08, 12, 36), statusMat);
    sapRing.rotation.x = Math.PI / 2;
    sapRing.position.y = 0.05;
    group.add(sapRing);

    // 4. Seasonal ground mound under the root flare (moss / grass / amber earth / snow)
    const mound = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 3.2, 0.18, 16),
      createFoliageMat(cfg.moundHex)
    );
    mound.position.y = -node.position.y + 0.09;
    mound.receiveShadow = true;
    group.add(mound);

    hitRadius = 1.65;
    labelOffsetY = 1.45;
    labelScale = 3.5;
    secondaryLabel = node.title.slice(0, 26);
  } else if (
    node.kind === 'triage_rito' ||
    node.kind === 'triage_discarded' ||
    node.kind === 'triage_objeto' ||
    node.kind === 'triage_triggers'
  ) {
    // 4-part Organic Bough Knot + Sap Band + Seasonal Sprouting Leaf
    const woodMat = createWoodMat(cfg.barkTintHex);
    const leafMat = createFoliageMat(cfg.nodeLeafHex);
    const statusMat = createFruitMat();

    // 1. Organic wooden knot sphere-egg
    const knot = new THREE.Mesh(new THREE.IcosahedronGeometry(0.56, 2), woodMat);
    knot.scale.set(1.15, 0.82, 1.0);
    knot.castShadow = !isDiscarded;
    group.add(knot);

    // 2. Glowing sap ring
    const sapBand = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 10, 28), statusMat);
    sapBand.rotation.x = Math.PI / 2;
    group.add(sapBand);

    // 3. Single delicate seasonal leaf (omitted on pruned bough or bare winter)
    if (!isDiscarded && cfg.hasLeaves) {
      const leafGeo = new THREE.ExtrudeGeometry(createLeafShape(0.45), {
        depth: 0.02,
        bevelEnabled: true,
        bevelThickness: 0.006,
        bevelSize: 0.006,
        bevelSegments: 1,
      });
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.position.set(0.38, 0.24, 0);
      leaf.rotation.set(0.25, 0.35, -0.78);
      group.add(leaf);
    }

    hitRadius = 1.1;
    labelOffsetY = 1.12;
    labelScale = 2.65;
  } else if (node.kind === 'gate') {
    // 5-part Major Canopy Limb Hub (Wooden Bough Junction + Luminous Status Fruit-Crown + Seasonal Leaves)
    const woodMat = createWoodMat(cfg.barkTintHex);
    const leafMat = createFoliageMat(
      season === 'default' && node.badgeUnlocked ? 0x16a34a : cfg.nodeLeafHex
    );
    const statusMat = createFruitMat();

    // 1. Sculpted woody junction burl
    const burl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 1), woodMat);
    burl.scale.set(1.12, 0.78, 1.05);
    burl.castShadow = true;
    group.add(burl);

    // 2. Luminous sap-collar indicating Gate health
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.075, 12, 36), statusMat);
    collar.rotation.x = Math.PI / 2;
    group.add(collar);

    // 3. Crown blossom/emblem perched on top of limb junction
    const blossom = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 1), statusMat);
    blossom.position.y = 0.65;
    group.add(blossom);

    // 4. Radial trio of small sculptural leaves crowning the Gate limb (omitted in bare winter)
    if (cfg.hasLeaves) {
      const leafGeo = new THREE.ExtrudeGeometry(createLeafShape(0.5), {
        depth: 0.022,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 1,
      });
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.4;
        const leaf = new THREE.Mesh(leafGeo, leafMat);
        leaf.position.set(Math.cos(a) * 0.56, 0.3, Math.sin(a) * 0.56);
        leaf.rotation.set(0.55, -a + Math.PI / 2, 0.35);
        group.add(leaf);
      }
    }

    hitRadius = 1.45;
    labelOffsetY = 1.75;
    labelScale = 3.25;
    secondaryLabel = node.progressText ?? null;
  } else {
    // LEAF ITEM NODE = HANGING 3D BOTANICAL FRUIT
    const isBud = node.status === null;
    const fruitScale = isBud ? 0.76 : 1.0;

    const fruitMat = createFruitMat();
    const stemMat = createWoodMat(cfg.barkTintHex);
    const leafMat = createFoliageMat(
      season === 'default' && node.status === 'S' ? 0x16a34a : cfg.nodeLeafHex
    );

    // 1. Plump sculptural fruit body (LatheGeometry, hanging slightly below twig attachment)
    const fruitGeo = createFruitLatheGeometry(fruitScale);
    const fruitBody = new THREE.Mesh(fruitGeo, fruitMat);
    fruitBody.position.y = -0.32;
    fruitBody.castShadow = true;
    group.add(fruitBody);

    // 2. Botanical calyx / sepal crown sitting snugly atop the fruit
    const calyxMat = createFoliageMat(cfg.hasLeaves ? cfg.nodeLeafHex : 0x64748b);
    const calyx = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14 * fruitScale, 0.28 * fruitScale, 0.12 * fruitScale, 6),
      calyxMat
    );
    calyx.position.y = -0.32 + 0.54 * fruitScale;
    group.add(calyx);

    // 3. Curved organic fruit stem (pedúnculo) rising from calyx up to branch tip at local y = +0.52
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.32 + 0.56 * fruitScale, 0),
      new THREE.Vector3(0.06, 0.34, 0.04),
      new THREE.Vector3(0, 0.56, 0),
    ]);
    const stemMesh = new THREE.Mesh(
      createTaperedBranchGeometry(stemCurve, 8, 0.045, 0.032, 6),
      stemMat
    );
    group.add(stemMesh);

    // 4. Single dainty organic leaf tucked neatly on the fruit stem (omitted in bare winter)
    if (cfg.hasLeaves) {
      const leafGeo = new THREE.ExtrudeGeometry(createLeafShape(0.36), {
        depth: 0.016,
        bevelEnabled: true,
        bevelThickness: 0.005,
        bevelSize: 0.005,
        bevelSegments: 1,
      });
      const leafAccent = new THREE.Mesh(leafGeo, leafMat);
      leafAccent.position.set(0.03, 0.32, 0.02);
      leafAccent.rotation.set(0.32, 0.35, -0.92);
      group.add(leafAccent);
    }

    // 5. Critical Blocker Botanical Ring (delicate metallic halo around fruit equator)
    if (node.isCritical) {
      const critColor =
        node.status === 'S' || node.status === 'NA' ? 0xcbd5e1 : 0xf87171;
      const critMat = new THREE.MeshStandardMaterial({
        color: critColor,
        emissive: node.status === 'S' || node.status === 'NA' ? 0x0f172a : 0xdc2626,
        emissiveIntensity: sobrietyMode ? 0.2 : 0.78,
        roughness: 0.22,
        metalness: 0.78,
      });
      statusMaterials.push(critMat);
      const critHalo = new THREE.Mesh(
        new THREE.TorusGeometry(0.68 * fruitScale, 0.032, 8, 28),
        critMat
      );
      critHalo.position.y = -0.32;
      critHalo.rotation.x = Math.PI / 2.3;
      group.add(critHalo);
    }

    // 6. Trap ("Pegadinha TJCE") glowing amber dewdrop/gem perched beside the leaf
    if (node.isTrap) {
      const trapMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: sobrietyMode ? 0.25 : 0.95,
        roughness: 0.18,
        metalness: 0.35,
      });
      statusMaterials.push(trapMat);
      const trapDrop = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), trapMat);
      trapDrop.position.set(0.54, 0.14, 0.16);
      group.add(trapDrop);
    }

    // Subtle glowing aura around ripened (lit) fruits
    if (isLit && !sobrietyMode && node.status !== 'NA') {
      const glowTex = createStarGlowTexture(node.colorHex);
      glowSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          transparent: true,
          opacity: 0.42,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      glowSprite.position.y = -0.32;
      glowSprite.scale.set(1.9, 1.9, 1);
      group.add(glowSprite);
    }

    hitRadius = 0.9;
    labelOffsetY = 0.84;
    labelScale = 1.5;
  }

  const { texture, aspect } = createLabelTexture(
    node.shortLabel,
    secondaryLabel,
    node.colorHex,
    isDiscarded,
    maxAnisotropy
  );
  const spriteMat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });
  const labelSprite = new THREE.Sprite(spriteMat);
  labelSprite.position.set(0, labelOffsetY, 0);
  labelSprite.scale.set(labelScale, labelScale / aspect, 1);
  group.add(labelSprite);

  const hitProxy = new THREE.Mesh(
    new THREE.SphereGeometry(hitRadius, 12, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.position.y = node.kind === 'item' ? -0.2 : 0.1;
  hitProxy.layers.set(RAYCAST_LAYER);
  hitProxy.userData = { nodeId: node.id };
  group.add(hitProxy);

  return {
    node,
    group,
    hitProxy,
    statusMaterials,
    baseMaterials,
    glowSprite,
    labelSprite,
    baseY: node.position.y,
  };
}

export function buildNodeGroup(
  node: TreeNodeData,
  layoutMode: TreeLayoutMode,
  sobrietyMode: boolean,
  maxAnisotropy: number,
  season: ResolvedTreeSeason = 'default'
): BuiltNodeHandle {
  if (layoutMode === 'tree') {
    return buildOrganicTreeNodeGroup(node, sobrietyMode, maxAnisotropy, season);
  }
  return buildCelestialNodeGroup(node, sobrietyMode, maxAnisotropy);
}

/**
 * Builds curved 3D pathways:
 * - In Tree mode: Organic tapered wooden branches (arching naturally and carrying a thin luminous sap vein)
 * - In Constellation / Orbit modes: Celestial star-filaments
 */
export function buildEdgeMesh(
  edge: TreeEdgeData,
  layoutMode: TreeLayoutMode,
  sobrietyMode: boolean,
  season: ResolvedTreeSeason = 'default'
): BuiltEdgeHandle {
  const start = new THREE.Vector3(edge.from.x, edge.from.y, edge.from.z);
  const end = new THREE.Vector3(edge.to.x, edge.to.y, edge.to.z);

  if (layoutMode === 'tree') {
    // Organic arching limb/twig: rises naturally from parent bough and curves into fruit stem top (+0.52)
    const isFruitTwig = !edge.isPrimarySpine && !edge.isDiscarded;
    if (isFruitTwig) {
      end.y += 0.52;
    }

    const mid1 = new THREE.Vector3().lerpVectors(start, end, 0.34);
    mid1.y += edge.isPrimarySpine ? 0.65 : 0.78;
    const mid2 = new THREE.Vector3().lerpVectors(start, end, 0.72);
    mid2.y += isFruitTwig ? 0.55 : 0.25;

    const curve = new THREE.CatmullRomCurve3([start, mid1, mid2, end]);

    const rStart = edge.isDiscarded
      ? 0.14
      : edge.isPrimarySpine
      ? edge.fromId === 'root'
        ? 0.42
        : 0.28
      : 0.15;
    const rEnd = edge.isDiscarded
      ? 0.04
      : edge.isPrimarySpine
      ? edge.fromId === 'root'
        ? 0.22
        : 0.16
      : 0.036;

    const branchGeo = createTaperedBranchGeometry(curve, 18, rStart, rEnd, 8);

    // Rich organic wood tinted softly by sap energy when lit
    const cfg = SEASON_LIGHTING[season];
    const woodBase = new THREE.Color(edge.isDiscarded ? '#334155' : cfg.woodBranchHex);
    const sapColor = new THREE.Color(edge.colorHex);
    if (!edge.isDiscarded && edge.isLit) {
      woodBase.lerp(sapColor, 0.22);
    }

    const material = new THREE.MeshStandardMaterial({
      color: woodBase,
      emissive: sapColor,
      emissiveIntensity: edge.isDiscarded
        ? 0.05
        : edge.isLit
        ? sobrietyMode
          ? 0.14
          : 0.34
        : 0.08,
      roughness: 0.76,
      metalness: 0.12,
      transparent: Boolean(edge.isDiscarded),
      opacity: edge.isDiscarded ? 0.32 : 1.0,
    });

    const mesh = new THREE.Mesh(branchGeo, material);
    mesh.castShadow = !edge.isDiscarded;
    return { edge, mesh, material };
  }

  // Constellation & Orbit celestial star-filaments
  const mid = new THREE.Vector3().lerpVectors(start, end, 0.5);
  mid.y += edge.isSequential ? 0.22 : 0.35;
  const curve = new THREE.CatmullRomCurve3([start, mid, end]);

  const radius = edge.isDiscarded
    ? 0.022
    : edge.isLit
    ? edge.isPrimarySpine
      ? 0.058
      : 0.046
    : 0.018;

  const tubeGeo = new THREE.TubeGeometry(curve, 20, radius, 8, false);
  const col = new THREE.Color(edge.colorHex);
  const baseOpacity = edge.isDiscarded
    ? 0.16
    : edge.isLit
    ? edge.isPrimarySpine
      ? 0.94
      : 0.88
    : 0.26;

  const baseEmissive = edge.isDiscarded
    ? 0.06
    : edge.isLit
    ? sobrietyMode
      ? 0.35
      : 1.05
    : 0.12;

  const material = new THREE.MeshStandardMaterial({
    color: col,
    emissive: col,
    emissiveIntensity: baseEmissive,
    roughness: 0.28,
    metalness: 0.2,
    transparent: true,
    opacity: baseOpacity,
  });

  const mesh = new THREE.Mesh(tubeGeo, material);
  return { edge, mesh, material };
}

export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const anyObj = obj as THREE.Mesh & THREE.Sprite & THREE.Points;
    if (anyObj.geometry) {
      anyObj.geometry.dispose();
    }
    if (anyObj.material) {
      const mats = Array.isArray(anyObj.material)
        ? anyObj.material
        : [anyObj.material];
      for (const m of mats) {
        const std = m as THREE.MeshStandardMaterial &
          THREE.SpriteMaterial &
          THREE.PointsMaterial;
        if (std.map) std.map.dispose();
        if (std.emissiveMap) std.emissiveMap.dispose();
        if (std.normalMap) std.normalMap.dispose();
        m.dispose();
      }
    }
  });
}
