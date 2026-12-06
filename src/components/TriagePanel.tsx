import React from 'react';
import { ChevronDown, ChevronUp, SlidersHorizontal } from 'lucide-react';
import { ObjetoType, ProcessMetadata, RitoType, TriageConfig } from '../types/checklist';
import { OBJETO_LABELS, RITO_LABELS } from '../utils/checklistEngine';

interface TriagePanelProps {
  metadata: ProcessMetadata;
  triage: TriageConfig;
  collapsed: boolean;
  totalActive: number;
  totalHidden: number;
  onToggleCollapse: () => void;
  onChangeMetadata: (patch: Partial<ProcessMetadata>) => void;
  onChangeTriage: (patch: Partial<TriageConfig>) => void;
}

const OBJETO_OPTIONS: { value: ObjetoType; label: string }[] = [
  { value: 'bens', label: 'Fornecimento (Bens)' },
  { value: 'servicos_comuns', label: 'Serviços Comuns' },
  { value: 'demo', label: 'Serviços com DEMO' },
  { value: 'obras', label: 'Obras e Engenharia' },
  { value: 'tic', label: 'Soluções de TIC' },
];

export const TriagePanel: React.FC<TriagePanelProps> = ({
  metadata,
  triage,
  collapsed,
  totalActive,
  totalHidden,
  onToggleCollapse,
  onChangeMetadata,
  onChangeTriage,
}) => {
  const activeTriggersSummary = [
    triage.srp ? 'SRP' : null,
    triage.vigenciaMaior12Meses ? 'Vigência > 12m' : null,
    triage.loteMenor80k && triage.rito === 'licitacao' ? 'Lote < R$ 80 mil' : null,
  ].filter(Boolean);

  return (
    <section
      aria-label="Identificação e Triagem do Processo"
      className="print:hidden rounded-lg border border-slate-200 bg-white"
    >
      {/* Row 1: Fast Process Identification */}
      <div className="grid grid-cols-1 gap-3 p-4 sm:p-5 md:grid-cols-12">
        <div className="md:col-span-3">
          <label
            htmlFor="meta-processo"
            className="mb-1 block text-xs font-medium text-slate-600"
          >
            Nº do Processo
          </label>
          <input
            id="meta-processo"
            type="text"
            value={metadata.numeroProcesso}
            onChange={(e) => onChangeMetadata({ numeroProcesso: e.target.value })}
            placeholder="Ex.: 8512489-42.2026.8.06.0000"
            className="w-full rounded-md border border-slate-200 bg-slate-50/50 px-3 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-navy-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-navy-700/15 transition-colors"
          />
        </div>

        <div className="md:col-span-4">
          <label
            htmlFor="meta-area"
            className="mb-1 block text-xs font-medium text-slate-600"
          >
            Área Demandante
          </label>
          <input
            id="meta-area"
            type="text"
            value={metadata.areaDemandante}
            onChange={(e) => onChangeMetadata({ areaDemandante: e.target.value })}
            placeholder="Ex.: SETIN, SEADI, SEENG..."
            className="w-full rounded-md border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-navy-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-navy-700/15 transition-colors"
          />
        </div>

        <div className="md:col-span-5">
          <label
            htmlFor="meta-objeto"
            className="mb-1 block text-xs font-medium text-slate-600"
          >
            Objeto Resumido
          </label>
          <input
            id="meta-objeto"
            type="text"
            value={metadata.objetoResumido}
            onChange={(e) => onChangeMetadata({ objetoResumido: e.target.value })}
            placeholder="Ex.: Subscrição de solução de backup corporativo em nuvem"
            className="w-full rounded-md border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-navy-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-navy-700/15 transition-colors"
          />
        </div>
      </div>

      {/* Row 2: Triage Toggle Bar with Dynamic Item Counter */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-4 py-2.5 sm:px-5">
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-expanded={!collapsed}
          className="inline-flex items-center gap-2 text-left text-xs font-semibold text-slate-800 hover:text-navy-700 transition-colors"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-navy-700" />
          <span>Triagem Dinâmica</span>
          {collapsed && (
            <span className="hidden sm:inline font-normal text-slate-500">
              · {RITO_LABELS[triage.rito]} · {OBJETO_LABELS[triage.objeto]}
              {activeTriggersSummary.length > 0
                ? ` · ${activeTriggersSummary.join(' · ')}`
                : ''}
            </span>
          )}
          {collapsed ? (
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          ) : (
            <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
          )}
        </button>

        {/* Dynamic Counter: Loaded vs Hidden */}
        <div className="flex items-center gap-2 text-xs tabular-nums">
          <span className="font-mono font-semibold text-navy-700">
            {totalActive} itens carregados
          </span>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span className="text-slate-500">
            {totalHidden} {totalHidden === 1 ? 'item irrelevante ocultado' : 'itens irrelevantes ocultados'} automaticamente
          </span>
        </div>
      </div>

      {/* Row 3: Collapsible Triage Controls */}
      {!collapsed && (
        <div className="grid grid-cols-1 gap-5 border-t border-slate-100 p-4 sm:p-5 lg:grid-cols-12">
          {/* Rito */}
          <div className="lg:col-span-4">
            <span className="mb-2 block text-xs font-semibold text-slate-700">
              1. Rito do Procedimento
            </span>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-1">
              {(['licitacao', 'inexigibilidade'] as RitoType[]).map((ritoKey) => {
                const active = triage.rito === ritoKey;
                return (
                  <button
                    key={ritoKey}
                    type="button"
                    onClick={() => onChangeTriage({ rito: ritoKey })}
                    aria-pressed={active}
                    className={`flex items-center justify-between rounded-md border px-3 py-2 text-left text-xs font-medium transition-colors ${
                      active
                        ? 'border-navy-700 bg-navy-50 text-navy-900'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
                    }`}
                  >
                    <span>{RITO_LABELS[ritoKey]}</span>
                    <span
                      className={`h-2 w-2 rounded-full ${
                        active ? 'bg-navy-700' : 'bg-slate-200'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Objeto */}
          <div className="lg:col-span-4">
            <span className="mb-2 block text-xs font-semibold text-slate-700">
              2. Natureza do Objeto
            </span>
            <div className="flex flex-wrap gap-1.5">
              {OBJETO_OPTIONS.map((opt) => {
                const active = triage.objeto === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onChangeTriage({ objeto: opt.value })}
                    aria-pressed={active}
                    className={`rounded-md border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      active
                        ? 'border-navy-700 bg-navy-700 text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Gatilhos Condicionais */}
          <div className="lg:col-span-4">
            <span className="mb-2 block text-xs font-semibold text-slate-700">
              3. Gatilhos Condicionais
            </span>
            <div className="space-y-2">
              <SwitchRow
                id="trigger-srp"
                label="Sistema de Registro de Preços (SRP)"
                hint="Portaria TJCE nº 320/2025, IRP e adesões"
                checked={triage.srp}
                onChange={(checked) => onChangeTriage({ srp: checked })}
              />
              <SwitchRow
                id="trigger-12m"
                label="Vigência > 12 meses"
                hint="Vantajosidade art. 106, PPA e base anual"
                checked={triage.vigenciaMaior12Meses}
                onChange={(checked) => onChangeTriage({ vigenciaMaior12Meses: checked })}
              />
              <SwitchRow
                id="trigger-80k"
                label="Possui lote/item < R$ 80 mil (ME/EPP)"
                hint={
                  triage.rito === 'inexigibilidade'
                    ? 'Regra exclusiva de Licitação (inativo em Inexigibilidade)'
                    : 'Exclusividade / cota reservada LC nº 123/2006'
                }
                checked={triage.loteMenor80k}
                disabled={triage.rito === 'inexigibilidade'}
                onChange={(checked) => onChangeTriage({ loteMenor80k: checked })}
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

interface SwitchRowProps {
  id: string;
  label: string;
  hint: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}

const SwitchRow: React.FC<SwitchRowProps> = ({
  id,
  label,
  hint,
  checked,
  disabled = false,
  onChange,
}) => {
  return (
    <label
      htmlFor={id}
      className={`flex items-center justify-between gap-3 rounded-md border px-3 py-1.5 transition-colors ${
        disabled
          ? 'cursor-not-allowed border-slate-100 bg-slate-50 opacity-60'
          : checked
          ? 'cursor-pointer border-navy-700/30 bg-navy-50/60'
          : 'cursor-pointer border-slate-200 bg-white hover:border-slate-300'
      }`}
    >
      <div className="min-w-0">
        <div className="truncate text-xs font-medium text-slate-800">{label}</div>
        <div className="truncate text-[11px] text-slate-500">{hint}</div>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked && !disabled}
        disabled={disabled}
        onClick={() => !disabled && onChange(!checked)}
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-700/40 ${
          checked && !disabled ? 'bg-navy-700' : 'bg-slate-300'
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
            checked && !disabled ? 'translate-x-4.5' : 'translate-x-1'
          }`}
        />
      </button>
    </label>
  );
};
