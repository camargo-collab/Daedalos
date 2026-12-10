import {
  ChecklistItem,
  GateNumber,
  ItemResponse,
  ProcessMetadata,
  ResponseStatus,
  ShieldSummary,
  TriageConfig,
} from '../types/checklist';
import { OBJETO_LABELS, RITO_LABELS } from './checklistEngine';

export type TreeLayoutMode = 'constellation' | 'tree' | 'orbit';

export type TreeNodeKind =
  | 'root'
  | 'triage_rito'
  | 'triage_discarded'
  | 'triage_objeto'
  | 'triage_triggers'
  | 'gate'
  | 'item';

export type TreeFilterMode = 'todos' | 'atendidos' | 'pendencias' | 'criticos' | 'pegadinhas';

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface TreeNodeData {
  id: string;
  kind: TreeNodeKind;
  parentId: string | null;
  position: Vec3Tuple;
  shortLabel: string;
  title: string;
  subtitle: string;
  colorHex: string;
  emissiveHex: string;
  isDiscarded?: boolean;
  isCritical?: boolean;
  isTrap?: boolean;
  /** True when the node has been filled/activated along the process path */
  isLit: boolean;
  /** Marks branch-off items (object-specific or conditional trigger items) */
  isBranchOff?: boolean;
  status?: ResponseStatus;
  gate?: GateNumber;
  item?: ChecklistItem;
  response?: ItemResponse;
  badgeUnlocked?: boolean;
  progressText?: string;
}

export interface TreeEdgeData {
  id: string;
  fromId: string;
  toId: string;
  from: Vec3Tuple;
  to: Vec3Tuple;
  colorHex: string;
  isDiscarded?: boolean;
  isPrimarySpine?: boolean;
  /** True when this connection is actively illuminated by filled progress */
  isLit: boolean;
  /** True when edge connects item -> next item sequentially along a constellation branch */
  isSequential?: boolean;
}

export interface OrbitRingSpec {
  gate: GateNumber;
  radius: number;
  centerY: number;
  tiltX: number;
  tiltZ: number;
  colorHex: string;
}

export interface ProcessTreeGraph {
  layoutMode: TreeLayoutMode;
  nodes: TreeNodeData[];
  edges: TreeEdgeData[];
  nodeMap: Record<string, TreeNodeData>;
  orbitRings: OrbitRingSpec[];
  cameraOverview: {
    position: Vec3Tuple;
    target: Vec3Tuple;
  };
  gateCameraMap: Record<GateNumber, { position: Vec3Tuple; target: Vec3Tuple }>;
}

export const STATUS_COLORS = {
  S: { main: '#22C55E', emissive: '#16A34A', label: 'Atendido (Sim)' },
  N: { main: '#EF4444', emissive: '#DC2626', label: 'Não Atendido' },
  EP: { main: '#F59E0B', emissive: '#D97706', label: 'Em Parte' },
  NA: { main: '#94A3B8', emissive: '#475569', label: 'Não se Aplica' },
  pending: { main: '#38BDF8', emissive: '#0284C7', label: 'Pendente' },
  navy: { main: '#3B82F6', emissive: '#1D4ED8', label: 'Caminho Ativo' },
  discarded: { main: '#475569', emissive: '#1E293B', label: 'Caminho Ocultado' },
} as const;

export function getStatusVisual(status: ResponseStatus) {
  if (status === 'S') return STATUS_COLORS.S;
  if (status === 'N') return STATUS_COLORS.N;
  if (status === 'EP') return STATUS_COLORS.EP;
  if (status === 'NA') return STATUS_COLORS.NA;
  return STATUS_COLORS.pending;
}

function getStageColors(stageId: ShieldSummary['stageId']) {
  switch (stageId) {
    case 'blindado':
      return { main: '#22C55E', emissive: '#16A34A' };
    case 'pronto_conjur':
      return { main: '#3B82F6', emissive: '#2563EB' };
    case 'risco_alto':
      return { main: '#EF4444', emissive: '#DC2626' };
    case 'saneamento':
      return { main: '#F59E0B', emissive: '#D97706' };
    default:
      return { main: '#38BDF8', emissive: '#0284C7' };
  }
}

function getGateColors(
  isUnlocked: boolean,
  criticalBlocked: number,
  naoCount: number,
  epCount: number,
  answered: number
) {
  if (isUnlocked) return { main: '#22C55E', emissive: '#16A34A' };
  if (criticalBlocked > 0 || naoCount > 0) return { main: '#EF4444', emissive: '#DC2626' };
  if (epCount > 0) return { main: '#F59E0B', emissive: '#D97706' };
  if (answered > 0) return { main: '#3B82F6', emissive: '#1D4ED8' };
  return { main: '#38BDF8', emissive: '#0284C7' };
}

function truncateText(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  return `${text.slice(0, maxLen - 1).trimEnd()}…`;
}

function getShortGateName(gate: GateNumber, rito: TriageConfig['rito']): string {
  if (gate === 1) return 'PORTÃO 1 · PLANEJAMENTO';
  if (gate === 2) return 'PORTÃO 2 · EDITAL / CONJUR';
  return rito === 'licitacao'
    ? 'PORTÃO 3 · FASE EXTERNA'
    : 'PORTÃO 3 · INEXIGIBILIDADE';
}

