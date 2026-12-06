import * as THREE from 'three';
import { TreeEdgeData, TreeNodeData } from './tree3dLayout';

export const RAYCAST_LAYER = 1;

export interface BuiltNodeHandle {
  node: TreeNodeData;
  group: THREE.Group;
  hitProxy: THREE.Mesh;
  statusMaterials: THREE.MeshStandardMaterial[];
  baseMaterials: THREE.MeshStandardMaterial[];
  labelSprite: THREE.Sprite;
  baseY: number;
}

export interface BuiltEdgeHandle {
  edge: TreeEdgeData;
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
}

/**
 * Generates a crisp procedural CanvasTexture label (sRGB + max anisotropy)
 */
function createLabelTexture(
  primaryText: string,
  secondaryText: string | null,
  accentHex: string,
  isDiscarded: boolean,
  maxAnisotropy: number
): { texture: THREE.CanvasTexture; aspect: number } {
  const width = 512;
  const height = secondaryText ? 148 : 104;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, width, height);

  // Rounded dark plate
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

  ctx.fillStyle = isDiscarded ? 'rgba(15, 23, 42, 0.55)' : 'rgba(11, 18, 32, 0.88)';
  ctx.fill();

  ctx.lineWidth = 3;
  ctx.strokeStyle = isDiscarded ? 'rgba(100, 116, 139, 0.45)' : accentHex;
  ctx.stroke();

  // Top thin accent hairline inside plate
  ctx.fillStyle = isDiscarded ? 'rgba(100, 116, 139, 0.4)' : accentHex;
  ctx.fillRect(pad + 24, pad + 3, w - 48, 4);

  // Primary text
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = isDiscarded ? '#94A3B8' : '#F8FAFC';
  ctx.font = '700 30px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillText(primaryText, width / 2, secondaryText ? height * 0.4 : height * 0.53, w - 36);

  if (secondaryText) {
    ctx.fillStyle = isDiscarded ? '#64748B' : '#CBD5E1';
    ctx.font = '500 22px "IBM Plex Mono", monospace';
    ctx.fillText(secondaryText, width / 2, height * 0.72, w - 36);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;

  return { texture, aspect: width / height };
}

/**
 * Creates a rounded rectangle THREE.Shape for ExtrudeGeometry architectural plates
 */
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
 * Creates architectural dark floor grid + soft contact grounding plane
 */
export function buildTacticalStage(maxAnisotropy: number): THREE.Group {
  const stage = new THREE.Group();
  stage.name = 'TacticalStage';

  // 1. Matte dark architectural base floor
  const floorGeo = new THREE.PlaneGeometry(110, 110);
  floorGeo.rotateX(-Math.PI / 2);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x0b1220,
    roughness: 0.85,
    metalness: 0.15,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.y = 0;
  floorMesh.receiveShadow = true;
  stage.add(floorMesh);

  // 2. Procedural fine architectural coordinate grid (offset +0.02 + polygonOffset to prevent Z-fighting)
  const gridCanvas = document.createElement('canvas');
  gridCanvas.width = 512;
  gridCanvas.height = 512;
  const gctx = gridCanvas.getContext('2d')!;
  gctx.clearRect(0, 0, 512, 512);

  // Minor grid lines
  gctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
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
  // Major border lines
  gctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
  gctx.lineWidth = 2;
  gctx.strokeRect(0, 0, 512, 512);

  const gridTex = new THREE.CanvasTexture(gridCanvas);
  gridTex.colorSpace = THREE.SRGBColorSpace;
  gridTex.wrapS = THREE.RepeatWrapping;
  gridTex.wrapT = THREE.RepeatWrapping;
  gridTex.repeat.set(16, 16);
  gridTex.anisotropy = maxAnisotropy;

  const gridGeo = new THREE.PlaneGeometry(84, 84);
  gridGeo.rotateX(-Math.PI / 2);
  const gridMat = new THREE.MeshBasicMaterial({
    map: gridTex,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const gridMesh = new THREE.Mesh(gridGeo, gridMat);
  gridMesh.position.y = 0.02;
  stage.add(gridMesh);

  // 3. Soft radial grounding glow under the tree footprint
  const radialCanvas = document.createElement('canvas');
  radialCanvas.width = 256;
  radialCanvas.height = 256;
  const rctx = radialCanvas.getContext('2d')!;
  const grad = rctx.createRadialGradient(128, 128, 10, 128, 128, 124);
  grad.addColorStop(0, 'rgba(37, 99, 235, 0.22)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.12)');
  grad.addColorStop(1, 'rgba(11, 18, 32, 0)');
  rctx.fillStyle = grad;
  rctx.fillRect(0, 0, 256, 256);

  const radialTex = new THREE.CanvasTexture(radialCanvas);
  radialTex.colorSpace = THREE.SRGBColorSpace;
  const shadowGeo = new THREE.PlaneGeometry(36, 30);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: radialTex,
    transparent: true,
    depthWrite: false,
  });
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.position.set(0, 0.03, 0.5);
  stage.add(shadowPlane);

  return stage;
}

