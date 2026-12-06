import {
  ChecklistItem,
  DespachoFormat,
  GateMetrics,
  GateNumber,
  GatilhoType,
  ItemResponse,
  ObjetoType,
  PersistedChecklistState,
  ProcessMetadata,
  RitoType,
  ShieldStageId,
  ShieldSummary,
  TriageConfig,
} from '../types/checklist';
import { CHECKLIST_ITEMS } from '../data/checklistItems';

export const STORAGE_KEY = 'tjce_checklist_tatico_14133_v1';
export const SCHEMA_VERSION = 1;

export const RITO_LABELS: Record<RitoType, string> = {
  licitacao: 'Licitação (Pregão / Concorrência)',
  inexigibilidade: 'Contratação Direta (Inexigibilidade)',
};

export const OBJETO_LABELS: Record<ObjetoType, string> = {
  bens: 'Fornecimento (Bens)',
  servicos_comuns: 'Serviços Comuns',
  demo: 'Serviços com DEMO',
  obras: 'Obras e Engenharia',
  tic: 'Soluções de TIC',
};

export const STATUS_LABELS: Record<Exclude<ItemResponse['status'], null>, string> = {
  S: 'Sim (Conforme)',
  N: 'Não (Pendente)',
  EP: 'Em Parte',
  NA: 'Não se Aplica',
};

export const DEFAULT_METADATA: ProcessMetadata = {
  numeroProcesso: '',
  areaDemandante: '',
  objetoResumido: '',
};

export const DEFAULT_TRIAGE: TriageConfig = {
  rito: 'licitacao',
  objeto: 'bens',
  srp: false,
  vigenciaMaior12Meses: false,
  loteMenor80k: false,
};

export function createInitialState(): PersistedChecklistState {
  return {
    version: SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    metadata: { ...DEFAULT_METADATA },
    triage: { ...DEFAULT_TRIAGE },
    responses: {},
    sobrietyMode: false,
  };
}

export function getGateMeta(
  gate: GateNumber,
  rito: RitoType
): { label: string; subtitle: string; badgeName: string } {
  if (gate === 1) {
    return {
      label: 'Portão 1 · Planejamento',
      subtitle: 'DFD, ETP, Mapa de Riscos, Pesquisa de Preços e TR',
      badgeName: 'Planejamento Blindado',
    };
  }
  if (gate === 2) {
    return {
      label: 'Portão 2 · Edital, Minutas e Jurídico',
      subtitle: 'Edital/Contrato/ARP, Orçamento, Autorizações e CONJUR',
      badgeName: 'Escudo Anti-Impugnação',
    };
  }
  return {
    label: 'Portão 3 · Fase Externa / Encerramento',
    subtitle:
      rito === 'licitacao'
        ? 'PNCP, Sessão/BB, Habilitação, Recursos e Adjudicação/Homologação'
        : 'Enquadramento Art. 74, Preço Art. 23 §4º, Habilitação, Autorização e PNCP',
    badgeName: 'Guardião do PNCP',
  };
}

export function isItemActive(item: ChecklistItem, triage: TriageConfig): boolean {
  // 1. Rito match
  if (item.rito !== 'ambos' && item.rito !== triage.rito) {
    return false;
  }

  // 2. Objeto match
  if (item.objetos !== 'todos' && !item.objetos.includes(triage.objeto)) {
    return false;
  }

  // 3. Conditional triggers match (if item declares triggers, at least one must be active)
  if (item.gatilhos.length > 0) {
    const activeTriggers: GatilhoType[] = [];
    if (triage.srp) activeTriggers.push('srp');
    if (triage.vigenciaMaior12Meses) activeTriggers.push('vigenciaMaior12Meses');
    if (triage.loteMenor80k) activeTriggers.push('loteMenor80k');

    const matchesAny = item.gatilhos.some((g) => activeTriggers.includes(g));
    if (!matchesAny) return false;
  }

  return true;
}

export function getActiveChecklistItems(triage: TriageConfig): ChecklistItem[] {
  return CHECKLIST_ITEMS.filter((item) => isItemActive(item, triage));
}

