import React from 'react';
import {
  ChecklistItem,
  GateNumber,
  ItemResponse,
  ProcessMetadata,
  TriageConfig,
} from '../types/checklist';
import {
  getGateMeta,
  OBJETO_LABELS,
  RITO_LABELS,
} from '../utils/checklistEngine';

interface PrintReportViewProps {
  metadata: ProcessMetadata;
  triage: TriageConfig;
  activeItems: ChecklistItem[];
  responses: Record<string, ItemResponse>;
}

const PRINT_STATUS_TEXT: Record<Exclude<ItemResponse['status'], null>, string> = {
  S: 'Sim',
  N: 'Não',
  EP: 'Em Parte',
  NA: 'N/A',
};

export const PrintReportView: React.FC<PrintReportViewProps> = ({
  metadata,
  triage,
  activeItems,
  responses,
}) => {
  const generatedAt = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const activeTriggers = [
    triage.srp ? 'Sistema de Registro de Preços (SRP)' : null,
    triage.vigenciaMaior12Meses ? 'Vigência > 12 meses' : null,
    triage.loteMenor80k && triage.rito === 'licitacao'
      ? 'Lote/item < R$ 80 mil (ME/EPP)'
      : null,
  ].filter(Boolean);

  const gates: GateNumber[] = [1, 2, 3];

  return (
    <div className="hidden print:block text-slate-950">
      {/* Official Institutional Header */}
      <div className="border-b-2 border-slate-900 pb-3 mb-4">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-700">
          Tribunal de Justiça do Estado do Ceará — TJCE
        </div>
        <h1 className="mt-0.5 text-base font-bold text-slate-950">
          Checklist de Conformidade da Instrução Processual — Lei nº 14.133/2021
        </h1>
        <div className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 text-[10pt]">
          <div>
            <strong>Processo nº:</strong>{' '}
            <span className="font-mono">
              {metadata.numeroProcesso.trim() || 'Não informado'}
            </span>
          </div>
          <div>
            <strong>Data da emissão:</strong>{' '}
            <span className="font-mono">{generatedAt}</span>
          </div>
          <div>
            <strong>Área Demandante:</strong>{' '}
            {metadata.areaDemandante.trim() || 'Não informada'}
          </div>
          <div>
            <strong>Rito / Objeto:</strong> {RITO_LABELS[triage.rito]} —{' '}
            {OBJETO_LABELS[triage.objeto]}
          </div>
          <div className="col-span-2">
            <strong>Objeto Resumido:</strong>{' '}
            {metadata.objetoResumido.trim() || 'Não informado'}
          </div>
          {activeTriggers.length > 0 && (
            <div className="col-span-2">
              <strong>Gatilhos aplicáveis:</strong> {activeTriggers.join(' · ')}
            </div>
          )}
        </div>
      </div>

      {/* Official 4-Column Table */}
      <table className="w-full border-collapse border border-slate-400 text-[9pt]">
        <thead>
          <tr className="bg-slate-100 text-left">
            <th className="w-[48%] border border-slate-400 px-2.5 py-2 font-semibold">
              Atos Administrativos e Documentos
            </th>
            <th className="w-[10%] border border-slate-400 px-2 py-2 text-center font-semibold">
              Status
            </th>
            <th className="w-[14%] border border-slate-400 px-2 py-2 font-semibold">
              Folha/Doc.
            </th>
            <th className="w-[28%] border border-slate-400 px-2.5 py-2 font-semibold">
              Observação
            </th>
          </tr>
        </thead>
        <tbody>
          {gates.map((g) => {
            const gateItems = activeItems.filter((it) => it.gate === g);
            if (gateItems.length === 0) return null;
            const gateMeta = getGateMeta(g, triage.rito);

            return (
              <React.Fragment key={g}>
                <tr className="bg-slate-200/70">
                  <td
                    colSpan={4}
                    className="border border-slate-400 px-2.5 py-1.5 font-bold text-slate-950"
                  >
                    {gateMeta.label} — {gateMeta.subtitle}
                  </td>
                </tr>
                {gateItems.map((item, idx) => {
                  const resp = responses[item.id] ?? {
                    status: null,
                    docRef: '',
                    observation: '',
                  };
                  const statusLabel = resp.status
                    ? PRINT_STATUS_TEXT[resp.status]
                    : '—';

                  return (
                    <tr key={item.id}>
                      <td className="border border-slate-400 px-2.5 py-1.5 align-top">
                        <div className="font-medium text-slate-950">
                          {idx + 1}. {item.title}
                        </div>
                        <div className="mt-0.5 text-[8pt] text-slate-600">
                          {item.legalBasis}
                        </div>
                      </td>
                      <td className="border border-slate-400 px-2 py-1.5 text-center align-top font-semibold">
                        {statusLabel}
                      </td>
                      <td className="border border-slate-400 px-2 py-1.5 align-top font-mono text-[8.5pt]">
                        {resp.docRef.trim() || '—'}
                      </td>
                      <td className="border border-slate-400 px-2.5 py-1.5 align-top text-[8.5pt]">
                        {resp.observation.trim() || '—'}
                      </td>
                    </tr>
                  );
                })}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>

      {/* Official Legend & Signature Block */}
      <div className="print-avoid-break mt-5 text-[8.5pt] text-slate-700">
        <p>
          <strong>Legenda de Status:</strong> Sim = Conforme · Não = Inconforme /
          Pendente · Em Parte = Atendido parcialmente (requer ajuste) · N/A = Não
          se aplica ao caso concreto · — = Não verificado.
        </p>

        <div className="mt-10 grid grid-cols-2 gap-12 pt-4 text-center">
          <div>
            <div className="border-t border-slate-700 pt-1.5 font-medium text-slate-900">
              Servidor(a) Responsável pela Conferência
            </div>
            <div className="text-[8pt] text-slate-600">
              Matrícula / Unidade — TJCE
            </div>
          </div>
          <div>
            <div className="border-t border-slate-700 pt-1.5 font-medium text-slate-900">
              Ciência / Revisão da Chefia Imediata
            </div>
            <div className="text-[8pt] text-slate-600">Fortaleza/CE, {generatedAt}</div>
          </div>
        </div>
      </div>
    </div>
  );
};