function getActiveTriggers(triage: TriageConfig): string[] {
  return [
    triage.srp ? 'SRP' : null,
    triage.vigenciaMaior12Meses ? 'Vigência > 12m' : null,
    triage.loteMenor80k && triage.rito === 'licitacao' ? 'Lote < R$ 80k' : null,
  ].filter(Boolean) as string[];
}

/**
 * MODE 1: CONSTELLATION OF BRANCHES ("Constelação")
 * Central Process Star -> Triage Guide Stars -> 3 Organic 3D Star-Branches radiating in space.
 * Along each branch, checklist items chain point-to-point like stars in a constellation,
 * with object-specific & conditional trigger items branching off as stellar twigs.
 * As items are filled (S/N/EP/NA), stars and filaments progressively ignite along the branch!
 */
function buildConstellationGraph(
  metadata: ProcessMetadata,
  triage: TriageConfig,
  activeItems: ChecklistItem[],
  responses: Record<string, ItemResponse>,
  summary: ShieldSummary
): ProcessTreeGraph {
  const nodes: TreeNodeData[] = [];
  const edges: TreeEdgeData[] = [];
  const stageColor = getStageColors(summary.stageId);
  const activeTriggers = getActiveTriggers(triage);
  const hasTriggers = activeTriggers.length > 0;

  // Central Star (Root)
  const rootPos: Vec3Tuple = { x: 0, y: 3.6, z: 0 };
  nodes.push({
    id: 'root',
    kind: 'root',
    parentId: null,
    position: rootPos,
    shortLabel: `BLINDAGEM ${summary.score}%`,
    title: metadata.numeroProcesso.trim() || 'Processo Administrativo (TJCE)',
    subtitle: `${summary.stageLabel} · ${summary.answeredCount}/${summary.totalActive} estrelas acesas`,
    colorHex: stageColor.main,
    emissiveHex: stageColor.emissive,
    isLit: true,
    progressText: `${summary.score}%`,
  });

  // Triage Guide Stars orbiting close to the Root Star
  const chosenRitoLabel = triage.rito === 'licitacao' ? 'LICITAÇÃO' : 'INEXIGIBILIDADE';
  const discardedRitoLabel = triage.rito === 'licitacao' ? 'INEXIGIBILIDADE' : 'LICITAÇÃO';

  const ritoPos: Vec3Tuple = { x: 2.8, y: 5.5, z: 1.4 };
  nodes.push({
    id: 'triage-rito',
    kind: 'triage_rito',
    parentId: 'root',
    position: ritoPos,
    shortLabel: `RITO: ${chosenRitoLabel}`,
    title: RITO_LABELS[triage.rito],
    subtitle: 'Estrela-guia do rito procedimental ativo',
    colorHex: '#3B82F6',
    emissiveHex: '#2563EB',
    isLit: true,
  });
  edges.push({
    id: 'e-root-rito',
    fromId: 'root',
    toId: 'triage-rito',
    from: rootPos,
    to: ritoPos,
    colorHex: '#3B82F6',
    isPrimarySpine: true,
    isLit: true,
  });

  // Discarded Rito as a distant faint star off-axis
  const discardedPos: Vec3Tuple = { x: 6.4, y: 7.1, z: -4.2 };
  nodes.push({
    id: 'triage-discarded',
    kind: 'triage_discarded',
    parentId: 'root',
    position: discardedPos,
    shortLabel: `${discardedRitoLabel} (OCULTA)`,
    title: `Rito não seguido: ${
      triage.rito === 'licitacao'
        ? RITO_LABELS.inexigibilidade
        : RITO_LABELS.licitacao
    }`,
    subtitle: `${summary.totalHidden} pontos fora desta constelação`,
    colorHex: STATUS_COLORS.discarded.main,
    emissiveHex: STATUS_COLORS.discarded.emissive,
    isDiscarded: true,
    isLit: false,
  });
  edges.push({
    id: 'e-root-discarded',
    fromId: 'root',
    toId: 'triage-discarded',
    from: rootPos,
    to: discardedPos,
    colorHex: '#475569',
    isDiscarded: true,
    isLit: false,
  });

  const objetoPos: Vec3Tuple = { x: -2.9, y: 5.4, z: 1.1 };
  nodes.push({
    id: 'triage-objeto',
    kind: 'triage_objeto',
    parentId: 'root',
    position: objetoPos,
    shortLabel: truncateText(OBJETO_LABELS[triage.objeto].toUpperCase(), 20),
    title: `Objeto: ${OBJETO_LABELS[triage.objeto]}`,
    subtitle: 'Constelação calibrada para esta natureza de objeto',
    colorHex: '#38BDF8',
    emissiveHex: '#0284C7',
    isLit: true,
  });
  edges.push({
    id: 'e-root-objeto',
    fromId: 'root',
    toId: 'triage-objeto',
    from: rootPos,
    to: objetoPos,
    colorHex: '#38BDF8',
    isPrimarySpine: true,
    isLit: true,
  });

  const triggersPos: Vec3Tuple = { x: -0.2, y: 6.1, z: -2.8 };
  nodes.push({
    id: 'triage-triggers',
    kind: 'triage_triggers',
    parentId: 'root',
    position: triggersPos,
    shortLabel: hasTriggers
      ? truncateText(activeTriggers.join(' · ').toUpperCase(), 22)
      : 'SEM GATILHOS EXTRAS',
    title: hasTriggers
      ? `Gatilhos Ativos: ${activeTriggers.join(', ')}`
      : 'Nenhum gatilho condicional ativado',
    subtitle: hasTriggers
      ? 'Sub-galhos adicionais habilitados na constelação'
      : 'Núcleo comum e módulo do objeto',
    colorHex: hasTriggers ? '#F59E0B' : '#64748B',
    emissiveHex: hasTriggers ? '#D97706' : '#334155',
    isLit: hasTriggers,
  });
  edges.push({
    id: 'e-root-triggers',
    fromId: 'root',
    toId: 'triage-triggers',
    from: rootPos,
    to: triggersPos,
    colorHex: hasTriggers ? '#F59E0B' : '#475569',
    isPrimarySpine: hasTriggers,
    isLit: hasTriggers,
  });

  // 3 Organic Celestial Arms (Angles in XZ plane radiating outward)
  // Gate 1: Front-Left sweeping arc (~160 deg -> curving gently)
  // Gate 2: Back-Center rising celestial spine (~-88 deg)
  // Gate 3: Front-Right sweeping arc (~20 deg)
  const armConfigs: Record<
    GateNumber,
    {
      baseAngle: number;
      curveSign: number;
      elevationSlope: number;
      triageAnchorId: string;
      triageAnchorPos: Vec3Tuple;
    }
  > = {
    1: {
      baseAngle: Math.PI * 0.92,
      curveSign: -1,
      elevationSlope: 0.14,
      triageAnchorId: 'triage-objeto',
      triageAnchorPos: objetoPos,
    },
    2: {
      baseAngle: -Math.PI * 0.5,
      curveSign: 1,
      elevationSlope: 0.34,
      triageAnchorId: hasTriggers ? 'triage-triggers' : 'root',
      triageAnchorPos: hasTriggers ? triggersPos : rootPos,
    },
    3: {
      baseAngle: Math.PI * 0.08,
      curveSign: 1,
      elevationSlope: 0.16,
      triageAnchorId: 'triage-rito',
      triageAnchorPos: ritoPos,
    },
  };

  const gateCameraMap: Record<GateNumber, { position: Vec3Tuple; target: Vec3Tuple }> = {
    1: { position: { x: -12, y: 12, z: 14 }, target: { x: -9, y: 3.6, z: 2 } },
    2: { position: { x: 2, y: 14.5, z: 4 }, target: { x: 0, y: 5.5, z: -9.5 } },
    3: { position: { x: 12, y: 12, z: 14 }, target: { x: 9, y: 3.6, z: 2 } },
  };

  for (const g of [1, 2, 3] as GateNumber[]) {
    const gm = summary.gates[g];
    const cfg = armConfigs[g];
    const gColor = getGateColors(
      gm.isBadgeUnlocked,
      gm.criticalBlocked,
      gm.naoCount,
      gm.epCount,
      gm.answered
    );

    const gateRadius = 4.6;
    const gatePos: Vec3Tuple = {
      x: Math.cos(cfg.baseAngle) * gateRadius,
      y: 3.4 + cfg.elevationSlope * 2.2,
      z: Math.sin(cfg.baseAngle) * gateRadius,
    };
    const gateId = `gate-${g}`;
    const gateLit = gm.answered > 0;

    nodes.push({
      id: gateId,
      kind: 'gate',
      parentId: cfg.triageAnchorId,
      position: gatePos,
      shortLabel: getShortGateName(g, triage.rito),
      title: gm.label,
      subtitle: `${gm.answered}/${gm.total} pontos acesos · ${
        gm.isBadgeUnlocked ? gm.badgeName : `${gm.naoCount + gm.epCount} pendência(s)`
      }`,
      colorHex: gColor.main,
      emissiveHex: gColor.emissive,
      isLit: gateLit,
      gate: g,
      badgeUnlocked: gm.isBadgeUnlocked,
      progressText: `${gm.answered}/${gm.total}`,
    });

    edges.push({
      id: `e-arm-gate-${g}`,
      fromId: cfg.triageAnchorId,
      toId: gateId,
      from: cfg.triageAnchorPos,
      to: gatePos,
      colorHex: gColor.main,
      isPrimarySpine: true,
      isLit: gateLit,
    });

    // Chain items sequentially along the constellation arm, with sub-twigs for conditional/object-specific items
    const gateItems = activeItems.filter((it) => it.gate === g);
    let mainSpineIdx = 0;
    let prevSpineId = gateId;
    let prevSpinePos = gatePos;

    let sumX = gatePos.x;
    let sumY = gatePos.y;
    let sumZ = gatePos.z;

    gateItems.forEach((item, idx) => {
      const resp: ItemResponse = responses[item.id] ?? {
        status: null,
        docRef: '',
        observation: '',
      };
      const stVis = getStatusVisual(resp.status);
      const isLit = resp.status !== null;
      const isBranchOff = item.gatilhos.length > 0 || item.objetos !== 'todos';

      let itemPos: Vec3Tuple;
      let parentId: string;
      let parentPos: Vec3Tuple;

      if (isBranchOff && mainSpineIdx > 0) {
        // Sprout a delicate stellar twig laterally off the current spine star
        const twigAngle =
          cfg.baseAngle + cfg.curveSign * (0.48 + (idx % 2 === 0 ? 0.16 : -0.82));
        const twigDist = 2.65;
        const twigElev = (idx % 2 === 0 ? 1 : -1) * 1.15;
        itemPos = {
          x: prevSpinePos.x + Math.cos(twigAngle) * twigDist,
          y: Math.max(1.3, prevSpinePos.y + twigElev),
          z: prevSpinePos.z + Math.sin(twigAngle) * twigDist,
        };
        parentId = prevSpineId;
        parentPos = prevSpinePos;
      } else {
        // Advance along the main constellation branch with organic zodiacal zig-zag
        mainSpineIdx += 1;
        const stepRadius = gateRadius + mainSpineIdx * 2.15;
        const curveOffset = cfg.curveSign * Math.sin(mainSpineIdx * 0.55) * 0.24;
        const angle = cfg.baseAngle + curveOffset + cfg.curveSign * mainSpineIdx * 0.045;
        const zigY = Math.sin(mainSpineIdx * 1.35 + g) * 0.95;

        itemPos = {
          x: Math.cos(angle) * stepRadius,
          y: Math.max(1.25, 3.0 + mainSpineIdx * cfg.elevationSlope + zigY),
          z: Math.sin(angle) * stepRadius,
        };
        parentId = prevSpineId;
        parentPos = prevSpinePos;
        prevSpineId = item.id;
        prevSpinePos = itemPos;
      }

      sumX += itemPos.x;
      sumY += itemPos.y;
      sumZ += itemPos.z;

      const statusCode = resp.status ?? 'PEND';

      nodes.push({
        id: item.id,
        kind: 'item',
        parentId,
        position: itemPos,
        shortLabel: `${String(idx + 1).padStart(2, '0')} · ${statusCode}`,
        title: item.title,
        subtitle: item.section,
        colorHex: stVis.main,
        emissiveHex: stVis.emissive,
        isCritical: item.priority === 'CRITICO',
        isTrap: item.isTrap,
        isLit,
        isBranchOff,
        status: resp.status,
        gate: g,
        item,
        response: resp,
      });

      edges.push({
        id: `e-const-${parentId}-${item.id}`,
        fromId: parentId,
        toId: item.id,
        from: parentPos,
        to: itemPos,
        colorHex: isLit ? stVis.main : '#475569',
        isLit,
        isSequential: true,
      });
    });

    const count = gateItems.length + 1;
    const cx = sumX / count;
    const cy = sumY / count;
    const cz = sumZ / count;
    gateCameraMap[g] = {
      position: {
        x: cx * 1.15 + (g === 2 ? 0 : g === 1 ? -2.5 : 2.5),
        y: cy + 9.5,
        z: cz + 13.5,
      },
      target: { x: cx, y: cy, z: cz },
    };
  }

  const nodeMap: Record<string, TreeNodeData> = {};
  for (const n of nodes) nodeMap[n.id] = n;

  return {
    layoutMode: 'constellation',
    nodes,
    edges,
    nodeMap,
    orbitRings: [],
    cameraOverview: {
      position: { x: 0, y: 18.5, z: 25.5 },
      target: { x: 0, y: 3.4, z: -1.8 },
    },
    gateCameraMap,
  };
}

