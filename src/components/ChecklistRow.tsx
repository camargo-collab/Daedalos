import React from 'react';
import {
  AlertTriangle,
  BookOpen,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  HelpCircle,
  Sparkles,
} from 'lucide-react';
import { ChecklistItem, ItemResponse, ResponseStatus } from '../types/checklist';

interface ChecklistRowProps {
  item: ChecklistItem;
  index: number;
  response: ItemResponse;
  isExpanded: boolean;
  isHighlighted?: boolean;
  sobrietyMode: boolean;
  onToggleExpand: (id: string) => void;
  onChangeStatus: (id: string, status: ResponseStatus) => void;
  onChangeDocRef: (id: string, docRef: string) => void;
  onChangeObservation: (id: string, observation: string) => void;
}

const STATUS_BUTTONS: {
  value: Exclude<ResponseStatus, null>;
  label: string;
  title: string;
  activeClass: string;
}[] = [
  {
    value: 'S',
    label: 'S',
    title: 'Sim — Conforme',
    activeClass: 'bg-emerald-700 text-white border-emerald-700',
  },
  {
    value: 'N',
    label: 'N',
    title: 'Não — Pendente / Inconforme',
    activeClass: 'bg-red-700 text-white border-red-700',
  },
  {
    value: 'EP',
    label: 'EP',
    title: 'Em Parte — Necessita ajuste',
    activeClass: 'bg-amber-600 text-white border-amber-600',
  },
  {
    value: 'NA',
    label: 'NA',
    title: 'Não se Aplica',
    activeClass: 'bg-slate-600 text-white border-slate-600',
  },
];

