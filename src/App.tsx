import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronsDownUp,
  ChevronsUpDown,
  FilterX,
  Info,
  ListChecks,
  Network,
} from 'lucide-react';
import {
  FilterMode,
  GateNumber,
  ItemResponse,
  PersistedChecklistState,
  ProcessMetadata,
  ResponseStatus,
  TriageConfig,
} from './types/checklist';
import {
  computeShieldSummary,
  createInitialState,
  getActiveChecklistItems,
  STORAGE_KEY,
  validateImportedState,
} from './utils/checklistEngine';
import { createSampleProcessState } from './data/sampleProcess';
import { AppHeader } from './components/AppHeader';
import { TriagePanel } from './components/TriagePanel';
import { ShieldMeter } from './components/ShieldMeter';
import { GateNavAndFilters } from './components/GateNavAndFilters';
import { ChecklistRow } from './components/ChecklistRow';
import { DespachoModal } from './components/DespachoModal';
import { PrintReportView } from './components/PrintReportView';
import { ConfirmResetModal } from './components/ConfirmResetModal';
import { ProcessTree3D } from './components/ProcessTree3D';

function loadSavedState(): PersistedChecklistState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    const validated = validateImportedState(parsed);
    return validated ?? createInitialState();
  } catch {
    return createInitialState();
  }
}

interface ToastMessage {
  id: number;
  text: string;
  tone: 'neutral' | 'success' | 'error';
}