/**
 * MODE 2: ORGANIC BOTANICAL TREE ("Árvore")
 * Grows organically upward from the ground (y = 0):
 * - Trunk & Root Heart (Root Node) at (0, 2.8, 0)
 * - Triage Primary Fork (y = 5.2): Chosen Rito, Chosen Object, Active Triggers (+ pruned dry twig for discarded Rito)
 * - 3 Major Spreading Limbs (Gates 1, 2, 3) forming a lush 3D canopy arch
 * - Graceful drooping secondary branches holding hanging 3D Fruits (Checklist Items) around each Gate limb
 */
function buildHierarchicalTreeGraph(
  metadata: ProcessMetadata,
  triage: TriageConfig,
  activeItems: ChecklistItem[],
  responses: Record<string, ItemResponse>,
  summary: ShieldSummary
): ProcessTreeGraph {
  const nodes: TreeNodeData[] = [];
  const edges: TreeEdgeData[] = [];
  const stageColor = getStageColors(summary.stageId);
  const activeTriggerLabels = getActiveTriggers(triage);
  const hasTriggers = activeTriggerLabels.length > 0;

  // Heart of the Trunk (Root Node) rising from grounded roots at y = 0
  const rootPos: Vec3Tuple = { x: 0, y: 3.0, z: 0 };
  nodes.push({
    id: 'root',
    kind: 'root',
    parentId: null,
    position: rootPos,
    shortLabel: `BLINDAGEM ${summary.score}%`,
    title: metadata.numeroProcesso.trim() || 'Processo Administrativo (TJCE)',
    subtitle: `${summary.stageLabel} · ${summary.answeredCount}/${summary.totalActive} frutos conferidos`,
    colorHex: stageColor.main,
    emissiveHex: stageColor.emissive,
    isLit: true,
    progressText: `${summary.score}%`,
  });

  // Level 1: Primary Fork Boughs (Triage Path)
  const chosenRitoLabel = triage.rito === 'licitacao' ? 'LICITAÇÃO' : 'INEXIGIBILIDADE';
  const discardedRitoLabel = triage.rito === 'licitacao' ? 'INEXIGIBILIDADE' : 'LICITAÇÃO';

  const ritoPos: Vec3Tuple = { x: 4.3, y: 5.8, z: 0.9 };
  nodes.push({
    id: 'triage-rito',
    kind: 'triage_rito',
    parentId: 'root',
    position: ritoPos,
    shortLabel: `RITO: ${chosenRitoLabel}`,
    title: RITO_LABELS[triage.rito],
    subtitle: 'Galho principal do rito ativo na triagem',
    colorHex: '#3B82F6',
    emissiveHex: '#2563EB',
    isLit: true,
  });
  edges.push({
    id: 'e-root-rito',
    fromId: 'root',
    toId: 'triage-rito',
    from: rootPos,
    to: ritoPos,
    colorHex: '#3B82F6',
    isPrimarySpine: true,
    isLit: true,
  });

  // Pruned / dormant dry bough showing the non-chosen Rito
  const discardedPos: Vec3Tuple = { x: -7.2, y: 4.5, z: -4.2 };
  nodes.push({
    id: 'triage-discarded',
    kind: 'triage_discarded',
    parentId: 'root',
    position: discardedPos,
    shortLabel: `${discardedRitoLabel} (PODADO)`,
    title: `Rito não selecionado: ${
      triage.rito === 'licitacao'
        ? RITO_LABELS.inexigibilidade
        : RITO_LABELS.licitacao
    }`,
    subtitle: `${summary.totalHidden} itens irrelevantes podados automaticamente pela triagem`,
    colorHex: STATUS_COLORS.discarded.main,
    emissiveHex: STATUS_COLORS.discarded.emissive,
    isDiscarded: true,
    isLit: false,
  });
  edges.push({
    id: 'e-root-discarded',
    fromId: 'root',
    toId: 'triage-discarded',
    from: rootPos,
    to: discardedPos,
    colorHex: '#475569',
    isDiscarded: true,
    isLit: false,
  });

  const objetoPos: Vec3Tuple = { x: -4.3, y: 5.8, z: 0.9 };
  nodes.push({
    id: 'triage-objeto',
    kind: 'triage_objeto',
    parentId: 'root',
    position: objetoPos,
    shortLabel: truncateText(OBJETO_LABELS[triage.objeto].toUpperCase(), 20),
    title: `Objeto: ${OBJETO_LABELS[triage.objeto]}`,
    subtitle: 'Ramo botânico calibrado para esta natureza de objeto',
    colorHex: '#38BDF8',
    emissiveHex: '#0284C7',
    isLit: true,
  });
  edges.push({
    id: 'e-root-objeto',
    fromId: 'root',
    toId: 'triage-objeto',
    from: rootPos,
    to: objetoPos,
    colorHex: '#38BDF8',
    isPrimarySpine: true,
    isLit: true,
  });

  const triggersPos: Vec3Tuple = { x: 0.0, y: 7.0, z: -1.8 };
  nodes.push({
    id: 'triage-triggers',
    kind: 'triage_triggers',
    parentId: 'root',
    position: triggersPos,
    shortLabel: hasTriggers
      ? truncateText(activeTriggerLabels.join(' · ').toUpperCase(), 22)
      : 'SEM GATILHOS EXTRAS',
    title: hasTriggers
      ? `Gatilhos Ativos: ${activeTriggerLabels.join(', ')}`
      : 'Nenhum gatilho condicional ativado',
    subtitle: hasTriggers
      ? 'Brotos normativos adicionais enxertados na copa'
      : 'Apenas núcleo comum e módulo do objeto aplicados',
    colorHex: hasTriggers ? '#F59E0B' : '#64748B',
    emissiveHex: hasTriggers ? '#D97706' : '#334155',
    isLit: hasTriggers,
  });
  edges.push({
    id: 'e-root-triggers',
    fromId: 'root',
    toId: 'triage-triggers',
    from: rootPos,
    to: triggersPos,
    colorHex: hasTriggers ? '#F59E0B' : '#475569',
    isPrimarySpine: hasTriggers,
    isLit: hasTriggers,
  });

  // Level 2: 3 Major Canopy Limbs (Gates 1, 2, 3) widely separated so fruit crowns never collide
  const gateLimbs: Record<
    GateNumber,
    {
      pos: Vec3Tuple;
      parentId: string;
      parentPos: Vec3Tuple;
      fanCenterAngle: number;
      fanSpread: number;
    }
  > = {
    1: {
      pos: { x: -11.4, y: 8.8, z: 1.5 },
      parentId: 'triage-objeto',
      parentPos: objetoPos,
      fanCenterAngle: Math.PI * 0.96,
      fanSpread: Math.PI * 1.18,
    },
    2: {
      pos: { x: 0.0, y: 12.6, z: -3.2 },
      parentId: hasTriggers ? 'triage-triggers' : 'triage-objeto',
      parentPos: hasTriggers ? triggersPos : objetoPos,
      fanCenterAngle: -Math.PI * 0.5,
      fanSpread: Math.PI * 1.28,
    },
    3: {
      pos: { x: 11.4, y: 8.8, z: 1.5 },
      parentId: 'triage-rito',
      parentPos: ritoPos,
      fanCenterAngle: Math.PI * 0.04,
      fanSpread: Math.PI * 1.18,
    },
  };

  const gateCameraMap: Record<GateNumber, { position: Vec3Tuple; target: Vec3Tuple }> = {
    1: { position: { x: -14.5, y: 11.5, z: 18.5 }, target: { x: -11.8, y: 9.0, z: 1.5 } },
    2: { position: { x: 0.0, y: 16.5, z: 16.5 }, target: { x: 0.0, y: 13.6, z: -3.4 } },
    3: { position: { x: 14.5, y: 11.5, z: 18.5 }, target: { x: 11.8, y: 9.0, z: 1.5 } },
  };

  for (const g of [1, 2, 3] as GateNumber[]) {
    const gm = summary.gates[g];
    const limb = gateLimbs[g];
    const gColor = getGateColors(
      gm.isBadgeUnlocked,
      gm.criticalBlocked,
      gm.naoCount,
      gm.epCount,
      gm.answered
    );
    const gateId = `gate-${g}`;

    nodes.push({
      id: gateId,
      kind: 'gate',
      parentId: limb.parentId,
      position: limb.pos,
      shortLabel: getShortGateName(g, triage.rito),
      title: gm.label,
      subtitle: `${gm.answered}/${gm.total} frutos conferidos · ${
        gm.isBadgeUnlocked ? gm.badgeName : `${gm.naoCount + gm.epCount} pendência(s) N/EP`
      }`,
      colorHex: gColor.main,
      emissiveHex: gColor.emissive,
      isLit: gm.answered > 0,
      gate: g,
      badgeUnlocked: gm.isBadgeUnlocked,
      progressText: `${gm.answered}/${gm.total}`,
    });

    edges.push({
      id: `e-triage-gate-${g}`,
      fromId: limb.parentId,
      toId: gateId,
      from: limb.parentPos,
      to: limb.pos,
      colorHex: gColor.main,
      isPrimarySpine: true,
      isLit: gm.answered > 0,
    });

    // Level 3: Hanging Fruits split into two generously spaced, staggered concentric arcs
    const gateItems = activeItems.filter((item) => item.gate === g);
    const outerCount = Math.ceil(gateItems.length / 2);
    const innerCount = Math.floor(gateItems.length / 2);

    gateItems.forEach((item, idx) => {
      const resp: ItemResponse = responses[item.id] ?? {
        status: null,
        docRef: '',
        observation: '',
      };
      const stVis = getStatusVisual(resp.status);

      const isOuter = idx % 2 === 0;
      const tierIdx = Math.floor(idx / 2);
      const tierTotal = isOuter ? outerCount : innerCount;

      // Evenly spread items within their own tier and stagger inner tier between outer fruits
      const t =
        tierTotal <= 1
          ? 0.5
          : isOuter
          ? tierIdx / (tierTotal - 1)
          : (tierIdx + 0.5) / tierTotal;

      const spreadScale = isOuter ? 1.0 : 0.86;
      const angle = limb.fanCenterAngle + (t - 0.5) * limb.fanSpread * spreadScale;

      const horizontalReach = isOuter
        ? Math.min(7.4, Math.max(5.8, outerCount * 1.12))
        : Math.min(4.7, Math.max(3.6, innerCount * 0.92));

      const verticalDelta =
        g === 2
          ? isOuter
            ? 0.8 + Math.sin(t * Math.PI) * 1.05
            : 3.4 + Math.sin(t * Math.PI) * 1.0
          : isOuter
          ? -1.45 + Math.sin(t * Math.PI) * 1.15
          : 2.25 + Math.sin(t * Math.PI) * 1.1;

      const depthWave = Math.cos(idx * 1.55 + g) * 0.75;
      const itemPos: Vec3Tuple = {
        x: limb.pos.x + Math.cos(angle) * horizontalReach,
        y: Math.max(3.8, limb.pos.y + verticalDelta),
        z: limb.pos.z + Math.sin(angle) * horizontalReach * 0.86 + depthWave,
      };
      const statusCode = resp.status ?? 'PEND';

      nodes.push({
        id: item.id,
        kind: 'item',
        parentId: gateId,
        position: itemPos,
        shortLabel: `${String(idx + 1).padStart(2, '0')} · ${statusCode}`,
        title: item.title,
        subtitle: item.section,
        colorHex: stVis.main,
        emissiveHex: stVis.emissive,
        isCritical: item.priority === 'CRITICO',
        isTrap: item.isTrap,
        isLit: resp.status !== null,
        status: resp.status,
        gate: g,
        item,
        response: resp,
      });

      edges.push({
        id: `e-${gateId}-${item.id}`,
        fromId: gateId,
        toId: item.id,
        from: limb.pos,
        to: itemPos,
        colorHex: stVis.main,
        isLit: resp.status !== null,
      });
    });
  }

  const nodeMap: Record<string, TreeNodeData> = {};
  for (const n of nodes) nodeMap[n.id] = n;

  return {
    layoutMode: 'tree',
    nodes,
    edges,
    nodeMap,
    orbitRings: [],
    cameraOverview: {
      position: { x: 0, y: 12.2, z: 36.8 },
      target: { x: 0, y: 8.8, z: 0.0 },
    },
    gateCameraMap,
  };
}

