import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Compass,
  Crosshair,
  Eye,
  X,
} from 'lucide-react';
import {
  ChecklistItem,
  GateNumber,
  ItemResponse,
  ProcessMetadata,
  ShieldSummary,
  TriageConfig,
} from '../types/checklist';
import {
  OBJETO_LABELS,
  RITO_LABELS,
  STATUS_LABELS,
} from '../utils/checklistEngine';
import {
  buildProcessTreeGraph,
  getAncestorIds,
  matchesTreeFilter,
  STATUS_COLORS,
  TreeFilterMode,
  TreeNodeData,
} from '../utils/tree3dLayout';
import {
  buildEdgeMesh,
  buildNodeGroup,
  buildTacticalStage,
  BuiltEdgeHandle,
  BuiltNodeHandle,
  disposeObject3D,
  RAYCAST_LAYER,
} from '../utils/tree3dBuilders';

interface ProcessTree3DProps {
  metadata: ProcessMetadata;
  triage: TriageConfig;
  activeItems: ChecklistItem[];
  responses: Record<string, ItemResponse>;
  summary: ShieldSummary;
  sobrietyMode: boolean;
  onJumpToItem: (itemId: string, gate: GateNumber) => void;
  onJumpToGate: (gate: GateNumber) => void;
}

type CameraPresetId = 'overview' | 'gate1' | 'gate2' | 'gate3' | 'issues';

interface HoverTooltipState {
  node: TreeNodeData;
  x: number;
  y: number;
}

// Pre-allocated math helpers at module scope (zero GC in render loop)
const _mouseNdc = new THREE.Vector2();
const _desiredCamPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();

function detectSoftwareWebGL(): { supported: boolean; isSoftware: boolean } {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return { supported: false, isSoftware: true };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftware = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return { supported: true, isSoftware };
  } catch {
    return { supported: false, isSoftware: true };
  }
}

const FILTER_BUTTONS: { id: TreeFilterMode; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'atendidos', label: 'Atendidos (S)' },
  { id: 'pendencias', label: 'Pendências (N/EP)' },
  { id: 'criticos', label: 'Críticos' },
  { id: 'pegadinhas', label: 'Pegadinhas' },
];