export const ChecklistRow: React.FC<ChecklistRowProps> = ({
  item,
  index,
  response,
  isExpanded,
  isHighlighted = false,
  sobrietyMode,
  onToggleExpand,
  onChangeStatus,
  onChangeDocRef,
  onChangeObservation,
}) => {
  const isIssue = response.status === 'N' || response.status === 'EP';
  const showObservationField = isIssue || response.observation.trim().length > 0;

  const handleStatusClick = (clicked: Exclude<ResponseStatus, null>) => {
    const nextStatus = response.status === clicked ? null : clicked;
    onChangeStatus(item.id, nextStatus);
  };

  return (
    <div
      id={`checklist-item-${item.id}`}
      className={`border-b border-slate-100 last:border-b-0 transition-colors ${
        isHighlighted
          ? 'bg-navy-50/75 ring-2 ring-inset ring-navy-700/50'
          : isIssue
          ? 'bg-red-50/20'
          : response.status === 'S'
          ? 'bg-white'
          : 'bg-white hover:bg-slate-50/60'
      }`}
    >
      {/* Main Compact Scannable Row (Progressive Disclosure) */}
      <div className="flex flex-col gap-2.5 px-4 py-3 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
        {/* Left: Priority + Trap + Objective Question */}
        <div className="flex min-w-0 flex-1 items-start gap-2.5 lg:items-center">
          <span className="mt-0.5 lg:mt-0 w-5 shrink-0 font-mono text-[11px] tabular-nums text-slate-400">
            {String(index + 1).padStart(2, '0')}
          </span>

          <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
            {/* Compact Priority & Trap Tags */}
            <div className="flex shrink-0 items-center gap-1.5">
              {item.priority === 'CRITICO' ? (
                <span className="inline-flex items-center rounded border border-red-200 bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-red-700 whitespace-nowrap">
                  CRÍTICO
                </span>
              ) : (
                <span className="inline-flex items-center rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium tracking-wide text-slate-500 whitespace-nowrap">
                  PADRÃO
                </span>
              )}

              {item.isTrap && (
                <span
                  title="Radar de Pegadinha TJCE — ponto frequente de devolução processual"
                  className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold tracking-wide whitespace-nowrap ${
                    sobrietyMode
                      ? 'border-amber-200 bg-amber-50/60 text-amber-800'
                      : 'border-amber-300/80 bg-amber-50 text-amber-800'
                  }`}
                >
                  <AlertTriangle className="h-2.5 w-2.5 shrink-0 text-amber-600" />
                  PEGADINHA
                </span>
              )}
            </div>

            {/* Objective Item Title */}
            <button
              type="button"
              onClick={() => onToggleExpand(item.id)}
              className="min-w-0 flex-1 text-left text-[13px] font-medium leading-snug text-slate-900 hover:text-navy-700 transition-colors focus-visible:outline-none focus-visible:underline"
            >
              {item.title}
            </button>
          </div>
        </div>

        {/* Right: Single-click Segmented Status + Doc./Fl. + Details Button */}
        <div className="flex flex-wrap items-center justify-end gap-2 pl-7 lg:pl-0 shrink-0">
          {/* Segmented S / N / EP / NA buttons */}
          <div
            role="group"
            aria-label={`Status do item: ${item.title}`}
            className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5"
          >
            {STATUS_BUTTONS.map((btn) => {
              const selected = response.status === btn.value;
              return (
                <button
                  key={btn.value}
                  type="button"
                  title={btn.title}
                  aria-pressed={selected}
                  onClick={() => handleStatusClick(btn.value)}
                  className={`min-w-[34px] rounded-[4px] border px-2 py-1 font-mono text-[11px] font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-700/40 ${
                    selected
                      ? btn.activeClass
                      : 'border-transparent bg-transparent text-slate-600 hover:bg-white hover:text-slate-900'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>

          {/* Inline Compact Doc./Fl. Input */}
          <input
            type="text"
            value={response.docRef}
            onChange={(e) => onChangeDocRef(item.id, e.target.value)}
            placeholder="Fl. / Doc."
            aria-label={`Folha ou documento de referência para ${item.title}`}
            className="w-24 sm:w-28 rounded-md border border-slate-200 bg-white px-2 py-1.5 font-mono text-[11px] text-slate-800 placeholder:text-slate-400 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/15 transition-colors"
          />

          {/* Discrete Progressive Disclosure Trigger */}
          <button
            type="button"
            onClick={() => onToggleExpand(item.id)}
            aria-expanded={isExpanded}
            title={isExpanded ? 'Ocultar detalhes técnicos' : 'Ver como conferir, pegadinha e base legal'}
            className={`inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-700/40 ${
              isExpanded
                ? 'border-navy-700 bg-navy-50 text-navy-800'
                : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-800'
            }`}
          >
            <HelpCircle className="h-3.5 w-3.5" />
            {isExpanded ? (
              <ChevronUp className="h-3 w-3" />
            ) : (
              <ChevronDown className="h-3 w-3" />
            )}
          </button>
        </div>
      </div>

      {/* Smart Inline Observation / Diligence Field (Auto-opens on N or EP) */}
      {showObservationField && (
        <div className="px-4 pb-3 pl-11 lg:pl-11">
          <div
            className={`rounded-md border p-2.5 ${
              response.status === 'N'
                ? 'border-red-200 bg-red-50/40'
                : response.status === 'EP'
                ? 'border-amber-200 bg-amber-50/40'
                : 'border-slate-200 bg-slate-50/60'
            }`}
          >
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor={`obs-${item.id}`}
                className={`text-[11px] font-semibold ${
                  response.status === 'N'
                    ? 'text-red-800'
                    : response.status === 'EP'
                    ? 'text-amber-900'
                    : 'text-slate-700'
                }`}
              >
                Observação / Providência necessária
                {isIssue ? ' (será incluída no Despacho de Saneamento)' : ''}
              </label>

              <button
                type="button"
                onClick={() => onChangeObservation(item.id, item.defaultDiligenceText)}
                className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-navy-700 hover:border-navy-700/40 hover:bg-navy-50 whitespace-nowrap transition-colors"
              >
                {!sobrietyMode && <Sparkles className="h-3 w-3" />}
                <span>Inserir sugestão de diligência</span>
              </button>
            </div>

            <textarea
              id={`obs-${item.id}`}
              rows={2}
              value={response.observation}
              onChange={(e) => onChangeObservation(item.id, e.target.value)}
              placeholder="Descreva a pendência identificada ou clique em 'Inserir sugestão de diligência'..."
              className="w-full resize-y rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/15"
            />
          </div>
        </div>
      )}

      {/* Progressive Disclosure Drawer (3 Structured Blocks) */}
      {isExpanded && (
        <div className="border-t border-slate-100 bg-slate-50/80 px-4 py-3.5 pl-11">
          <div className="mb-2 flex items-center gap-2 text-[11px] text-slate-500">
            <span className="font-medium text-slate-700">{item.section}</span>
            <span aria-hidden="true">·</span>
            <span>
              Prioridade: {item.priority === 'CRITICO' ? 'Crítico (bloqueante)' : 'Padrão'}
            </span>
          </div>

          <div
            className={`grid grid-cols-1 gap-3 ${
              item.trapAlert ? 'lg:grid-cols-3' : 'lg:grid-cols-2'
            }`}
          >
            {/* Block 1: How to Check */}
            <div className="rounded-md border border-slate-200/90 bg-white p-3">
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-navy-800">
                <ClipboardCheck className="h-3.5 w-3.5 text-navy-700" />
                <span>Como conferir na prática</span>
              </div>
              <p className="text-xs leading-relaxed text-slate-700">
                {item.howToCheck}
              </p>
            </div>

            {/* Block 2: TJCE Trap Alert (when applicable) */}
            {item.trapAlert && (
              <div className="rounded-md border border-amber-200 bg-amber-50/70 p-3">
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-amber-900">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                  <span>Alerta / Pegadinha TJCE</span>
                </div>
                <p className="text-xs leading-relaxed text-amber-950/90">
                  {item.trapAlert}
                </p>
              </div>
            )}

            {/* Block 3: Legal Basis */}
            <div className="rounded-md border border-slate-200/90 bg-white p-3">
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-800">
                <BookOpen className="h-3.5 w-3.5 text-slate-500" />
                <span>Base Normativa</span>
              </div>
              <p className="font-mono text-[11.5px] leading-relaxed text-slate-700">
                {item.legalBasis}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