/**
 * MODE 3: CONCENTRIC ORBITAL RINGS ("Órbita")
 * Central Process Core with 3 tilted concentric orbital tracks (Portão 1 inner -> Portão 2 mid -> Portão 3 outer).
 */
function buildOrbitGraph(
  metadata: ProcessMetadata,
  triage: TriageConfig,
  activeItems: ChecklistItem[],
  responses: Record<string, ItemResponse>,
  summary: ShieldSummary
): ProcessTreeGraph {
  const nodes: TreeNodeData[] = [];
  const edges: TreeEdgeData[] = [];
  const orbitRings: OrbitRingSpec[] = [];
  const stageColor = getStageColors(summary.stageId);
  const activeTriggers = getActiveTriggers(triage);
  const hasTriggers = activeTriggers.length > 0;

  const rootPos: Vec3Tuple = { x: 0, y: 4.0, z: 0 };
  nodes.push({
    id: 'root',
    kind: 'root',
    parentId: null,
    position: rootPos,
    shortLabel: `BLINDAGEM ${summary.score}%`,
    title: metadata.numeroProcesso.trim() || 'Processo Administrativo (TJCE)',
    subtitle: `${summary.stageLabel} · ${summary.answeredCount}/${summary.totalActive} pontos ativos`,
    colorHex: stageColor.main,
    emissiveHex: stageColor.emissive,
    isLit: true,
    progressText: `${summary.score}%`,
  });

  // Compact triage crown directly above core
  const chosenRitoLabel = triage.rito === 'licitacao' ? 'LICITAÇÃO' : 'INEXIGIBILIDADE';
  const ritoPos: Vec3Tuple = { x: -2.6, y: 6.4, z: -1.2 };
  const objetoPos: Vec3Tuple = { x: 2.6, y: 6.4, z: -1.2 };
  const triggersPos: Vec3Tuple = { x: 0, y: 7.2, z: -2.8 };

  nodes.push({
    id: 'triage-rito',
    kind: 'triage_rito',
    parentId: 'root',
    position: ritoPos,
    shortLabel: `RITO: ${chosenRitoLabel}`,
    title: RITO_LABELS[triage.rito],
    subtitle: 'Rito selecionado na triagem',
    colorHex: '#3B82F6',
    emissiveHex: '#2563EB',
    isLit: true,
  });
  edges.push({
    id: 'e-orb-rito',
    fromId: 'root',
    toId: 'triage-rito',
    from: rootPos,
    to: ritoPos,
    colorHex: '#3B82F6',
    isPrimarySpine: true,
    isLit: true,
  });

  nodes.push({
    id: 'triage-objeto',
    kind: 'triage_objeto',
    parentId: 'root',
    position: objetoPos,
    shortLabel: truncateText(OBJETO_LABELS[triage.objeto].toUpperCase(), 20),
    title: `Objeto: ${OBJETO_LABELS[triage.objeto]}`,
    subtitle: 'Módulo de objeto carregado',
    colorHex: '#38BDF8',
    emissiveHex: '#0284C7',
    isLit: true,
  });
  edges.push({
    id: 'e-orb-objeto',
    fromId: 'root',
    toId: 'triage-objeto',
    from: rootPos,
    to: objetoPos,
    colorHex: '#38BDF8',
    isPrimarySpine: true,
    isLit: true,
  });

  nodes.push({
    id: 'triage-triggers',
    kind: 'triage_triggers',
    parentId: 'root',
    position: triggersPos,
    shortLabel: hasTriggers
      ? truncateText(activeTriggers.join(' · ').toUpperCase(), 22)
      : 'SEM GATILHOS EXTRAS',
    title: hasTriggers
      ? `Gatilhos Ativos: ${activeTriggers.join(', ')}`
      : 'Nenhum gatilho condicional',
    subtitle: hasTriggers ? 'Regras adicionais ativas' : 'Núcleo padrão',
    colorHex: hasTriggers ? '#F59E0B' : '#64748B',
    emissiveHex: hasTriggers ? '#D97706' : '#334155',
    isLit: hasTriggers,
  });
  edges.push({
    id: 'e-orb-triggers',
    fromId: 'root',
    toId: 'triage-triggers',
    from: rootPos,
    to: triggersPos,
    colorHex: hasTriggers ? '#F59E0B' : '#475569',
    isPrimarySpine: hasTriggers,
    isLit: hasTriggers,
  });

  const ringSpecs: Record<
    GateNumber,
    { radius: number; centerY: number; tiltX: number; tiltZ: number; startAngle: number }
  > = {
    1: { radius: 6.0, centerY: 3.3, tiltX: 0.12, tiltZ: -0.06, startAngle: Math.PI * 0.72 },
    2: { radius: 9.8, centerY: 2.8, tiltX: -0.09, tiltZ: 0.08, startAngle: -Math.PI * 0.5 },
    3: { radius: 13.6, centerY: 2.3, tiltX: 0.08, tiltZ: 0.06, startAngle: Math.PI * 0.18 },
  };

  const pointOnTiltedOrbit = (
    radius: number,
    centerY: number,
    tiltX: number,
    tiltZ: number,
    angle: number
  ): Vec3Tuple => {
    const lx = Math.cos(angle) * radius;
    const lz = Math.sin(angle) * radius;
    // Apply gentle tilt to Y based on X/Z offsets
    const ly = centerY + lz * Math.sin(tiltX) - lx * Math.sin(tiltZ);
    return { x: lx, y: Math.max(1.0, ly), z: lz };
  };

  const gateCameraMap: Record<GateNumber, { position: Vec3Tuple; target: Vec3Tuple }> = {
    1: { position: { x: 0, y: 12, z: 14 }, target: { x: 0, y: 3.3, z: 0 } },
    2: { position: { x: 0, y: 15.5, z: 20 }, target: { x: 0, y: 2.8, z: 0 } },
    3: { position: { x: 0, y: 19, z: 26 }, target: { x: 0, y: 2.3, z: 0 } },
  };

  for (const g of [1, 2, 3] as GateNumber[]) {
    const gm = summary.gates[g];
    const spec = ringSpecs[g];
    const gColor = getGateColors(
      gm.isBadgeUnlocked,
      gm.criticalBlocked,
      gm.naoCount,
      gm.epCount,
      gm.answered
    );

    orbitRings.push({
      gate: g,
      radius: spec.radius,
      centerY: spec.centerY,
      tiltX: spec.tiltX,
      tiltZ: spec.tiltZ,
      colorHex: gColor.main,
    });

    const gatePos = pointOnTiltedOrbit(
      spec.radius,
      spec.centerY,
      spec.tiltX,
      spec.tiltZ,
      spec.startAngle
    );
    const gateId = `gate-${g}`;
    const gateLit = gm.answered > 0;

    nodes.push({
      id: gateId,
      kind: 'gate',
      parentId: 'root',
      position: gatePos,
      shortLabel: getShortGateName(g, triage.rito),
      title: gm.label,
      subtitle: `${gm.answered}/${gm.total} pontos acesos na órbita`,
      colorHex: gColor.main,
      emissiveHex: gColor.emissive,
      isLit: gateLit,
      gate: g,
      badgeUnlocked: gm.isBadgeUnlocked,
      progressText: `${gm.answered}/${gm.total}`,
    });

    edges.push({
      id: `e-orb-root-gate-${g}`,
      fromId: 'root',
      toId: gateId,
      from: rootPos,
      to: gatePos,
      colorHex: gColor.main,
      isPrimarySpine: true,
      isLit: gateLit,
    });

    const gateItems = activeItems.filter((it) => it.gate === g);
    const arcSpan = Math.PI * 1.65;
    let prevId = gateId;
    let prevPos = gatePos;

    gateItems.forEach((item, idx) => {
      const resp: ItemResponse = responses[item.id] ?? {
        status: null,
        docRef: '',
        observation: '',
      };
      const stVis = getStatusVisual(resp.status);
      const isLit = resp.status !== null;

      const frac = (idx + 1) / (gateItems.length + 1);
      const angle = spec.startAngle + frac * arcSpan;
      const itemPos = pointOnTiltedOrbit(
        spec.radius,
        spec.centerY,
        spec.tiltX,
        spec.tiltZ,
        angle
      );

      nodes.push({
        id: item.id,
        kind: 'item',
        parentId: prevId,
        position: itemPos,
        shortLabel: `${String(idx + 1).padStart(2, '0')} · ${resp.status ?? 'PEND'}`,
        title: item.title,
        subtitle: item.section,
        colorHex: stVis.main,
        emissiveHex: stVis.emissive,
        isCritical: item.priority === 'CRITICO',
        isTrap: item.isTrap,
        isLit,
        status: resp.status,
        gate: g,
        item,
        response: resp,
      });

      edges.push({
        id: `e-orb-${prevId}-${item.id}`,
        fromId: prevId,
        toId: item.id,
        from: prevPos,
        to: itemPos,
        colorHex: isLit ? stVis.main : '#475569',
        isLit,
        isSequential: true,
      });

      prevId = item.id;
      prevPos = itemPos;
    });
  }

  const nodeMap: Record<string, TreeNodeData> = {};
  for (const n of nodes) nodeMap[n.id] = n;

  return {
    layoutMode: 'orbit',
    nodes,
    edges,
    nodeMap,
    orbitRings,
    cameraOverview: {
      position: { x: 0, y: 21.5, z: 26.5 },
      target: { x: 0, y: 2.8, z: 0 },
    },
    gateCameraMap,
  };
}