export function computeShieldSummary(
  activeItems: ChecklistItem[],
  responses: Record<string, ItemResponse>,
  rito: RitoType
): ShieldSummary {
  const totalCatalog = CHECKLIST_ITEMS.length;
  const totalActive = activeItems.length;
  const totalHidden = totalCatalog - totalActive;

  let answeredCount = 0;
  let issueCount = 0;
  let criticalBlockedCount = 0;
  let criticalPendingCount = 0;
  let trapCount = 0;

  let weightedEarned = 0;
  let weightedPossible = 0;

  const gateAccumulator: Record<GateNumber, ChecklistItem[]> = {
    1: [],
    2: [],
    3: [],
  };

  for (const item of activeItems) {
    gateAccumulator[item.gate].push(item);
    if (item.isTrap) trapCount += 1;

    const status = responses[item.id]?.status ?? null;
    const weight = item.priority === 'CRITICO' ? 2 : 1;

    if (status !== null) {
      answeredCount += 1;
    }

    if (status === 'N' || status === 'EP') {
      issueCount += 1;
    }

    if (item.priority === 'CRITICO') {
      if (status === null) {
        criticalPendingCount += 1;
      } else if (status === 'N' || status === 'EP') {
        criticalBlockedCount += 1;
      }
    }

    if (status !== 'NA') {
      weightedPossible += weight;
      if (status === 'S') {
        weightedEarned += weight;
      } else if (status === 'EP') {
        weightedEarned += weight * 0.35;
      }
    }
  }

  const rawScore =
    weightedPossible === 0
      ? answeredCount > 0
        ? 100
        : 0
      : Math.round((weightedEarned / weightedPossible) * 100);

  // Build per-gate metrics
  const buildGateMetrics = (gate: GateNumber): GateMetrics => {
    const items = gateAccumulator[gate];
    const meta = getGateMeta(gate, rito);
    let answered = 0;
    let simCount = 0;
    let naCount = 0;
    let naoCount = 0;
    let epCount = 0;
    let criticalPending = 0;
    let criticalBlocked = 0;

    for (const item of items) {
      const status = responses[item.id]?.status ?? null;
      if (status !== null) answered += 1;
      if (status === 'S') simCount += 1;
      if (status === 'NA') naCount += 1;
      if (status === 'N') naoCount += 1;
      if (status === 'EP') epCount += 1;

      if (item.priority === 'CRITICO') {
        if (status === null) criticalPending += 1;
        if (status === 'N' || status === 'EP') criticalBlocked += 1;
      }
    }

    const total = items.length;
    const progressPercent = total === 0 ? 100 : Math.round((answered / total) * 100);
    // Gate badge unlocked when all items in the gate are answered AND there are zero critical blockers (N/EP) and zero unanswered criticals, and at least 1 item exists
    const isBadgeUnlocked =
      total > 0 &&
      answered === total &&
      criticalPending === 0 &&
      criticalBlocked === 0 &&
      naoCount === 0 &&
      epCount === 0;

    return {
      gate,
      label: meta.label,
      subtitle: meta.subtitle,
      badgeName: meta.badgeName,
      total,
      answered,
      simCount,
      naCount,
      naoCount,
      epCount,
      criticalPending,
      criticalBlocked,
      progressPercent,
      isBadgeUnlocked,
    };
  };

  const gates: Record<GateNumber, GateMetrics> = {
    1: buildGateMetrics(1),
    2: buildGateMetrics(2),
    3: buildGateMetrics(3),
  };

  // Cap displayed score at 99% if any critical blocker remains open (cannot show 100% while blocked)
  const hasAnyCriticalOpen = criticalBlockedCount > 0 || criticalPendingCount > 0;
  const score =
    hasAnyCriticalOpen && rawScore >= 100
      ? 99
      : answeredCount === totalActive && issueCount === 0 && totalActive > 0
      ? 100
      : rawScore;

  // Determine evolutionary Shield Stage
  let stageId: ShieldStageId;
  let stageLabel: string;
  let stageDescription: string;

  const p1AndP2Clear =
    gates[1].criticalPending === 0 &&
    gates[1].criticalBlocked === 0 &&
    gates[1].naoCount === 0 &&
    gates[1].epCount === 0 &&
    gates[2].criticalPending === 0 &&
    gates[2].criticalBlocked === 0 &&
    gates[2].naoCount === 0 &&
    gates[2].epCount === 0 &&
    gates[1].answered === gates[1].total &&
    gates[2].answered === gates[2].total;

  if (answeredCount === 0) {
    stageId = 'triagem';
    stageLabel = 'Em Triagem';
    stageDescription =
      'Configure o rito, o objeto e os gatilhos acima e inicie a conferência pelo Portão 1.';
  } else if (
    answeredCount === totalActive &&
    issueCount === 0 &&
    criticalBlockedCount === 0 &&
    criticalPendingCount === 0
  ) {
    stageId = 'blindado';
    stageLabel = 'Processo Blindado';
    stageDescription =
      'Todos os requisitos críticos e padrões aplicáveis foram verificados sem pendências abertas.';
  } else if (p1AndP2Clear) {
    stageId = 'pronto_conjur';
    stageLabel = 'Pronto para CONJUR';
    stageDescription =
      'Portões 1 e 2 integralmente saneados sem bloqueantes. Restam apenas atos do Portão 3.';
  } else if (criticalBlockedCount > 0) {
    stageId = 'risco_alto';
    stageLabel = 'Risco Alto (Bloqueantes Pendentes)';
    stageDescription = `${criticalBlockedCount} ${
      criticalBlockedCount === 1 ? 'item crítico marcado' : 'itens críticos marcados'
    } como Não ou Em Parte — saneamento obrigatório antes de avançar.`;
  } else {
    stageId = 'saneamento';
    stageLabel = 'Em Saneamento';
    stageDescription =
      issueCount > 0
        ? `${issueCount} ${
            issueCount === 1 ? 'apontamento padrão' : 'apontamentos padrão'
          } em ajuste e ${criticalPendingCount} bloqueantes ainda não conferidos.`
        : `${criticalPendingCount} ${
            criticalPendingCount === 1
              ? 'item crítico ainda não conferido'
              : 'itens críticos ainda não conferidos'
          }. Continue a revisão dos portões.`;
  }

  return {
    score,
    stageId,
    stageLabel,
    stageDescription,
    totalActive,
    totalHidden,
    answeredCount,
    issueCount,
    criticalBlockedCount,
    criticalPendingCount,
    trapCount,
    gates,
  };
}

