import React, { useRef } from 'react';
import {
  Download,
  EyeOff,
  FileText,
  Printer,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';

interface AppHeaderProps {
  sobrietyMode: boolean;
  onToggleSobriety: () => void;
  issueCount: number;
  onOpenDespacho: () => void;
  onPrint: () => void;
  onLoadSample: () => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onRequestReset: () => void;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  sobrietyMode,
  onToggleSobriety,
  issueCount,
  onOpenDespacho,
  onPrint,
  onLoadSample,
  onExportJson,
  onImportJson,
  onRequestReset,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportJson(file);
      e.target.value = '';
    }
  };

  return (
    <header className="print:hidden border-b border-slate-200 bg-white">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        {/* Primary top bar */}
        <div className="flex h-15 items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-navy-700 text-white">
              <ShieldCheck className="h-4.5 w-4.5" strokeWidth={2} />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-sm sm:text-[15px] font-semibold tracking-tight text-slate-900">
                Checklist Tático de Contratações
              </h1>
              <p className="hidden sm:block truncate text-[11px] text-slate-500">
                Lei nº 14.133/2021 · Instrução e Revisão Processual TJCE
              </p>
            </div>
          </div>

          {/* Primary deliverables & sobriety toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleSobriety}
              aria-pressed={sobrietyMode}
              title={
                sobrietyMode
                  ? 'Desativar Modo Sobriedade (reativar selos e animações)'
                  : 'Ativar Modo Sobriedade (visual 100% corporativo minimalista)'
              }
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-700/40 ${
                sobrietyMode
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              {sobrietyMode ? (
                <EyeOff className="h-3.5 w-3.5" />
              ) : (
                <Sparkles className="h-3.5 w-3.5 text-navy-700" />
              )}
              <span className="hidden md:inline">
                {sobrietyMode ? 'Sobriedade Ativa' : 'Modo Sobriedade'}
              </span>
            </button>

            <button
              type="button"
              onClick={onPrint}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-700/40"
            >
              <Printer className="h-3.5 w-3.5 text-slate-500" />
              <span className="hidden sm:inline">Exportar p/ Autos</span>
            </button>

            <button
              type="button"
              onClick={onOpenDespacho}
              className="inline-flex items-center gap-1.5 rounded-md bg-navy-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-navy-800 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-700/50 focus-visible:ring-offset-1"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>
                {issueCount > 0 ? `Despacho (${issueCount})` : 'Gerar Despacho'}
              </span>
            </button>
          </div>
        </div>

        {/* Quiet workspace utility bar */}
        <div className="flex flex-wrap items-center justify-between gap-y-2 gap-x-6 border-t border-slate-100 py-2 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <button
              type="button"
              onClick={onLoadSample}
              className="inline-flex items-center gap-1.5 font-medium text-navy-700 hover:text-navy-900 hover:underline underline-offset-4 whitespace-nowrap transition-colors"
            >
              Carregar Exemplo Preenchido
            </button>
            <span className="text-slate-300 select-none" aria-hidden="true">
              ·
            </span>
            <button
              type="button"
              onClick={onExportJson}
              className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 whitespace-nowrap transition-colors"
            >
              <Download className="h-3.5 w-3.5 text-slate-400" />
              Exportar Backup (.json)
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 whitespace-nowrap transition-colors"
            >
              <Upload className="h-3.5 w-3.5 text-slate-400" />
              Importar (.json)
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Importar backup JSON"
            />
          </div>

          <button
            type="button"
            onClick={onRequestReset}
            className="inline-flex items-center gap-1 text-slate-500 hover:text-red-700 whitespace-nowrap transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Novo Processo (Limpar)
          </button>
        </div>
      </div>
    </header>
  );
};