export const ProcessTree3D: React.FC<ProcessTree3DProps> = ({
  metadata,
  triage,
  activeItems,
  responses,
  summary,
  sobrietyMode,
  onJumpToItem,
  onJumpToGate,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);

  const [webglState, setWebglState] = useState<'ready' | 'lost' | 'unsupported'>('ready');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [hoveredTooltip, setHoveredTooltip] = useState<HoverTooltipState | null>(null);
  const [treeFilter, setTreeFilter] = useState<TreeFilterMode>('todos');
  const [activePreset, setActivePreset] = useState<CameraPresetId>('overview');
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);

  // Build spatial graph data from live app state
  const graph = useMemo(
    () => buildProcessTreeGraph(metadata, triage, activeItems, responses, summary),
    [metadata, triage, activeItems, responses, summary]
  );

  // Keep refs to Three.js objects so React state changes never tear down the WebGLRenderer
  const threeRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    treeContainer: THREE.Group;
    nodeHandles: Map<string, BuiltNodeHandle>;
    edgeHandles: BuiltEdgeHandle[];
    hitProxies: THREE.Mesh[];
    isSoftwareGl: boolean;
    maxAnisotropy: number;
    requestRender: () => void;
    flyTo: (camPos: THREE.Vector3, target: THREE.Vector3) => void;
  } | null>(null);

  const hoveredIdRef = useRef<string | null>(null);
  const selectedIdRef = useRef<string | null>(null);
  const filterRef = useRef<TreeFilterMode>('todos');
  const graphRef = useRef(graph);
  const sobrietyRef = useRef(sobrietyMode);

  graphRef.current = graph;
  selectedIdRef.current = selectedNodeId;
  filterRef.current = treeFilter;
  sobrietyRef.current = sobrietyMode;

  // Apply visual highlighting (selection path + filter + hover) without rebuilding geometry
  const applyVisualHighlighting = useCallback(() => {
    const ctx = threeRef.current;
    if (!ctx) return;

    const currentGraph = graphRef.current;
    const selId = selectedIdRef.current;
    const hovId = hoveredIdRef.current;
    const activeFilterMode = filterRef.current;
    const sober = sobrietyRef.current;

    const ancestorSet = selId ? getAncestorIds(selId, currentGraph.nodeMap) : null;

    // Collect which non-item nodes belong to filtered items so their paths stay crisp
    const filterMatchingIds = new Set<string>();
    if (activeFilterMode !== 'todos') {
      for (const n of currentGraph.nodes) {
        if (matchesTreeFilter(n, activeFilterMode)) {
          const anc = getAncestorIds(n.id, currentGraph.nodeMap);
          anc.forEach((id) => filterMatchingIds.add(id));
        }
      }
    }

    ctx.nodeHandles.forEach((handle, id) => {
      const isDiscarded = Boolean(handle.node.isDiscarded);
      const isSelected = id === selId;
      const isHovered = id === hovId;
      const inSelectedPath = ancestorSet ? ancestorSet.has(id) : true;
      const inFilter =
        activeFilterMode === 'todos' ? true : filterMatchingIds.has(id);

      const emphasized = isSelected || isHovered;
      const dimmed =
        isDiscarded ||
        (!inFilter && activeFilterMode !== 'todos') ||
        (selId !== null && !inSelectedPath);

      const scaleTarget = isSelected ? 1.16 : isHovered ? 1.09 : 1.0;
      handle.group.scale.setScalar(scaleTarget);

      const baseEmissive = sober ? 0.32 : 0.9;
      const emissiveTarget = isDiscarded
        ? 0.08
        : emphasized
        ? sober
          ? 0.75
          : 1.55
        : dimmed
        ? 0.12
        : baseEmissive;

      for (const mat of handle.statusMaterials) {
        mat.emissiveIntensity = emissiveTarget;
        mat.transparent = dimmed || isDiscarded;
        mat.opacity = isDiscarded ? 0.3 : dimmed ? 0.28 : 1.0;
      }

      for (const mat of handle.baseMaterials) {
        mat.transparent = dimmed || isDiscarded;
        mat.opacity = isDiscarded ? 0.3 : dimmed ? 0.38 : 1.0;
      }

      const spriteMat = handle.labelSprite.material as THREE.SpriteMaterial;
      spriteMat.opacity = isDiscarded ? 0.35 : dimmed ? 0.25 : 1.0;
    });

    for (const eh of ctx.edgeHandles) {
      const isDiscarded = Boolean(eh.edge.isDiscarded);
      const inSelectedPath =
        ancestorSet !== null &&
        ancestorSet.has(eh.edge.fromId) &&
        ancestorSet.has(eh.edge.toId);
      const inFilter =
        activeFilterMode === 'todos' ||
        (filterMatchingIds.has(eh.edge.fromId) &&
          filterMatchingIds.has(eh.edge.toId));

      if (isDiscarded) {
        eh.material.opacity = 0.2;
        eh.material.emissiveIntensity = 0.08;
      } else if (selId !== null) {
        eh.material.opacity = inSelectedPath ? 1.0 : 0.16;
        eh.material.emissiveIntensity = inSelectedPath
          ? sober
            ? 0.65
            : 1.45
          : 0.08;
      } else if (activeFilterMode !== 'todos') {
        eh.material.opacity = inFilter ? 0.95 : 0.14;
        eh.material.emissiveIntensity = inFilter
          ? sober
            ? 0.5
            : 1.15
          : 0.08;
      } else {
        eh.material.opacity = eh.edge.isPrimarySpine ? 0.92 : 0.76;
        eh.material.emissiveIntensity = sober ? 0.3 : 0.72;
      }
    }

    ctx.requestRender();
  }, []);

  // Initialize WebGLRenderer + Scene + RoomEnvironment + OrbitControls ONCE
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const { supported, isSoftware } = detectSoftwareWebGL();
    if (!supported) {
      setWebglState('unsupported');
      return;
    }

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 360);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftware,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftware ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftware;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1220);
    scene.fog = new THREE.FogExp2(0x0b1220, 0.0145);

    // Mandatory studio RoomEnvironment reflection on every device
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    // 3-Point Studio Lighting (Warm Key + Cool Hemisphere Fill + Back Rim)
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e8, 1.45);
    keyLight.position.set(14, 24, 16);
    keyLight.castShadow = !isSoftware;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 65;
    keyLight.shadow.camera.left = -22;
    keyLight.shadow.camera.right = 22;
    keyLight.shadow.camera.top = 22;
    keyLight.shadow.camera.bottom = -22;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.75);
    rimLight.position.set(-16, 14, -18);
    scene.add(rimLight);

    const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

    // Architectural dark floor & coordinate grid
    const stageGroup = buildTacticalStage(maxAnisotropy);
    scene.add(stageGroup);

    const treeContainer = new THREE.Group();
    treeContainer.name = 'ProcessTreeContainer';
    scene.add(treeContainer);

    // Camera + OrbitControls
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.2, 160);
    camera.position.set(0, 18.5, 24.5);

    const controls = new OrbitControls(camera, canvas);
    controls.target.set(0, 2.4, 0.4);
    controls.enableDamping = !isSoftware;
    controls.dampingFactor = 0.07;
    controls.minDistance = 5.5;
    controls.maxDistance = 48;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    controls.minPolarAngle = 0.14;
    controls.update();

    // Smooth camera transition state
    let transitionActive = false;
    let lastFrameTime = performance.now();
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = window.requestAnimationFrame((now) => {
        if (disposed) return;
        renderDirty = false;
        const delta = Math.min((now - lastFrameTime) / 1000, 0.05);
        lastFrameTime = now;

        let needsMoreFrames = false;

        if (transitionActive) {
          if (isSoftware) {
            camera.position.copy(_desiredCamPos);
            controls.target.copy(_desiredTarget);
            transitionActive = false;
          } else {
            const lambda = 7.5;
            camera.position.x = THREE.MathUtils.damp(
              camera.position.x,
              _desiredCamPos.x,
              lambda,
              delta
            );
            camera.position.y = THREE.MathUtils.damp(
              camera.position.y,
              _desiredCamPos.y,
              lambda,
              delta
            );
            camera.position.z = THREE.MathUtils.damp(
              camera.position.z,
              _desiredCamPos.z,
              lambda,
              delta
            );
            controls.target.x = THREE.MathUtils.damp(
              controls.target.x,
              _desiredTarget.x,
              lambda,
              delta
            );
            controls.target.y = THREE.MathUtils.damp(
              controls.target.y,
              _desiredTarget.y,
              lambda,
              delta
            );
            controls.target.z = THREE.MathUtils.damp(
              controls.target.z,
              _desiredTarget.z,
              lambda,
              delta
            );

            const camDist = camera.position.distanceTo(_desiredCamPos);
            const tgtDist = controls.target.distanceTo(_desiredTarget);
            if (camDist < 0.04 && tgtDist < 0.04) {
              camera.position.copy(_desiredCamPos);
              controls.target.copy(_desiredTarget);
              transitionActive = false;
            } else {
              needsMoreFrames = true;
            }
          }
        }

        const dampingChanged = controls.update();
        if (dampingChanged && !isSoftware) {
          needsMoreFrames = true;
        }

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (!disposed && (renderDirty || needsMoreFrames)) {
            requestRender();
          }
        };

        if (isSoftware) {
          afterDraw(done);
        } else {
          done();
        }
      });
    };

    const flyTo = (camPos: THREE.Vector3, target: THREE.Vector3) => {
      _desiredCamPos.copy(camPos);
      _desiredTarget.copy(target);
      transitionActive = true;
      lastFrameTime = performance.now();
      requestRender();
    };

    // Cancel scripted camera fly-to as soon as user starts manual drag/zoom
    const handleControlsStart = () => {
      transitionActive = false;
    };
    const handleControlsChange = () => {
      requestRender();
    };
    controls.addEventListener('start', handleControlsStart);
    controls.addEventListener('change', handleControlsChange);

    // Raycaster strictly targeting RAYCAST_LAYER proxies
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(RAYCAST_LAYER);

    let lastHoverCheck = 0;
    let pointerDownX = 0;
    let pointerDownY = 0;

    const pickNodeId = (clientX: number, clientY: number): string | null => {
      const ctx = threeRef.current;
      if (!ctx || ctx.hitProxies.length === 0) return null;
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      _mouseNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _mouseNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_mouseNdc, camera);
      const hits = raycaster.intersectObjects(ctx.hitProxies, false);
      if (hits.length === 0) return null;
      return (hits[0].object.userData?.nodeId as string) ?? null;
    };

    const handlePointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 36) return;
      lastHoverCheck = now;

      const hitId = pickNodeId(e.clientX, e.clientY);
      if (hitId !== hoveredIdRef.current) {
        hoveredIdRef.current = hitId;
        canvas.style.cursor = hitId ? 'pointer' : 'grab';
        applyVisualHighlighting();
      }

      if (hitId) {
        const node = graphRef.current.nodeMap[hitId];
        const vpRect = viewportRef.current?.getBoundingClientRect();
        if (node && vpRect) {
          setHoveredTooltip({
            node,
            x: e.clientX - vpRect.left,
            y: e.clientY - vpRect.top,
          });
        }
      } else {
        setHoveredTooltip(null);
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
      if (dist > 6) return; // Was an orbit/pan drag, not a click

      const hitId = pickNodeId(e.clientX, e.clientY);
      if (hitId) {
        const node = graphRef.current.nodeMap[hitId];
        if (node) {
          setSelectedNodeId(hitId);
          setHoveredTooltip(null);
          // Smoothly frame the clicked node slightly from above/front
          const offsetZ = node.kind === 'item' ? 6.2 : 9.2;
          const offsetY = node.kind === 'item' ? 4.4 : 5.8;
          flyTo(
            new THREE.Vector3(
              node.position.x * 0.92,
              node.position.y + offsetY,
              node.position.z + offsetZ
            ),
            new THREE.Vector3(node.position.x, node.position.y, node.position.z)
          );
        }
      } else {
        setSelectedNodeId(null);
      }
    };

    const handlePointerLeave = () => {
      if (hoveredIdRef.current !== null) {
        hoveredIdRef.current = null;
        applyVisualHighlighting();
      }
      setHoveredTooltip(null);
    };

    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointerup', handlePointerUp);
    canvas.addEventListener('pointerleave', handlePointerLeave);

    // WebGL context loss/recovery resilience
    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglState('lost');
    };
    const handleContextRestored = () => {
      setWebglState('ready');
      requestRender();
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    // Responsive ResizeObserver
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(Math.floor(entry.contentRect.width), 320);
        const h = Math.max(Math.floor(entry.contentRect.height), 360);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        requestRender();
      }
    });
    resizeObserver.observe(container);

    threeRef.current = {
      renderer,
      scene,
      camera,
      controls,
      treeContainer,
      nodeHandles: new Map(),
      edgeHandles: [],
      hitProxies: [],
      isSoftwareGl: isSoftware,
      maxAnisotropy,
      requestRender,
      flyTo,
    };

    if (!isSoftware) {
      renderer.compile(scene, camera);
    }
    requestRender();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', handleControlsStart);
      controls.removeEventListener('change', handleControlsChange);
      controls.dispose();

      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerdown', handlePointerDown);
      canvas.removeEventListener('pointerup', handlePointerUp);
      canvas.removeEventListener('pointerleave', handlePointerLeave);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);

      disposeObject3D(treeContainer);
      disposeObject3D(stageGroup);
      envRT.dispose();
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
      threeRef.current = null;
    };
  }, [applyVisualHighlighting]);

  // Rebuild 3D nodes & luminous edges whenever graph or sobrietyMode changes
  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;

    // Dispose previous tree meshes/textures cleanly
    disposeObject3D(ctx.treeContainer);
    ctx.treeContainer.clear();
    ctx.nodeHandles.clear();
    ctx.edgeHandles = [];
    ctx.hitProxies = [];

    // Build luminous edges
    for (const edge of graph.edges) {
      const builtEdge = buildEdgeMesh(edge, sobrietyMode);
      ctx.treeContainer.add(builtEdge.mesh);
      ctx.edgeHandles.push(builtEdge);
    }

    // Build composite nodes
    for (const node of graph.nodes) {
      const builtNode = buildNodeGroup(node, sobrietyMode, ctx.maxAnisotropy);
      ctx.treeContainer.add(builtNode.group);
      ctx.nodeHandles.set(node.id, builtNode);
      ctx.hitProxies.push(builtNode.hitProxy);
    }

    // Clear selection if selected node disappeared due to triage switch
    if (selectedNodeId && !graph.nodeMap[selectedNodeId]) {
      setSelectedNodeId(null);
    }

    applyVisualHighlighting();
  }, [graph, sobrietyMode, selectedNodeId, applyVisualHighlighting]);

  // Re-apply highlight styling whenever selection or filter changes
  useEffect(() => {
    applyVisualHighlighting();
  }, [selectedNodeId, treeFilter, applyVisualHighlighting]);

  // Camera Presets
  const handleCameraPreset = (preset: CameraPresetId) => {
    const ctx = threeRef.current;
    if (!ctx) return;
    setActivePreset(preset);

    if (preset === 'overview') {
      setSelectedNodeId(null);
      ctx.flyTo(new THREE.Vector3(0, 18.5, 24.5), new THREE.Vector3(0, 2.4, 0.4));
      return;
    }

    if (preset === 'gate1' || preset === 'gate2' || preset === 'gate3') {
      const gateNum = preset === 'gate1' ? 1 : preset === 'gate2' ? 2 : 3;
      const gateNode = graph.nodeMap[`gate-${gateNum}`];
      if (gateNode) {
        setSelectedNodeId(gateNode.id);
        ctx.flyTo(
          new THREE.Vector3(gateNode.position.x, 10.5, 13.5),
          new THREE.Vector3(gateNode.position.x, 1.8, 3.2)
        );
      }
      return;
    }

    if (preset === 'issues') {
      setTreeFilter('pendencias');
      const firstIssue = graph.nodes.find(
        (n) => n.kind === 'item' && (n.status === 'N' || n.status === 'EP')
      );
      if (firstIssue) {
        setSelectedNodeId(firstIssue.id);
        ctx.flyTo(
          new THREE.Vector3(
            firstIssue.position.x * 0.92,
            firstIssue.position.y + 4.8,
            firstIssue.position.z + 6.8
          ),
          new THREE.Vector3(
            firstIssue.position.x,
            firstIssue.position.y,
            firstIssue.position.z
          )
        );
      } else {
        setSelectedNodeId(null);
        ctx.flyTo(new THREE.Vector3(0, 18.5, 24.5), new THREE.Vector3(0, 2.4, 0.4));
      }
    }
  };

  const selectedNode = selectedNodeId ? graph.nodeMap[selectedNodeId] ?? null : null;

  const activeTriggersList = [
    triage.srp ? 'SRP' : null,
    triage.vigenciaMaior12Meses ? 'Vigência > 12m' : null,
    triage.loteMenor80k && triage.rito === 'licitacao' ? 'ME/EPP < 80k' : null,
  ].filter(Boolean) as string[];

  // Graceful 2D organogram fallback if WebGL is unsupported
  if (webglState === 'unsupported') {
    return (
      <section className="print:hidden rounded-lg border border-slate-200 bg-[#0B1220] p-6 text-slate-100">
        <div className="mb-4 flex items-center justify-between gap-4 border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-sm font-semibold text-white">
              Mapa da Árvore do Processo (Modo 2D de Compatibilidade)
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              WebGL indisponível neste navegador — exibindo a estrutura hierárquica interativa em 2D.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {([1, 2, 3] as GateNumber[]).map((g) => {
            const gm = summary.gates[g];
            const items = activeItems.filter((it) => it.gate === g);
            return (
              <div key={g} className="rounded-md border border-slate-800 bg-slate-900/80 p-3.5">
                <div className="mb-2 flex items-center justify-between text-xs font-semibold text-sky-300">
                  <span>{gm.label}</span>
                  <span className="font-mono">
                    {gm.answered}/{gm.total}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {items.map((it) => {
                    const st = responses[it.id]?.status ?? null;
                    return (
                      <button
                        key={it.id}
                        type="button"
                        onClick={() => onJumpToItem(it.id, g)}
                        className="flex w-full items-center justify-between gap-2 rounded border border-slate-800 bg-slate-950/60 px-2.5 py-1.5 text-left text-[11px] text-slate-200 hover:border-sky-500/50"
                      >
                        <span className="truncate">{it.title}</span>
                        <span className="font-mono shrink-0 text-slate-400">
                          {st ?? 'PEND'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <section
      ref={viewportRef}
      aria-label="Visualização em Árvore 3D Interativa do Processo"
      className="print:hidden relative h-[620px] sm:h-[680px] w-full overflow-hidden rounded-lg border border-slate-800 bg-[#0B1220] select-none"
    >
      {/* Dedicated Isolated WebGL Canvas Mount */}
      <div ref={mountRef} className="h-full w-full" />

      {/* Context Lost Notice */}
      {webglState === 'lost' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0B1220]/90 p-6 text-center text-slate-200">
          <div>
            <p className="text-sm font-semibold">Contexto 3D temporariamente suspenso</p>
            <p className="mt-1 text-xs text-slate-400">
              Aguardando restauração da GPU ou alterne para a Lista Tática.
            </p>
          </div>
        </div>
      )}

      {/* Top-Left Minimal Spec Header & Static Chromatic Legend (Zero Center Occlusion) */}
      <div className="pointer-events-none absolute left-4 top-4 z-10 max-w-[calc(100%-2rem)]">
        <div
          className="pointer-events-auto inline-flex flex-col gap-2 rounded-md border border-slate-700/80 px-3.5 py-2.5 text-slate-100"
          style={{ backgroundColor: 'rgba(11, 18, 32, 0.90)' }}
        >
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-white">
              Árvore 3D do Caminho Processual
            </span>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className="text-sky-300 font-medium">
              {RITO_LABELS[triage.rito]}
            </span>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className="text-slate-300">{OBJETO_LABELS[triage.objeto]}</span>
            {activeTriggersList.length > 0 && (
              <>
                <span className="text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span className="text-amber-300">
                  {activeTriggersList.join(' · ')}
                </span>
              </>
            )}
          </div>

          {/* Static Color Legend (No pulsing dots) */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-300">
            <LegendSwatch color={STATUS_COLORS.S.main} label="Atendido (S)" />
            <LegendSwatch color={STATUS_COLORS.N.main} label="Não (N)" />
            <LegendSwatch color={STATUS_COLORS.EP.main} label="Em Parte (EP)" />
            <LegendSwatch color={STATUS_COLORS.NA.main} label="N/A" />
            <LegendSwatch color={STATUS_COLORS.pending.main} label="Pendente" />
            <LegendSwatch color={STATUS_COLORS.discarded.main} label="Ramo ocultado" />
          </div>
        </div>
      </div>

      {/* Hover Tooltip (Semantic DOM Overlay, edge-safe) */}
      {hoveredTooltip && hoveredTooltip.node.id !== selectedNodeId && (
        <div
          className="pointer-events-none absolute z-20 w-64 rounded-md border border-slate-600/90 px-3 py-2 text-xs text-slate-100 shadow-lg"
          style={{
            backgroundColor: 'rgba(15, 23, 42, 0.96)',
            left: Math.min(
              Math.max(hoveredTooltip.x + 14, 12),
              (viewportRef.current?.clientWidth ?? 800) - 272
            ),
            top: Math.max(hoveredTooltip.y - 78, 12),
          }}
        >
          <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-slate-400">
            <span className="truncate">{hoveredTooltip.node.shortLabel}</span>
            {hoveredTooltip.node.isCritical && (
              <span className="font-semibold text-red-400">CRÍTICO</span>
            )}
          </div>
          <p className="mt-0.5 line-clamp-2 font-medium leading-snug text-white">
            {hoveredTooltip.node.title}
          </p>
          <p className="mt-1 text-[10px] text-sky-300">
            Clique para focar e inspecionar
          </p>
        </div>
      )}

      {/* Unified Collapsible Bottom Dock + Selected Node Inspector (Zero Side-Panel Occlusion) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex flex-col items-center px-3">
        {/* Selected Node Inspector Strip (Anchored neatly above dock when a node is clicked) */}
        {selectedNode && (
          <div
            className="pointer-events-auto mb-2 w-full max-w-[920px] rounded-lg border border-slate-700/90 p-3.5 text-slate-100 shadow-2xl"
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.96)' }}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: selectedNode.colorHex }}
                  />
                  <span className="font-mono font-semibold text-slate-300">
                    {selectedNode.shortLabel}
                  </span>
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-slate-400">{selectedNode.subtitle}</span>
                  {selectedNode.isCritical && (
                    <span className="rounded border border-red-500/40 bg-red-950/70 px-1.5 py-0.5 text-[10px] font-semibold text-red-300">
                      CRÍTICO
                    </span>
                  )}
                  {selectedNode.isTrap && (
                    <span className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-950/70 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                      <AlertTriangle className="h-2.5 w-2.5" />
                      PEGADINHA TJCE
                    </span>
                  )}
                </div>

                <h3 className="mt-1 text-sm font-semibold leading-snug text-white">
                  {selectedNode.title}
                </h3>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {selectedNode.kind === 'item' && selectedNode.item && (
                  <button
                    type="button"
                    onClick={() =>
                      onJumpToItem(selectedNode.item!.id, selectedNode.item!.gate)
                    }
                    className="inline-flex items-center gap-1.5 rounded-md bg-navy-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-navy-700 whitespace-nowrap transition-colors"
                  >
                    <span>Ir para o item na Lista Tática</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                )}

                {selectedNode.kind === 'gate' && selectedNode.gate && (
                  <button
                    type="button"
                    onClick={() => onJumpToGate(selectedNode.gate!)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-navy-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-navy-700 whitespace-nowrap transition-colors"
                  >
                    <span>Abrir Portão {selectedNode.gate} na Lista</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setSelectedNodeId(null)}
                  aria-label="Fechar inspetor do nó"
                  className="rounded-md border border-slate-700 p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Detailed Item Inspection Grid */}
            {selectedNode.kind === 'item' && selectedNode.item && (
              <div className="mt-3 grid grid-cols-1 gap-2.5 border-t border-slate-800 pt-2.5 text-xs md:grid-cols-3">
                {/* Status + DocRef + Observation */}
                <div className="rounded border border-slate-800 bg-slate-950/60 p-2.5">
                  <div className="mb-1 flex items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span>Situação Atual</span>
                    <span className="font-mono text-slate-300">
                      {selectedNode.response?.docRef?.trim() || 'Sem fl./doc.'}
                    </span>
                  </div>
                  <div className="font-semibold text-white">
                    {selectedNode.status
                      ? STATUS_LABELS[selectedNode.status]
                      : 'Pendente de conferência'}
                  </div>
                  {selectedNode.response?.observation?.trim() && (
                    <p className="mt-1.5 line-clamp-3 text-[11px] leading-relaxed text-amber-200/90">
                      Obs.: {selectedNode.response.observation}
                    </p>
                  )}
                </div>

                {/* How to check or Trap Alert */}
                <div className="rounded border border-slate-800 bg-slate-950/60 p-2.5">
                  {selectedNode.item.trapAlert ? (
                    <>
                      <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-amber-300">
                        <AlertTriangle className="h-3 w-3" />
                        <span>Alerta / Pegadinha TJCE</span>
                      </div>
                      <p className="line-clamp-3 text-[11px] leading-relaxed text-slate-200">
                        {selectedNode.item.trapAlert}
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-sky-300">
                        <ClipboardCheck className="h-3 w-3" />
                        <span>Como conferir na prática</span>
                      </div>
                      <p className="line-clamp-3 text-[11px] leading-relaxed text-slate-300">
                        {selectedNode.item.howToCheck}
                      </p>
                    </>
                  )}
                </div>

                {/* Legal Basis */}
                <div className="rounded border border-slate-800 bg-slate-950/60 p-2.5">
                  <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-slate-300">
                    <BookOpen className="h-3 w-3 text-slate-400" />
                    <span>Base Normativa</span>
                  </div>
                  <p className="line-clamp-3 font-mono text-[11px] leading-relaxed text-slate-300">
                    {selectedNode.item.legalBasis}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Collapse / Expand Dock Handle */}
        <button
          type="button"
          onClick={() => setDockCollapsed((c) => !c)}
          className="pointer-events-auto mb-1 inline-flex items-center gap-1.5 rounded-t-md border border-b-0 border-slate-700/80 px-3 py-1 text-[11px] font-medium text-slate-300 hover:text-white transition-colors"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.92)' }}
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="h-3 w-3" />
              <span>Mostrar controles 3D</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3 w-3" />
              <span>Ocultar controles</span>
            </>
          )}
        </button>

        {/* Unified Bottom Control Dock */}
        {!dockCollapsed && (
          <div
            className="pointer-events-auto flex w-full max-w-[920px] flex-wrap items-center justify-between gap-2.5 rounded-lg border border-slate-700/80 px-3 py-2 text-xs text-slate-200 shadow-xl"
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.94)' }}
          >
            {/* Camera Presets */}
            <div className="flex flex-wrap items-center gap-1">
              <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
                <Compass className="h-3.5 w-3.5" />
                Câmera:
              </span>
              {(
                [
                  { id: 'overview', label: 'Visão Geral' },
                  { id: 'gate1', label: 'Portão 1' },
                  { id: 'gate2', label: 'Portão 2' },
                  { id: 'gate3', label: 'Portão 3' },
                  { id: 'issues', label: 'Pendências' },
                ] as { id: CameraPresetId; label: string }[]
              ).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleCameraPreset(preset.id)}
                  className={`rounded px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                    activePreset === preset.id
                      ? 'bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/50'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="hidden h-4 w-px bg-slate-700 lg:block" aria-hidden="true" />

            {/* Visual Highlight Filter */}
            <div className="flex flex-wrap items-center gap-1">
              <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
                <Eye className="h-3.5 w-3.5" />
                Destacar:
              </span>
              {FILTER_BUTTONS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTreeFilter(f.id)}
                  className={`rounded px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                    treeFilter === f.id
                      ? 'bg-navy-600 text-white'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="hidden xl:flex items-center gap-1 text-[10px] text-slate-400">
              <Crosshair className="h-3 w-3" />
              <span>Arraste p/ girar · Scroll p/ zoom · Clique no nó</span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

const LegendSwatch: React.FC<{ color: string; label: string }> = ({ color, label }) => (
  <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
    <span
      className="inline-block h-2 w-2 rounded-[2px] shrink-0"
      style={{ backgroundColor: color }}
      aria-hidden="true"
    />
    <span>{label}</span>
  </span>
);
