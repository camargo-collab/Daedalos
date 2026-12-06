import React, { useEffect, useState } from 'react';
import { Check, CheckCircle2, Copy, FileText, X } from 'lucide-react';
import {
  ChecklistItem,
  DespachoFormat,
  ItemResponse,
  ProcessMetadata,
  TriageConfig,
} from '../types/checklist';
import { generateDespachoText } from '../utils/checklistEngine';

interface DespachoModalProps {
  open: boolean;
  metadata: ProcessMetadata;
  triage: TriageConfig;
  activeItems: ChecklistItem[];
  responses: Record<string, ItemResponse>;
  onClose: () => void;
  onCopied: () => void;
}

export const DespachoModal: React.FC<DespachoModalProps> = ({
  open,
  metadata,
  triage,
  activeItems,
  responses,
  onClose,
  onCopied,
}) => {
  const [format, setFormat] = useState<DespachoFormat>('formal');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const generated = generateDespachoText(
    metadata,
    triage,
    activeItems,
    responses,
    format
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generated.text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = generated.text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    onCopied();
    window.setTimeout(() => setCopied(false), 2200);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="despacho-modal-title"
      className="print:hidden fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              {generated.isConformityCertificate ? (
                <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-700" />
              ) : (
                <FileText className="h-4.5 w-4.5 shrink-0 text-navy-700" />
              )}
              <h2
                id="despacho-modal-title"
                className="text-base font-semibold text-slate-900"
              >
                {generated.title}
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              {generated.isConformityCertificate
                ? 'Nenhuma pendência (N ou EP) identificada nos itens avaliados — gerada certidão de conformidade.'
                : `${generated.issueCount} ${
                    generated.issueCount === 1
                      ? 'item marcado'
                      : 'itens marcados'
                  } como Não (N) ou Em Parte (EP), agrupados por Portão com folha/doc. e base legal.`}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Format Toggle Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/80 px-5 py-2.5">
          <div
            role="group"
            aria-label="Formato do texto gerado"
            className="inline-flex rounded-md border border-slate-200 bg-white p-0.5"
          >
            <button
              type="button"
              onClick={() => setFormat('formal')}
              className={`rounded-[4px] px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                format === 'formal'
                  ? 'bg-navy-700 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Despacho Formal (CPA / SEI)
            </button>
            <button
              type="button"
              onClick={() => setFormat('executivo')}
              className={`rounded-[4px] px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                format === 'executivo'
                  ? 'bg-navy-700 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Resumo Executivo
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              copied
                ? 'bg-emerald-700 text-white'
                : 'bg-navy-700 text-white hover:bg-navy-800'
            }`}
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>Texto copiado</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copiar texto completo</span>
              </>
            )}
          </button>
        </div>

        {/* Text Preview */}
        <div className="flex-1 overflow-y-auto p-5">
          <pre className="whitespace-pre-wrap break-words rounded-md border border-slate-200 bg-slate-50/70 p-4 font-sans text-[13px] leading-relaxed text-slate-800 select-all">
            {generated.text}
          </pre>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-white px-5 py-3 text-xs text-slate-500">
          <span>
            Dica: você pode preencher Nº do Processo, Área Demandante e Folhas para enriquecer automaticamente o despacho.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-slate-200 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 transition-colors shrink-0 ml-4"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
