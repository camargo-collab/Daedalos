import React from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Search,
  X,
} from 'lucide-react';
import { FilterMode, GateMetrics, GateNumber } from '../types/checklist';

interface GateNavAndFiltersProps {
  gates: Record<GateNumber, GateMetrics>;
  activeGate: GateNumber;
  onSelectGate: (gate: GateNumber) => void;
  activeFilter: FilterMode;
  onSelectFilter: (filter: FilterMode) => void;
  searchQuery: string;
  onChangeSearch: (query: string) => void;
  filterCounts: Record<FilterMode, number>;
  sobrietyMode: boolean;
  recentlyUnlockedGate: GateNumber | null;
}

const FILTER_OPTIONS: { id: FilterMode; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'criticos', label: 'Apenas Críticos (Bloqueantes)' },
  { id: 'pegadinhas', label: 'Apenas Pegadinhas TJCE' },
  { id: 'pendentes', label: 'Pendentes' },
  { id: 'pendencias', label: 'Pendências (N / EP)' },
];

export const GateNavAndFilters: React.FC<GateNavAndFiltersProps> = ({
  gates,
  activeGate,
  onSelectGate,
  activeFilter,
  onSelectFilter,
  searchQuery,
  onChangeSearch,
  filterCounts,
  sobrietyMode,
  recentlyUnlockedGate,
}) => {
  const currentGateMetrics = gates[activeGate];
  const showCelebration =
    !sobrietyMode && recentlyUnlockedGate === activeGate && currentGateMetrics.isBadgeUnlocked;

  return (
    <div className="print:hidden space-y-3">
      {/* 3 Gates Navigation Tabs with Individual Progress Bars */}
      <div
        role="tablist"
        aria-label="Portões de Revisão do Processo"
        className="grid grid-cols-1 gap-2.5 md:grid-cols-3"
      >
        {([1, 2, 3] as GateNumber[]).map((g) => {
          const gm = gates[g];
          const isSelected = activeGate === g;
          const hasIssues = gm.naoCount + gm.epCount > 0;

          return (
            <button
              key={g}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => onSelectGate(g)}
              className={`group flex flex-col justify-between rounded-lg border p-3.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-700/40 ${
                isSelected
                  ? 'border-navy-700 bg-white ring-1 ring-navy-700/15'
                  : 'border-slate-200 bg-white/80 hover:border-slate-300 hover:bg-white'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-xs font-semibold ${
                        isSelected ? 'text-navy-800' : 'text-slate-800'
                      }`}
                    >
                      {gm.label}
                    </span>
                    {gm.isBadgeUnlocked && (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    )}
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">
                    {gm.subtitle}
                  </p>
                </div>

                <span className="font-mono text-xs font-semibold tabular-nums text-slate-700 shrink-0">
                  {gm.answered}/{gm.total}
                </span>
              </div>

              <div className="mt-3">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${
                      sobrietyMode ? '' : 'transition-all duration-300 ease-out'
                    } ${
                      gm.isBadgeUnlocked
                        ? 'bg-emerald-600'
                        : hasIssues
                        ? 'bg-amber-500'
                        : isSelected
                        ? 'bg-navy-700'
                        : 'bg-slate-400'
                    }`}
                    style={{ width: `${gm.progressPercent}%` }}
                  />
                </div>

                <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                  <span>
                    {gm.isBadgeUnlocked
                      ? sobrietyMode
                        ? 'Fase concluída'
                        : gm.badgeName
                      : hasIssues
                      ? `${gm.naoCount + gm.epCount} pendência(s) N/EP`
                      : `${gm.criticalPending} crítico(s) a conferir`}
                  </span>
                  <span className="font-mono">{gm.progressPercent}%</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Discrete celebratory feedback when clearing a gate without blockers */}
      {showCelebration && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-900"
        >
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 shrink-0 text-emerald-700" />
            <span>
              <strong>Selo desbloqueado: {currentGateMetrics.badgeName}.</strong>{' '}
              Portão {activeGate} zerado sem itens críticos pendentes ou inconformidades.
            </span>
          </div>
          <span className="font-mono text-[11px] font-semibold text-emerald-700 whitespace-nowrap">
            100% blindado
          </span>
        </div>
      )}

      {/* Quick Filter Bar + Instant Search */}
      <div className="flex flex-col gap-2.5 rounded-lg border border-slate-200 bg-white p-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1">
          {FILTER_OPTIONS.map((opt) => {
            const active = activeFilter === opt.id;
            const count = filterCounts[opt.id];
            const isTrapFilter = opt.id === 'pegadinhas';
            const isIssueFilter = opt.id === 'pendencias';

            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelectFilter(opt.id)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-700/30 ${
                  active
                    ? 'bg-navy-700 text-white'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {isTrapFilter && !active && (
                  <AlertTriangle className="h-3 w-3 text-amber-600" />
                )}
                <span>{opt.label}</span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    active
                      ? 'text-white/85'
                      : isIssueFilter && count > 0
                      ? 'font-semibold text-red-700'
                      : 'text-slate-400'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Instant Search */}
        <div className="relative w-full lg:w-72 shrink-0">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onChangeSearch(e.target.value)}
            placeholder="Buscar palavra-chave ou art. de lei..."
            aria-label="Buscar por palavra-chave ou artigo de lei"
            className="w-full rounded-md border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-7 text-xs text-slate-900 placeholder:text-slate-400 focus:border-navy-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-navy-700/15 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onChangeSearch('')}
              aria-label="Limpar busca"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
