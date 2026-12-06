export type GateNumber = 1 | 2 | 3;

export type ItemPriority = 'CRITICO' | 'PADRAO';

export type RitoType = 'licitacao' | 'inexigibilidade';

export type RitoScope = RitoType | 'ambos';

export type ObjetoType = 'bens' | 'servicos_comuns' | 'demo' | 'obras' | 'tic';

export type GatilhoType = 'srp' | 'vigenciaMaior12Meses' | 'loteMenor80k';

export type ResponseStatus = 'S' | 'N' | 'EP' | 'NA' | null;

export type FilterMode = 'todos' | 'criticos' | 'pegadinhas' | 'pendentes' | 'pendencias';

export type DespachoFormat = 'formal' | 'executivo';

export interface ChecklistItem {
  id: string;
  gate: GateNumber;
  section: string;
  title: string;
  priority: ItemPriority;
  isTrap: boolean;
  rito: RitoScope;
  objetos: 'todos' | ObjetoType[];
  gatilhos: GatilhoType[];
  howToCheck: string;
  trapAlert?: string;
  legalBasis: string;
  defaultDiligenceText: string;
}

export interface ProcessMetadata {
  numeroProcesso: string;
  areaDemandante: string;
  objetoResumido: string;
}

export interface TriageConfig {
  rito: RitoType;
  objeto: ObjetoType;
  srp: boolean;
  vigenciaMaior12Meses: boolean;
  loteMenor80k: boolean;
}

export interface ItemResponse {
  status: ResponseStatus;
  docRef: string;
  observation: string;
}

export interface PersistedChecklistState {
  version: number;
  updatedAt: string;
  metadata: ProcessMetadata;
  triage: TriageConfig;
  responses: Record<string, ItemResponse>;
  sobrietyMode: boolean;
}

export type ShieldStageId =
  | 'triagem'
  | 'risco_alto'
  | 'saneamento'
  | 'pronto_conjur'
  | 'blindado';

export interface GateMetrics {
  gate: GateNumber;
  label: string;
  subtitle: string;
  badgeName: string;
  total: number;
  answered: number;
  simCount: number;
  naCount: number;
  naoCount: number;
  epCount: number;
  criticalPending: number;
  criticalBlocked: number;
  progressPercent: number;
  isBadgeUnlocked: boolean;
}

export interface ShieldSummary {
  score: number;
  stageId: ShieldStageId;
  stageLabel: string;
  stageDescription: string;
  totalActive: number;
  totalHidden: number;
  answeredCount: number;
  issueCount: number;
  criticalBlockedCount: number;
  criticalPendingCount: number;
  trapCount: number;
  gates: Record<GateNumber, GateMetrics>;
}