export default function App() {
  const [state, setState] = useState<PersistedChecklistState>(() => loadSavedState());
  const [viewMode, setViewMode] = useState<'list' | 'tree3d'>('list');
  const [activeGate, setActiveGate] = useState<GateNumber>(1);
  const [triageCollapsed, setTriageCollapsed] = useState<boolean>(false);
  const [activeFilter, setActiveFilter] = useState<FilterMode>('todos');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [highlightedItemId, setHighlightedItemId] = useState<string | null>(null);
  const [despachoOpen, setDespachoOpen] = useState<boolean>(false);
  const [resetModalOpen, setResetModalOpen] = useState<boolean>(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [recentlyUnlockedGate, setRecentlyUnlockedGate] = useState<GateNumber | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const celebrationTimerRef = useRef<number | null>(null);
  const highlightTimerRef = useRef<number | null>(null);

  const showToast = (text: string, tone: ToastMessage['tone'] = 'neutral') => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), text, tone });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  };

  // Auto-persist to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota exceptions silently
    }
  }, [state]);

  // Active items filtered by dynamic triage
  const activeItems = useMemo(
    () => getActiveChecklistItems(state.triage),
    [state.triage]
  );

  // Shield score, stage, and per-gate metrics
  const summary = useMemo(
    () => computeShieldSummary(activeItems, state.responses, state.triage.rito),
    [activeItems, state.responses, state.triage.rito]
  );

  // Detect gate unlock transition for subtle celebratory micro-animation
  const prevUnlockedRef = useRef<Record<GateNumber, boolean>>({
    1: summary.gates[1].isBadgeUnlocked,
    2: summary.gates[2].isBadgeUnlocked,
    3: summary.gates[3].isBadgeUnlocked,
  });

  useEffect(() => {
    const prev = prevUnlockedRef.current;
    ([1, 2, 3] as GateNumber[]).forEach((g) => {
      if (!prev[g] && summary.gates[g].isBadgeUnlocked && !state.sobrietyMode) {
        setRecentlyUnlockedGate(g);
        if (celebrationTimerRef.current) {
          window.clearTimeout(celebrationTimerRef.current);
        }
        celebrationTimerRef.current = window.setTimeout(() => {
          setRecentlyUnlockedGate(null);
        }, 4500);
      }
    });
    prevUnlockedRef.current = {
      1: summary.gates[1].isBadgeUnlocked,
      2: summary.gates[2].isBadgeUnlocked,
      3: summary.gates[3].isBadgeUnlocked,
    };
  }, [
    summary.gates[1].isBadgeUnlocked,
    summary.gates[2].isBadgeUnlocked,
    summary.gates[3].isBadgeUnlocked,
    state.sobrietyMode,
  ]);

  // Items in the selected Gate
  const gateItems = useMemo(
    () => activeItems.filter((item) => item.gate === activeGate),
    [activeItems, activeGate]
  );

  // Filter counts for the current gate
  const filterCounts = useMemo<Record<FilterMode, number>>(() => {
    let criticos = 0;
    let pegadinhas = 0;
    let pendentes = 0;
    let pendencias = 0;

    for (const item of gateItems) {
      const st = state.responses[item.id]?.status ?? null;
      if (item.priority === 'CRITICO') criticos += 1;
      if (item.isTrap) pegadinhas += 1;
      if (st === null) pendentes += 1;
      if (st === 'N' || st === 'EP') pendencias += 1;
    }

    return {
      todos: gateItems.length,
      criticos,
      pegadinhas,
      pendentes,
      pendencias,
    };
  }, [gateItems, state.responses]);

  // Apply filter mode and instant keyword/article search
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const matchesSearch = (item: (typeof activeItems)[number]) => {
    if (!normalizedQuery) return true;
    const haystack = [
      item.title,
      item.section,
      item.legalBasis,
      item.howToCheck,
      item.trapAlert ?? '',
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  };

  const visibleGateItems = useMemo(() => {
    return gateItems.filter((item) => {
      const st = state.responses[item.id]?.status ?? null;
      if (activeFilter === 'criticos' && item.priority !== 'CRITICO') return false;
      if (activeFilter === 'pegadinhas' && !item.isTrap) return false;
      if (activeFilter === 'pendentes' && st !== null) return false;
      if (activeFilter === 'pendencias' && st !== 'N' && st !== 'EP') return false;
      return matchesSearch(item);
    });
  }, [gateItems, state.responses, activeFilter, normalizedQuery]);

  // Also check if search matches items in other gates to offer 1-click navigation
  const otherGateSearchHits = useMemo(() => {
    if (!normalizedQuery) return [] as { gate: GateNumber; count: number }[];
    return ([1, 2, 3] as GateNumber[])
      .filter((g) => g !== activeGate)
      .map((g) => ({
        gate: g,
        count: activeItems.filter((it) => it.gate === g && matchesSearch(it)).length,
      }))
      .filter((entry) => entry.count > 0);
  }, [activeItems, activeGate, normalizedQuery]);

  // State updaters
  const handleMetadataChange = (patch: Partial<ProcessMetadata>) => {
    setState((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      metadata: { ...prev.metadata, ...patch },
    }));
  };

  const handleTriageChange = (patch: Partial<TriageConfig>) => {
    setState((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      triage: { ...prev.triage, ...patch },
    }));
  };

  const updateItemResponse = (id: string, patch: Partial<ItemResponse>) => {
    setState((prev) => {
      const current = prev.responses[id] ?? {
        status: null,
        docRef: '',
        observation: '',
      };
      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        responses: {
          ...prev.responses,
          [id]: { ...current, ...patch },
        },
      };
    });
  };

  const handleStatusChange = (id: string, status: ResponseStatus) => {
    updateItemResponse(id, { status });
  };

  const handleToggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allVisibleExpanded =
    visibleGateItems.length > 0 &&
    visibleGateItems.every((item) => expandedIds.has(item.id));

  const handleToggleExpandAllVisible = () => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (allVisibleExpanded) {
        visibleGateItems.forEach((item) => next.delete(item.id));
      } else {
        visibleGateItems.forEach((item) => next.add(item.id));
      }
      return next;
    });
  };

  const handleToggleSobriety = () => {
    setState((prev) => ({ ...prev, sobrietyMode: !prev.sobrietyMode }));
  };

  const handleLoadSample = () => {
    const sample = createSampleProcessState();
    setState((prev) => ({ ...sample, sobrietyMode: prev.sobrietyMode }));
    setActiveGate(1);
    setActiveFilter('todos');
    setSearchQuery('');
    setTriageCollapsed(false);
    setExpandedIds(new Set());
    showToast('Exemplo preenchido (TIC · SRP · 36 meses) carregado.', 'success');
  };

  const handleExportJson = () => {
    const payload = JSON.stringify(state, null, 2);
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const procSlug = (state.metadata.numeroProcesso || 'processo')
      .replace(/[^a-zA-Z0-9-_]+/g, '_')
      .slice(0, 40);
    const dateStamp = new Date().toISOString().slice(0, 10);
    const link = document.createElement('a');
    link.href = url;
    link.download = `checklist-tjce-${procSlug}-${dateStamp}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Backup (.json) exportado com sucesso.', 'success');
  };

  const handleImportJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const validated = validateImportedState(parsed);
        if (!validated) {
          showToast('Arquivo JSON inválido ou incompatível com a checklist.', 'error');
          return;
        }
        setState(validated);
        setActiveGate(1);
        setActiveFilter('todos');
        setSearchQuery('');
        setExpandedIds(new Set());
        showToast('Backup restaurado com sucesso.', 'success');
      } catch {
        showToast('Não foi possível ler o arquivo JSON selecionado.', 'error');
      }
    };
    reader.readAsText(file);
  };

  const handleConfirmReset = () => {
    setState((prev) => ({
      ...createInitialState(),
      sobrietyMode: prev.sobrietyMode,
    }));
    setActiveGate(1);
    setActiveFilter('todos');
    setSearchQuery('');
    setTriageCollapsed(false);
    setExpandedIds(new Set());
    setResetModalOpen(false);
    showToast('Novo processo iniciado. Dados anteriores limpos.', 'neutral');
  };

  const handlePrint = () => {
    window.print();
  };

  const handleJumpToItemFrom3D = (itemId: string, gate: GateNumber) => {
    setViewMode('list');
    setActiveGate(gate);
    setActiveFilter('todos');
    setSearchQuery('');
    setExpandedIds((prev) => {
      const next = new Set(prev);
      next.add(itemId);
      return next;
    });
    setHighlightedItemId(itemId);
    if (highlightTimerRef.current) window.clearTimeout(highlightTimerRef.current);
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightedItemId(null);
    }, 2600);

    window.setTimeout(() => {
      const el = document.getElementById(`checklist-item-${itemId}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
  };

  const handleJumpToGateFrom3D = (gate: GateNumber) => {
    setViewMode('list');
    setActiveGate(gate);
    setActiveFilter('todos');
    setSearchQuery('');
  };

  const currentGateMetrics = summary.gates[activeGate];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Screen Interface (hidden in print) */}
      <AppHeader
        sobrietyMode={state.sobrietyMode}
        onToggleSobriety={handleToggleSobriety}
        issueCount={summary.issueCount}
        onOpenDespacho={() => setDespachoOpen(true)}
        onPrint={handlePrint}
        onLoadSample={handleLoadSample}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onRequestReset={() => setResetModalOpen(true)}
      />

      <main className="print:hidden mx-auto max-w-[1280px] space-y-4 px-4 py-5 sm:px-6 lg:px-8">
        {/* 1. Process Identification & Collapsible Triage Wizard */}
        <TriagePanel
          metadata={state.metadata}
          triage={state.triage}
          collapsed={triageCollapsed}
          totalActive={summary.totalActive}
          totalHidden={summary.totalHidden}
          onToggleCollapse={() => setTriageCollapsed((c) => !c)}
          onChangeMetadata={handleMetadataChange}
          onChangeTriage={handleTriageChange}
        />

        {/* 2. Juridical Shield Meter & Phase Badges */}
        <ShieldMeter
          summary={summary}
          sobrietyMode={state.sobrietyMode}
          recentlyUnlockedGate={recentlyUnlockedGate}
        />

        {/* View Mode Switcher: Lista Tática | Árvore 3D */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Modo de visualização da checklist"
            className="inline-flex rounded-lg border border-slate-200 bg-white p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'list'}
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-700/40 ${
                viewMode === 'list'
                  ? 'bg-navy-700 text-white'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <ListChecks className="h-3.5 w-3.5" />
              <span>Lista Tática</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'tree3d'}
              onClick={() => setViewMode('tree3d')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-700/40 ${
                viewMode === 'tree3d'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Network className="h-3.5 w-3.5" />
              <span>Fluxo 3D (Constelação / Árvore)</span>
            </button>
          </div>

          <p className="text-xs text-slate-500">
            {viewMode === 'list'
              ? 'Conferência rápida item a item com revelação progressiva.'
              : 'Alterne entre Constelação de Galhos, Árvore ou Órbita 3D e clique em qualquer ponto para acender ou inspecionar.'}
          </p>
        </div>

        {viewMode === 'tree3d' ? (
          <ProcessTree3D
            metadata={state.metadata}
            triage={state.triage}
            activeItems={activeItems}
            responses={state.responses}
            summary={summary}
            sobrietyMode={state.sobrietyMode}
            onChangeStatus={handleStatusChange}
            onJumpToItem={handleJumpToItemFrom3D}
            onJumpToGate={handleJumpToGateFrom3D}
          />
        ) : (
          <>
            {/* 3. 3-Gate Navigation Tabs + Priority/Trap Filters + Search */}
            <GateNavAndFilters
              gates={summary.gates}
              activeGate={activeGate}
              onSelectGate={setActiveGate}
              activeFilter={activeFilter}
              onSelectFilter={setActiveFilter}
              searchQuery={searchQuery}
              onChangeSearch={setSearchQuery}
              filterCounts={filterCounts}
              sobrietyMode={state.sobrietyMode}
              recentlyUnlockedGate={recentlyUnlockedGate}
            />

            {/* Cross-gate search hit helper */}
            {otherGateSearchHits.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 rounded-md border border-navy-100 bg-navy-50/70 px-3.5 py-2 text-xs text-navy-900">
                <Info className="h-3.5 w-3.5 shrink-0 text-navy-700" />
                <span>Também há correspondências para &ldquo;{searchQuery.trim()}&rdquo; em:</span>
                {otherGateSearchHits.map((hit) => (
                  <button
                    key={hit.gate}
                    type="button"
                    onClick={() => setActiveGate(hit.gate)}
                    className="font-semibold text-navy-700 underline underline-offset-2 hover:text-navy-900"
                  >
                    Portão {hit.gate} ({hit.count})
                  </button>
                ))}
              </div>
            )}

            {/* 4. Active Gate Checklist Card */}
            <section
              aria-label={currentGateMetrics.label}
              className="overflow-hidden rounded-lg border border-slate-200 bg-white"
            >
              {/* Gate List Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-4 py-2.5">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <h2 className="font-semibold text-slate-900">
                    {currentGateMetrics.label}
                  </h2>
                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-slate-500">
                    {visibleGateItems.length}{' '}
                    {visibleGateItems.length === 1 ? 'item exibido' : 'itens exibidos'}
                  </span>
                </div>

                {visibleGateItems.length > 0 && (
                  <button
                    type="button"
                    onClick={handleToggleExpandAllVisible}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-navy-700 whitespace-nowrap transition-colors"
                  >
                    {allVisibleExpanded ? (
                      <>
                        <ChevronsDownUp className="h-3.5 w-3.5" />
                        <span>Recolher detalhes</span>
                      </>
                    ) : (
                      <>
                        <ChevronsUpDown className="h-3.5 w-3.5" />
                        <span>Expandir detalhes</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Checklist Rows or Clean Empty State */}
              {visibleGateItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
                  <FilterX className="h-7 w-7 text-slate-300" />
                  <p className="mt-2.5 text-sm font-semibold text-slate-800">
                    Nenhum item encontrado neste portão
                  </p>
                  <p className="mt-1 max-w-md text-xs text-slate-500">
                    Ajuste o filtro selecionado ou limpe o termo de busca para visualizar todos os itens aplicáveis a esta fase.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveFilter('todos');
                      setSearchQuery('');
                    }}
                    className="mt-4 rounded-md border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    Limpar filtros e busca
                  </button>
                </div>
              ) : (
                <div>
                  {visibleGateItems.map((item, idx) => (
                    <ChecklistRow
                      key={item.id}
                      item={item}
                      index={idx}
                      response={
                        state.responses[item.id] ?? {
                          status: null,
                          docRef: '',
                          observation: '',
                        }
                      }
                      isExpanded={expandedIds.has(item.id)}
                      isHighlighted={highlightedItemId === item.id}
                      sobrietyMode={state.sobrietyMode}
                      onToggleExpand={handleToggleExpand}
                      onChangeStatus={handleStatusChange}
                      onChangeDocRef={(id, docRef) => updateItemResponse(id, { docRef })}
                      onChangeObservation={(id, observation) =>
                        updateItemResponse(id, { observation })
                      }
                    />
                  ))}
                </div>
              )}

              {/* Gate Footer Navigation */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/50 px-4 py-2.5 text-xs">
                <div className="text-[11px] text-slate-500">
                  Legenda: <strong className="font-mono text-emerald-700">S</strong> Sim ·{' '}
                  <strong className="font-mono text-red-700">N</strong> Não ·{' '}
                  <strong className="font-mono text-amber-700">EP</strong> Em Parte ·{' '}
                  <strong className="font-mono text-slate-600">NA</strong> Não se Aplica
                </div>

                <div className="flex items-center gap-3">
                  {activeGate < 3 ? (
                    <button
                      type="button"
                      onClick={() => setActiveGate((activeGate + 1) as GateNumber)}
                      className="inline-flex items-center gap-1 font-medium text-navy-700 hover:text-navy-900 whitespace-nowrap transition-colors"
                    >
                      <span>Ir para o Portão {activeGate + 1}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setDespachoOpen(true)}
                      className="inline-flex items-center gap-1 font-medium text-navy-700 hover:text-navy-900 whitespace-nowrap transition-colors"
                    >
                      <span>Revisar Despacho / Certidão</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </section>
          </>
        )}

        {/* Quiet Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-2 pb-6 pt-2 text-[11px] text-slate-400">
          <span>
            Checklist Tático de Contratações · Lei nº 14.133/2021 · Uso interno de apoio à instrução processual no TJCE
          </span>
          <span>Progresso salvo automaticamente neste navegador</span>
        </footer>
      </main>

      {/* Modals */}
      <DespachoModal
        open={despachoOpen}
        metadata={state.metadata}
        triage={state.triage}
        activeItems={activeItems}
        responses={state.responses}
        onClose={() => setDespachoOpen(false)}
        onCopied={() => showToast('Texto copiado para a área de transferência.', 'success')}
      />

      <ConfirmResetModal
        open={resetModalOpen}
        onCancel={() => setResetModalOpen(false)}
        onConfirm={handleConfirmReset}
      />

      {/* Official Print-Only Report View */}
      <PrintReportView
        metadata={state.metadata}
        triage={state.triage}
        activeItems={activeItems}
        responses={state.responses}
      />

      {/* Discrete Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`print:hidden fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-md border px-3.5 py-2.5 text-xs font-medium shadow-lg ${
            toast.tone === 'success'
              ? 'border-emerald-200 bg-emerald-950 text-emerald-50'
              : toast.tone === 'error'
              ? 'border-red-300 bg-red-950 text-red-50'
              : 'border-slate-700 bg-slate-900 text-white'
          }`}
        >
          {toast.tone === 'success' && (
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
          )}
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  );
}
