import React from 'react';
import { Award, CheckCircle2, Lock, Shield, ShieldAlert, ShieldCheck } from 'lucide-react';
import { GateNumber, ShieldSummary } from '../types/checklist';

interface ShieldMeterProps {
  summary: ShieldSummary;
  sobrietyMode: boolean;
  recentlyUnlockedGate: GateNumber | null;
}

export const ShieldMeter: React.FC<ShieldMeterProps> = ({
  summary,
  sobrietyMode,
  recentlyUnlockedGate,
}) => {
  const stageStyles = {
    triagem: {
      bar: 'bg-slate-400',
      text: 'text-slate-700',
      surface: 'bg-slate-100 text-slate-700 border-slate-200',
      Icon: Shield,
    },
    risco_alto: {
      bar: 'bg-red-600',
      text: 'text-red-700',
      surface: 'bg-red-50 text-red-700 border-red-200',
      Icon: ShieldAlert,
    },
    saneamento: {
      bar: 'bg-amber-600',
      text: 'text-amber-700',
      surface: 'bg-amber-50 text-amber-800 border-amber-200',
      Icon: Shield,
    },
    pronto_conjur: {
      bar: 'bg-navy-700',
      text: 'text-navy-700',
      surface: 'bg-navy-50 text-navy-800 border-navy-100',
      Icon: ShieldCheck,
    },
    blindado: {
      bar: 'bg-emerald-600',
      text: 'text-emerald-700',
      surface: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      Icon: ShieldCheck,
    },
  }[summary.stageId];

  const StageIcon = stageStyles.Icon;

  // Sobriety Mode: pure minimalist corporate status strip, zero badges/animations/gamified copy
  if (sobrietyMode) {
    return (
      <section
        aria-label="Progresso da Conferência"
        className="print:hidden rounded-lg border border-slate-200 bg-white px-4 py-3.5 sm:px-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-slate-700">
            <span className="font-semibold text-slate-900">
              Andamento da Conferência
            </span>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="font-mono tabular-nums text-slate-600">
              {summary.answeredCount}/{summary.totalActive} itens verificados
            </span>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="font-mono tabular-nums text-slate-600">
              {summary.issueCount} pendência(s) N/EP
            </span>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="font-mono tabular-nums text-slate-600">
              {summary.criticalBlockedCount + summary.criticalPendingCount} crítico(s) em aberto
            </span>
          </div>
          <span className="font-mono text-sm font-semibold tabular-nums text-slate-900">
            {summary.score}%
          </span>
        </div>

        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full bg-slate-800"
            style={{ width: `${summary.score}%` }}
          />
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Medidor de Blindagem Jurídica do Processo"
      className="print:hidden rounded-lg border border-slate-200 bg-white p-4 sm:p-5"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Shield score + evolutionary status */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-semibold text-slate-500">
              Blindagem Jurídica do Processo
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-semibold ${stageStyles.surface}`}
            >
              <StageIcon className="h-3.5 w-3.5 shrink-0" />
              <span>{summary.stageLabel}</span>
            </span>
          </div>

          <p className="mt-1 text-xs text-slate-600">
            {summary.stageDescription}
          </p>

          {/* Animated Progress Bar */}
          <div className="mt-3 flex items-center gap-3">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full transition-all duration-300 ease-out ${stageStyles.bar}`}
                style={{ width: `${summary.score}%` }}
              />
            </div>
            <span
              className={`font-mono text-base font-semibold tabular-nums ${stageStyles.text}`}
            >
              {summary.score}%
            </span>
          </div>

          {/* Clean unboxed inline summary counters */}
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 tabular-nums">
            <span>
              Conferidos:{' '}
              <strong className="font-mono font-semibold text-slate-700">
                {summary.answeredCount}/{summary.totalActive}
              </strong>
            </span>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <span>
              Bloqueantes pendentes:{' '}
              <strong
                className={`font-mono font-semibold ${
                  summary.criticalBlockedCount > 0
                    ? 'text-red-700'
                    : summary.criticalPendingCount > 0
                    ? 'text-slate-700'
                    : 'text-emerald-700'
                }`}
              >
                {summary.criticalBlockedCount + summary.criticalPendingCount}
              </strong>
            </span>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <span>
              Pendências (N/EP):{' '}
              <strong
                className={`font-mono font-semibold ${
                  summary.issueCount > 0 ? 'text-amber-700' : 'text-slate-700'
                }`}
              >
                {summary.issueCount}
              </strong>
            </span>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <span>
              Radar de Pegadinhas:{' '}
              <strong className="font-mono font-semibold text-amber-700">
                {summary.trapCount}
              </strong>
            </span>
          </div>
        </div>

        {/* Right: 3 Unlockable Phase Badges */}
        <div className="flex flex-col gap-1.5 border-t border-slate-100 pt-3 lg:w-[370px] lg:shrink-0 lg:border-t-0 lg:border-l lg:pl-5 lg:pt-0">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
            <span>Selos de Blindagem por Portão</span>
            <span className="font-mono tabular-nums text-slate-600">
              {[1, 2, 3].filter((g) => summary.gates[g as GateNumber].isBadgeUnlocked).length}/3
            </span>
          </div>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3 lg:grid-cols-1">
            {([1, 2, 3] as GateNumber[]).map((g) => {
              const gm = summary.gates[g];
              const isJustUnlocked = recentlyUnlockedGate === g;
              return (
                <div
                  key={g}
                  className={`flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-xs transition-all duration-300 ${
                    gm.isBadgeUnlocked
                      ? isJustUnlocked
                        ? 'border-emerald-400 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-500/20'
                        : 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                      : 'border-slate-200/80 bg-slate-50/70 text-slate-500'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {gm.isBadgeUnlocked ? (
                      <Award className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                    ) : (
                      <Lock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    )}
                    <span className="truncate font-medium">{gm.badgeName}</span>
                  </div>
                  <span className="font-mono text-[11px] tabular-nums shrink-0">
                    {gm.isBadgeUnlocked ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                        <CheckCircle2 className="h-3 w-3" />
                        OK
                      </span>
                    ) : (
                      `${gm.answered}/${gm.total}`
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
