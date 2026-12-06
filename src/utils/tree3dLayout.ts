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
}

export interface ProcessTreeGraph {
  nodes: TreeNodeData[];
  edges: TreeEdgeData[];
  nodeMap: Record<string, TreeNodeData>;
  bounds: {
    centerX: number;
    centerY: number;
    centerZ: number;
  };
}

export const STATUS_COLORS = {
  S: { main: '#22C55E', emissive: '#16A34A', label: 'Atendido (Sim)' },
  N: { main: '#EF4444', emissive: '#DC2626', label: 'Não Atendido' },
  EP: { main: '#F59E0B', emissive: '#D97706', label: 'Em Parte' },
  NA: { main: '#64748B', emissive: '#475569', label: 'Não se Aplica' },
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

/**
 * Builds a clean, elevated architectural 3D tree layout (grounded above y = 0):
 * - Level 0 (Back-Top, z = -10.5, y = 7.2): Process Root
 * - Level 1 (Triage Path, z = -6.0, y = 5.0): Chosen Rito (center-left), Chosen Object (center), Active Triggers (center-right) + Ghosted Non-Chosen Rito off to the far left to visually illustrate the path bifurcation
 * - Level 2 (3 Gates, z = -1.2, y = 3.0): Gate 1 (x = -9.6), Gate 2 (x = 0), Gate 3 (x = +9.6)
 * - Level 3 (Checklist Leaf Nodes, z = +2.2 to +10.2, y = 1.0): 2-column stepped amphitheater matrix under each Gate
 */
export function buildProcessTreeGraph(
  metadata: ProcessMetadata,
  triage: TriageConfig,
  activeItems: ChecklistItem[],
  responses: Record<string, ItemResponse>,
  summary: ShieldSummary
): ProcessTreeGraph {
  const nodes: TreeNodeData[] = [];
  const edges: TreeEdgeData[] = [];

  const stageColor = getStageColors(summary.stageId);

  // Level 0: Root Node
  const rootPos: Vec3Tuple = { x: 0, y: 7.4, z: -10.2 };
  const rootNode: TreeNodeData = {
    id: 'root',
    kind: 'root',
    parentId: null,
    position: rootPos,
    shortLabel: `BLINDAGEM ${summary.score}%`,
    title: metadata.numeroProcesso.trim() || 'Processo Administrativo (TJCE)',
    subtitle: `${summary.stageLabel} · ${summary.answeredCount}/${summary.totalActive} itens conferidos`,
    colorHex: stageColor.main,
    emissiveHex: stageColor.emissive,
    progressText: `${summary.score}%`,
  };
  nodes.push(rootNode);

  // Level 1: Triage Bifurcation (Path Followed vs. Discarded Rito)
  const chosenRitoLabel = triage.rito === 'licitacao' ? 'LICITAÇÃO' : 'INEXIGIBILIDADE';
  const discardedRitoLabel = triage.rito === 'licitacao' ? 'INEXIGIBILIDADE' : 'LICITAÇÃO';

  const ritoPos: Vec3Tuple = { x: -4.8, y: 5.1, z: -5.8 };
  const ritoNode: TreeNodeData = {
    id: 'triage-rito',
    kind: 'triage_rito',
    parentId: 'root',
    position: ritoPos,
    shortLabel: `RITO: ${chosenRitoLabel}`,
    title: RITO_LABELS[triage.rito],
    subtitle: 'Caminho procedimental ativo na triagem',
    colorHex: '#3B82F6',
    emissiveHex: '#2563EB',
  };
  nodes.push(ritoNode);
  edges.push({
    id: 'e-root-rito',
    fromId: 'root',
    toId: 'triage-rito',
    from: rootPos,
    to: ritoPos,
    colorHex: '#3B82F6',
    isPrimarySpine: true,
  });

  // Ghosted discarded rito branch showing which path was NOT taken
  const discardedPos: Vec3Tuple = { x: -11.4, y: 4.6, z: -6.4 };
  const discardedNode: TreeNodeData = {
    id: 'triage-discarded',
    kind: 'triage_discarded',
    parentId: 'root',
    position: discardedPos,
    shortLabel: `${discardedRitoLabel} (OCULTA)`,
    title: `Rito não selecionado: ${
      triage.rito === 'licitacao'
        ? RITO_LABELS.inexigibilidade
        : RITO_LABELS.licitacao
    }`,
    subtitle: `${summary.totalHidden} itens irrelevantes ocultados automaticamente pela triagem`,
    colorHex: STATUS_COLORS.discarded.main,
    emissiveHex: STATUS_COLORS.discarded.emissive,
    isDiscarded: true,
  };
  nodes.push(discardedNode);
  edges.push({
    id: 'e-root-discarded',
    fromId: 'root',
    toId: 'triage-discarded',
    from: rootPos,
    to: discardedPos,
    colorHex: '#475569',
    isDiscarded: true,
  });

  // Objeto node
  const objetoPos: Vec3Tuple = { x: 0.4, y: 5.1, z: -5.8 };
  const objetoNode: TreeNodeData = {
    id: 'triage-objeto',
    kind: 'triage_objeto',
    parentId: 'root',
    position: objetoPos,
    shortLabel: truncateText(OBJETO_LABELS[triage.objeto].toUpperCase(), 20),
    title: `Objeto: ${OBJETO_LABELS[triage.objeto]}`,
    subtitle: 'Módulo técnico específico carregado no Portão 1',
    colorHex: '#38BDF8',
    emissiveHex: '#0284C7',
  };
  nodes.push(objetoNode);
  edges.push({
    id: 'e-root-objeto',
    fromId: 'root',
    toId: 'triage-objeto',
    from: rootPos,
    to: objetoPos,
    colorHex: '#38BDF8',
    isPrimarySpine: true,
  });

  // Conditional Triggers node
  const activeTriggerLabels = [
    triage.srp ? 'SRP' : null,
    triage.vigenciaMaior12Meses ? 'Vigência > 12m' : null,
    triage.loteMenor80k && triage.rito === 'licitacao' ? 'Lote < R$ 80k' : null,
  ].filter(Boolean) as string[];

  const triggersPos: Vec3Tuple = { x: 5.6, y: 5.1, z: -5.8 };
  const hasTriggers = activeTriggerLabels.length > 0;
  const triggersNode: TreeNodeData = {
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
      ? 'Cláusulas adicionais injetadas nos Portões 1 e 2'
      : 'Apenas núcleo comum e módulo do objeto aplicados',
    colorHex: hasTriggers ? '#F59E0B' : '#64748B',
    emissiveHex: hasTriggers ? '#D97706' : '#334155',
  };
  nodes.push(triggersNode);
  edges.push({
    id: 'e-root-triggers',
    fromId: 'root',
    toId: 'triage-triggers',
    from: rootPos,
    to: triggersPos,
    colorHex: hasTriggers ? '#F59E0B' : '#475569',
    isPrimarySpine: hasTriggers,
  });

  // Level 2: 3 Gate Hubs
  const gateXPositions: Record<GateNumber, number> = {
    1: -9.8,
    2: 0,
    3: 9.8,
  };
  const gateParentMap: Record<GateNumber, { id: string; pos: Vec3Tuple }> = {
    1: { id: 'triage-objeto', pos: objetoPos },
    2: { id: hasTriggers ? 'triage-triggers' : 'triage-objeto', pos: hasTriggers ? triggersPos : objetoPos },
    3: { id: 'triage-rito', pos: ritoPos },
  };

  const gatesOrder: GateNumber[] = [1, 2, 3];

  for (const g of gatesOrder) {
    const gm = summary.gates[g];
    const gColor = getGateColors(
      gm.isBadgeUnlocked,
      gm.criticalBlocked,
      gm.naoCount,
      gm.epCount,
      gm.answered
    );
    const gatePos: Vec3Tuple = { x: gateXPositions[g], y: 3.1, z: -1.0 };
    const gateId = `gate-${g}`;

    const shortGateName =
      g === 1
        ? 'PORTÃO 1 · PLANEJAMENTO'
        : g === 2
        ? 'PORTÃO 2 · EDITAL / CONJUR'
        : triage.rito === 'licitacao'
        ? 'PORTÃO 3 · FASE EXTERNA'
        : 'PORTÃO 3 · INEXIGIBILIDADE';

    nodes.push({
      id: gateId,
      kind: 'gate',
      parentId: gateParentMap[g].id,
      position: gatePos,
      shortLabel: shortGateName,
      title: gm.label,
      subtitle: `${gm.answered}/${gm.total} conferidos · ${
        gm.isBadgeUnlocked ? gm.badgeName : `${gm.naoCount + gm.epCount} pendência(s) N/EP`
      }`,
      colorHex: gColor.main,
      emissiveHex: gColor.emissive,
      gate: g,
      badgeUnlocked: gm.isBadgeUnlocked,
      progressText: `${gm.answered}/${gm.total}`,
    });

    edges.push({
      id: `e-triage-gate-${g}`,
      fromId: gateParentMap[g].id,
      toId: gateId,
      from: gateParentMap[g].pos,
      to: gatePos,
      colorHex: gColor.main,
      isPrimarySpine: true,
    });

    // Level 3: Leaf items under this Gate (2-column stepped grid for zero overlap)
    const gateItems = activeItems.filter((item) => item.gate === g);
    const cols = gateItems.length > 5 ? 2 : 1;
    const colSpacing = 3.6;
    const rowSpacingZ = 2.15;

    gateItems.forEach((item, idx) => {
      const resp: ItemResponse = responses[item.id] ?? {
        status: null,
        docRef: '',
        observation: '',
      };
      const stVis = getStatusVisual(resp.status);

      const col = cols === 1 ? 0 : idx % 2;
      const row = Math.floor(idx / cols);

      const offsetX = cols === 1 ? 0 : (col === 0 ? -colSpacing / 2 : colSpacing / 2);
      const posX = gatePos.x + offsetX;
      const posZ = 2.1 + row * rowSpacingZ;
      // Gentle stepped elevation descending slightly forward for clear amphitheater readability
      const posY = Math.max(0.85, 1.55 - row * 0.12);

      const itemPos: Vec3Tuple = { x: posX, y: posY, z: posZ };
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
        status: resp.status,
        gate: g,
        item,
        response: resp,
      });

      edges.push({
        id: `e-${gateId}-${item.id}`,
        fromId: gateId,
        toId: item.id,
        from: gatePos,
        to: itemPos,
        colorHex: stVis.main,
      });
    });
  }

  const nodeMap: Record<string, TreeNodeData> = {};
  for (const n of nodes) {
    nodeMap[n.id] = n;
  }

  return {
    nodes,
    edges,
    nodeMap,
    bounds: {
      centerX: 0,
      centerY: 2.6,
      centerZ: 0.4,
    },
  };
}

export function getAncestorIds(
  nodeId: string,
  nodeMap: Record<string, TreeNodeData>
): Set<string> {
  const ancestors = new Set<string>();
  let curr: TreeNodeData | undefined = nodeMap[nodeId];
  while (curr) {
    ancestors.add(curr.id);
    curr = curr.parentId ? nodeMap[curr.parentId] : undefined;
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