export function buildProcessTreeGraph(
  metadata: ProcessMetadata,
  triage: TriageConfig,
  activeItems: ChecklistItem[],
  responses: Record<string, ItemResponse>,
  summary: ShieldSummary,
  layoutMode: TreeLayoutMode = 'constellation'
): ProcessTreeGraph {
  if (layoutMode === 'tree') {
    return buildHierarchicalTreeGraph(metadata, triage, activeItems, responses, summary);
  }
  if (layoutMode === 'orbit') {
    return buildOrbitGraph(metadata, triage, activeItems, responses, summary);
  }
  return buildConstellationGraph(metadata, triage, activeItems, responses, summary);
}

export function getAncestorIds(
  nodeId: string,
  nodeMap: Record<string, TreeNodeData>
): Set<string> {
  const ancestors = new Set<string>();
  let curr: TreeNodeData | undefined = nodeMap[nodeId];
  let safety = 0;
  while (curr && safety < 50) {
    ancestors.add(curr.id);
    curr = curr.parentId ? nodeMap[curr.parentId] : undefined;
    safety += 1;
  }
  return ancestors;
}

export function matchesTreeFilter(
  node: TreeNodeData,
  filter: TreeFilterMode
): boolean {
  if (filter === 'todos') return true;
  if (node.kind !== 'item') return false;
  if (filter === 'atendidos') return node.status === 'S';
  if (filter === 'pendencias') return node.status === 'N' || node.status === 'EP';
  if (filter === 'criticos') return Boolean(node.isCritical);
  if (filter === 'pegadinhas') return Boolean(node.isTrap);
  return true;
}