/**
 * Builds composite 3–6 part procedural 3D meshes for each tree node kind
 */
export function buildNodeGroup(
  node: TreeNodeData,
  sobrietyMode: boolean,
  maxAnisotropy: number
): BuiltNodeHandle {
  const group = new THREE.Group();
  group.position.set(node.position.x, node.position.y, node.position.z);

  const statusMaterials: THREE.MeshStandardMaterial[] = [];
  const baseMaterials: THREE.MeshStandardMaterial[] = [];

  const mainColor = new THREE.Color(node.colorHex);
  const emissiveColor = new THREE.Color(node.emissiveHex);
  const emissiveScale = sobrietyMode ? 0.35 : 0.9;
  const isDiscarded = Boolean(node.isDiscarded);

  const createMetalBaseMat = (hex = 0x162033) => {
    const m = new THREE.MeshStandardMaterial({
      color: hex,
      roughness: 0.38,
      metalness: 0.72,
      transparent: isDiscarded,
      opacity: isDiscarded ? 0.34 : 1,
    });
    baseMaterials.push(m);
    return m;
  };

  const createTrimMat = () => {
    const m = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.16,
      metalness: 0.92,
      transparent: isDiscarded,
      opacity: isDiscarded ? 0.28 : 1,
    });
    baseMaterials.push(m);
    return m;
  };

  const createStatusMat = (intensityMult = 1.0) => {
    const m = new THREE.MeshStandardMaterial({
      color: mainColor,
      emissive: emissiveColor,
      emissiveIntensity: isDiscarded ? 0.12 : emissiveScale * intensityMult,
      roughness: 0.22,
      metalness: 0.35,
      transparent: isDiscarded,
      opacity: isDiscarded ? 0.35 : 1,
    });
    statusMaterials.push(m);
    return m;
  };

  let hitRadius = 1.05;
  let labelOffsetY = 1.15;
  let labelScale = 2.4;
  let secondaryLabel: string | null = null;

  if (node.kind === 'root') {
    // 6-part composite Institutional Shield Core
    const baseMat = createMetalBaseMat(0x132038);
    const trimMat = createTrimMat();
    const statusMat = createStatusMat(1.2);

    // 1. Octagonal lower plinth
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.35, 1.55, 0.32, 8),
      baseMat
    );
    plinth.position.y = -0.35;
    plinth.castShadow = true;
    group.add(plinth);

    // 2. Brushed steel collar
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(1.38, 0.06, 12, 32),
      trimMat
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.y = -0.18;
    group.add(collar);

    // 3. Central faceted core (physical clearcoat)
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.86, 0),
      statusMat
    );
    core.position.y = 0.42;
    core.castShadow = true;
    group.add(core);

    // 4. Equatorial luminous halo ring
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(1.22, 0.055, 12, 48),
      statusMat
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 0.42;
    group.add(halo);

    // 5. Architectural anchor pylon down to floor
    const pylon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.14, node.position.y - 0.5, 8),
      createMetalBaseMat(0x1e293b)
    );
    pylon.position.y = -(node.position.y - 0.5) / 2 - 0.5;
    group.add(pylon);

    // 6. Floor footing pad
    const footing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.65, 0.08, 8),
      trimMat
    );
    footing.position.y = -node.position.y + 0.04;
    group.add(footing);

    hitRadius = 1.65;
    labelOffsetY = 1.85;
    labelScale = 3.5;
    secondaryLabel = node.title.slice(0, 26);
  } else if (
    node.kind === 'triage_rito' ||
    node.kind === 'triage_discarded' ||
    node.kind === 'triage_objeto' ||
    node.kind === 'triage_triggers'
  ) {
    // 4-part beveled architectural triage tablet (ExtrudeGeometry)
    const baseMat = createMetalBaseMat(0x141f34);
    const trimMat = createTrimMat();
    const statusMat = createStatusMat(1.0);

    const shape = createRoundedRectShape(2.3, 0.92, 0.16);
    const bodyGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    bodyGeo.center();
    bodyGeo.rotateX(Math.PI / 2);

    // 1. Beveled dark metallic deck
    const deck = new THREE.Mesh(bodyGeo, baseMat);
    deck.castShadow = !isDiscarded;
    group.add(deck);

    // 2. Top glowing indicator bar
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.08, 0.18), statusMat);
    bar.position.set(0, 0.21, -0.26);
    group.add(bar);

    // 3. Metallic corner pins
    const pinGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.34, 8);
    [-0.95, 0.95].forEach((px) => {
      const pin = new THREE.Mesh(pinGeo, trimMat);
      pin.position.set(px, 0.04, 0.28);
      group.add(pin);
    });

    // 4. Underside energy core
    const underCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.22, 0.16, 12),
      statusMat
    );
    underCore.position.y = -0.2;
    group.add(underCore);

    hitRadius = 1.35;
    labelOffsetY = 1.05;
    labelScale = 2.9;
  } else if (node.kind === 'gate') {
    // 5-part Gate Hub Tower with floor anchor strut
    const baseMat = createMetalBaseMat(0x162238);
    const trimMat = createTrimMat();
    const statusMat = createStatusMat(1.1);

    // 1. Hexagonal wide foundation deck
    const deck = new THREE.Mesh(
      new THREE.CylinderGeometry(1.28, 1.48, 0.3, 6),
      baseMat
    );
    deck.castShadow = true;
    group.add(deck);

    // 2. Central metallic core turret
    const turret = new THREE.Mesh(
      new THREE.CylinderGeometry(0.74, 0.88, 0.45, 6),
      trimMat
    );
    turret.position.y = 0.35;
    group.add(turret);

    // 3. Glowing status ring encircling hub
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.18, 0.075, 12, 36),
      statusMat
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.22;
    group.add(ring);

    // 4. Upper status cap / shield dome
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.68, 0.22, 6),
      statusMat
    );
    cap.position.y = 0.68;
    group.add(cap);

    // 5. Grounding strut down to floor + pad
    const strutHeight = node.position.y - 0.15;
    const strut = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.1, strutHeight, 8),
      createMetalBaseMat(0x1e293b)
    );
    strut.position.y = -strutHeight / 2 - 0.15;
    group.add(strut);

    const floorPad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.5, 0.06, 6),
      trimMat
    );
    floorPad.position.y = -node.position.y + 0.03;
    group.add(floorPad);

    hitRadius = 1.55;
    labelOffsetY = 1.55;
    labelScale = 3.25;
    secondaryLabel = node.progressText ?? null;
  } else {
    // Leaf Item Node: 4–5 part hexagonal tactical pod
    const baseMat = createMetalBaseMat(0x18243a);
    const trimMat = createTrimMat();
    const statusMat = createStatusMat(1.0);

    // 1. Hexagonal dark metallic chassis
    const chassis = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.78, 0.26, 6),
      baseMat
    );
    chassis.castShadow = true;
    group.add(chassis);

    // 2. Luminous status perimeter ring
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.64, 0.055, 10, 28),
      statusMat
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.13;
    group.add(ring);

    // 3. Central status crystal disc
    const coreDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.42, 0.14, 16),
      statusMat
    );
    coreDisc.position.y = 0.18;
    group.add(coreDisc);

    // 4. Subtle metallic trim base ring
    const footTrim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.44, 0.52, 0.08, 6),
      trimMat
    );
    footTrim.position.y = -0.16;
    group.add(footTrim);

    // 5a. Critical blocker indicator crest (vertical metallic/crimson tower pin)
    if (node.isCritical) {
      const critMat = new THREE.MeshStandardMaterial({
        color: node.status === 'S' || node.status === 'NA' ? 0x94a3b8 : 0xf87171,
        emissive: node.status === 'S' || node.status === 'NA' ? 0x0f172a : 0xdc2626,
        emissiveIntensity: sobrietyMode ? 0.2 : 0.75,
        roughness: 0.25,
        metalness: 0.6,
      });
      statusMaterials.push(critMat);
      const critFin = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.32, 4), critMat);
      critFin.position.set(-0.46, 0.34, -0.25);
      group.add(critFin);
    }

    // 5b. Trap ("Pegadinha TJCE") amber diamond marker
    if (node.isTrap) {
      const trapMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: sobrietyMode ? 0.25 : 0.9,
        roughness: 0.2,
        metalness: 0.4,
      });
      statusMaterials.push(trapMat);
      const trapGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), trapMat);
      trapGem.position.set(0.46, 0.36, -0.25);
      group.add(trapGem);
    }

    hitRadius = 0.92;
    labelOffsetY = 0.86;
    labelScale = 1.95;
  }

  // Procedural nameplate sprite above the node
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

  // Invisible simplified proxy collider strictly on RAYCAST_LAYER for fast raycasting
  const hitProxy = new THREE.Mesh(
    new THREE.SphereGeometry(hitRadius, 12, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.position.y = 0.15;
  hitProxy.layers.set(RAYCAST_LAYER);
  hitProxy.userData = { nodeId: node.id };
  group.add(hitProxy);

  return {
    node,
    group,
    hitProxy,
    statusMaterials,
    baseMaterials,
    labelSprite,
    baseY: node.position.y,
  };
}

/**
 * Builds a luminous curved 3D TubeGeometry pathway connecting parent -> child
 */
export function buildEdgeMesh(
  edge: TreeEdgeData,
  sobrietyMode: boolean
): BuiltEdgeHandle {
  const start = new THREE.Vector3(edge.from.x, edge.from.y - 0.12, edge.from.z);
  const end = new THREE.Vector3(edge.to.x, edge.to.y + 0.05, edge.to.z);

  const mid1 = new THREE.Vector3().lerpVectors(start, end, 0.35);
  mid1.y = start.y - (start.y - end.y) * 0.18;

  const mid2 = new THREE.Vector3().lerpVectors(start, end, 0.68);
  mid2.y = end.y + (start.y - end.y) * 0.22;

  const curve = new THREE.CatmullRomCurve3([start, mid1, mid2, end]);
  const radius = edge.isPrimarySpine ? 0.07 : edge.isDiscarded ? 0.032 : 0.044;
  const tubeGeo = new THREE.TubeGeometry(curve, 24, radius, 8, false);

  const col = new THREE.Color(edge.colorHex);
  const material = new THREE.MeshStandardMaterial({
    color: col,
    emissive: col,
    emissiveIntensity: edge.isDiscarded ? 0.1 : sobrietyMode ? 0.3 : 0.72,
    roughness: 0.3,
    metalness: 0.2,
    transparent: true,
    opacity: edge.isDiscarded ? 0.25 : edge.isPrimarySpine ? 0.92 : 0.78,
  });

  const mesh = new THREE.Mesh(tubeGeo, material);
  return { edge, mesh, material };
}

/**
 * Recursively disposes geometries, materials, and textures to guarantee zero GPU memory leaks
 */
export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const anyObj = obj as THREE.Mesh & THREE.Sprite;
    if (anyObj.geometry) {
      anyObj.geometry.dispose();
    }
    if (anyObj.material) {
      const mats = Array.isArray(anyObj.material)
        ? anyObj.material
        : [anyObj.material];
      for (const m of mats) {
        const std = m as THREE.MeshStandardMaterial & THREE.SpriteMaterial;
        if (std.map) std.map.dispose();
        if (std.emissiveMap) std.emissiveMap.dispose();
        if (std.normalMap) std.normalMap.dispose();
        m.dispose();
      }
    }
  });
}