export function generateDespachoText(
  metadata: ProcessMetadata,
  triage: TriageConfig,
  activeItems: ChecklistItem[],
  responses: Record<string, ItemResponse>,
  format: DespachoFormat
): { title: string; isConformityCertificate: boolean; issueCount: number; text: string } {
  const procNum = metadata.numeroProcesso.trim() || '[Informar nº do processo]';
  const area = metadata.areaDemandante.trim() || '[Informar área demandante]';
  const objeto = metadata.objetoResumido.trim() || '[Informar objeto resumido da contratação]';
  const today = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const issueItems = activeItems.filter((item) => {
    const st = responses[item.id]?.status;
    return st === 'N' || st === 'EP';
  });

  const pendingItemsCount = activeItems.filter(
    (item) => (responses[item.id]?.status ?? null) === null
  ).length;

  // Case 1: No N/EP issues -> Short Conformity Certificate
  if (issueItems.length === 0) {
    const activeTriggers = [
      triage.srp ? 'Sistema de Registro de Preços (SRP)' : null,
      triage.vigenciaMaior12Meses ? 'Vigência > 12 meses' : null,
      triage.loteMenor80k && triage.rito === 'licitacao' ? 'Lote/Item < R$ 80 mil (ME/EPP)' : null,
    ].filter(Boolean);

    const pendingNote =
      pendingItemsCount > 0
        ? `\nRessalva: constam ainda ${pendingItemsCount} item(ns) sem resposta registrada nesta conferência, os quais deverão ser verificados na etapa oportuna.`
        : '\nTodos os itens aplicáveis à triagem selecionada encontram-se devidamente conferidos e sem pendências impeditivas.';

    const certText =
      format === 'formal'
        ? `CERTIDÃO DE CONFORMIDADE DA INSTRUÇÃO PROCESSUAL\n\n` +
          `Processo Administrativo nº: ${procNum}\n` +
          `Área Demandante: ${area}\n` +
          `Objeto: ${objeto}\n` +
          `Enquadramento: ${RITO_LABELS[triage.rito]} · ${OBJETO_LABELS[triage.objeto]}${
            activeTriggers.length > 0 ? ` · Gatilhos: ${activeTriggers.join(', ')}` : ''
          }\n\n` +
          `Certifico que, submetidos os autos à conferência tática de conformidade com fundamento na Lei nº 14.133/2021 e nos normativos internos do Tribunal de Justiça do Estado do Ceará (TJCE), não foram identificadas inconformidades ("Não" ou "Em Parte") nos itens avaliados.${pendingNote}\n\n` +
          `Diante do exposto, encontram-se os autos regularmente instruídos quanto aos aspectos verificados, aptos ao regular prosseguimento do feito.\n\n` +
          `Fortaleza/CE, ${today}.`
        : `RESUMO DE CONFORMIDADE — ${procNum}\n` +
          `Área: ${area} | Objeto: ${objeto}\n` +
          `Rito: ${RITO_LABELS[triage.rito]} (${OBJETO_LABELS[triage.objeto]})\n\n` +
          `• Pendências (N / EP): 0 apontamentos.\n` +
          `• Itens conferidos: ${activeItems.length - pendingItemsCount}/${activeItems.length}.${
            pendingItemsCount > 0
              ? `\n• Observação: restam ${pendingItemsCount} itens pendentes de marcação.`
              : '\n• Conclusão: instrução integralmente em conformidade para prosseguimento.'
          }`;

    return {
      title: 'Certidão de Conformidade da Instrução',
      isConformityCertificate: true,
      issueCount: 0,
      text: certText,
    };
  }

  // Case 2: Group N/EP items by Gate
  const gatesOrder: GateNumber[] = [1, 2, 3];
  const groupedBlocks: string[] = [];
  let globalCounter = 1;

  for (const gate of gatesOrder) {
    const gateIssues = issueItems.filter((item) => item.gate === gate);
    if (gateIssues.length === 0) continue;

    const gateMeta = getGateMeta(gate, triage.rito);

    if (format === 'formal') {
      const lines = gateIssues.map((item) => {
        const resp = responses[item.id];
        const statusText = resp?.status === 'N' ? 'NÃO ATENDIDO' : 'ATENDIDO EM PARTE';
        const docText = resp?.docRef?.trim() ? `Ref.: ${resp.docRef.trim()}` : 'Ref.: não informada nos autos';
        const obsText = resp?.observation?.trim() || item.defaultDiligenceText;
        const critTag = item.priority === 'CRITICO' ? '[CRÍTICO] ' : '';

        const entry =
          `${globalCounter}. ${critTag}${item.title} (${statusText} — ${docText})\n` +
          `   Providência solicitada: ${obsText}\n` +
          `   Fundamentação normativa: ${item.legalBasis}`;
        globalCounter += 1;
        return entry;
      });

      groupedBlocks.push(`${gateMeta.label.toUpperCase()}\n${lines.join('\n\n')}`);
    } else {
      const lines = gateIssues.map((item) => {
        const resp = responses[item.id];
        const stShort = resp?.status === 'N' ? 'N' : 'EP';
        const docPart = resp?.docRef?.trim() ? ` (${resp.docRef.trim()})` : '';
        const obsText = resp?.observation?.trim() || item.defaultDiligenceText;
        const critTag = item.priority === 'CRITICO' ? '[CRÍTICO] ' : '';
        return `- [${stShort}] ${critTag}${item.title}${docPart}\n  → Ajuste: ${obsText}\n  → Base: ${item.legalBasis}`;
      });

      groupedBlocks.push(`${gateMeta.label}\n${lines.join('\n')}`);
    }
  }

  const text =
    format === 'formal'
      ? `DESPACHO DE SANEAMENTO — INSTRUÇÃO PROCESSUAL (LEI Nº 14.133/2021)\n\n` +
        `Processo Administrativo nº: ${procNum}\n` +
        `À Unidade Demandante: ${area}\n` +
        `Assunto: Diligência para saneamento da instrução — ${objeto}\n\n` +
        `Senhor(a) Gestor(a),\n\n` +
        `Em conferência preliminar dos autos referentes ao procedimento de ${RITO_LABELS[triage.rito]} (${OBJETO_LABELS[triage.objeto]}), realizada com arrimo na Lei nº 14.133/2021 e nos normativos internos do Tribunal de Justiça do Estado do Ceará (TJCE), foram identificadas ${issueItems.length} pendência(s) que demandam regularização prévia ao prosseguimento do feito:\n\n` +
        `${groupedBlocks.join('\n\n')}\n\n` +
        `Diante do exposto, restituem-se os autos a essa unidade para ciência e adoção das providências saneadoras acima relacionadas, com posterior retorno para continuidade da tramitação.\n\n` +
        `Fortaleza/CE, ${today}.`
      : `PENDÊNCIAS DE SANEAMENTO — ${procNum}\n` +
        `Área Demandante: ${area} | Objeto: ${objeto}\n` +
        `Total de apontamentos (N / EP): ${issueItems.length}\n\n` +
        `${groupedBlocks.join('\n\n')}`;

  return {
    title: 'Despacho de Saneamento',
    isConformityCertificate: false,
    issueCount: issueItems.length,
    text,
  };
}

export function validateImportedState(raw: unknown): PersistedChecklistState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  if (!obj.metadata || typeof obj.metadata !== 'object') return null;
  if (!obj.triage || typeof obj.triage !== 'object') return null;
  if (!obj.responses || typeof obj.responses !== 'object') return null;

  const meta = obj.metadata as Record<string, unknown>;
  const tri = obj.triage as Record<string, unknown>;
  const resp = obj.responses as Record<string, unknown>;

  const validRitos: RitoType[] = ['licitacao', 'inexigibilidade'];
  const validObjetos: ObjetoType[] = ['bens', 'servicos_comuns', 'demo', 'obras', 'tic'];
  const validStatuses = new Set(['S', 'N', 'EP', 'NA', null]);

  const rito = validRitos.includes(tri.rito as RitoType) ? (tri.rito as RitoType) : 'licitacao';
  const objeto = validObjetos.includes(tri.objeto as ObjetoType) ? (tri.objeto as ObjetoType) : 'bens';

  const sanitizedResponses: Record<string, ItemResponse> = {};
  for (const [key, val] of Object.entries(resp)) {
    if (val && typeof val === 'object') {
      const r = val as Record<string, unknown>;
      const status = validStatuses.has(r.status as string | null)
        ? (r.status as ItemResponse['status'])
        : null;
      sanitizedResponses[key] = {
        status,
        docRef: typeof r.docRef === 'string' ? r.docRef.slice(0, 80) : '',
        observation: typeof r.observation === 'string' ? r.observation.slice(0, 1000) : '',
      };
    }
  }

  return {
    version: SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    metadata: {
      numeroProcesso: typeof meta.numeroProcesso === 'string' ? meta.numeroProcesso : '',
      areaDemandante: typeof meta.areaDemandante === 'string' ? meta.areaDemandante : '',
      objetoResumido: typeof meta.objetoResumido === 'string' ? meta.objetoResumido : '',
    },
    triage: {
      rito,
      objeto,
      srp: Boolean(tri.srp),
      vigenciaMaior12Meses: Boolean(tri.vigenciaMaior12Meses),
      loteMenor80k: Boolean(tri.loteMenor80k),
    },
    responses: sanitizedResponses,
    sobrietyMode: Boolean(obj.sobrietyMode),
  };
}
