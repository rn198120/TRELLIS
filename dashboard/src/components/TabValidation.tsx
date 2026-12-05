import React from 'react';
import { CheckCircle2, XCircle, MinusCircle, Clock, RefreshCw, Terminal } from 'lucide-react';
import type { ValidationReport } from '../types';

interface TabValidationProps {
  report: ValidationReport | null;
  loading: boolean;
  onRefresh: () => void;
}

export const TabValidation: React.FC<TabValidationProps> = ({
  report,
  loading,
  onRefresh,
}) => {
  if (!report) {
    return (
      <div className="lab-panel p-6 text-sm text-[var(--text-secondary)]">
        Running validation checks...
      </div>
    );
  }

  const badgeFor = (status: string) => {
    switch (status) {
      case 'PASSED':
        return (
          <span className="inline-flex items-center gap-1 rounded border border-[var(--success)] bg-[rgba(52,211,153,0.12)] px-2 py-0.5 text-[11px] font-semibold text-[var(--success)]">
            <CheckCircle2 className="h-3 w-3" /> PASSED
          </span>
        );
      case 'FAILED':
        return (
          <span className="inline-flex items-center gap-1 rounded border border-[var(--error)] bg-[rgba(248,113,113,0.12)] px-2 py-0.5 text-[11px] font-semibold text-[var(--error)]">
            <XCircle className="h-3 w-3" /> FAILED
          </span>
        );
      case 'SKIPPED':
        return (
          <span className="inline-flex items-center gap-1 rounded border border-[var(--warning)] bg-[rgba(251,191,36,0.12)] px-2 py-0.5 text-[11px] font-semibold text-[var(--warning)]">
            <MinusCircle className="h-3 w-3" /> SKIPPED
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
            <Clock className="h-3 w-3" /> NOT EXECUTED
          </span>
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* Summary Strip */}
      <div className="lab-panel flex flex-wrap items-center justify-between gap-4 p-4">
        <div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Automated Verification & MATLAB Cross-Check Status
          </h3>
          <p className="text-xs text-[var(--text-secondary)]">
            Last verified: <span className="font-mono-tech">{report.generated_at}</span>. Unexecuted or dependency-blocked checks are reported honestly.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="font-mono-tech flex items-center gap-3 text-xs">
            <span className="text-[var(--success)]">Passed: {report.summary.passed}</span>
            <span className="text-[var(--error)]">Failed: {report.summary.failed}</span>
            <span className="text-[var(--warning)]">Skipped: {report.summary.skipped}</span>
            <span className="text-[var(--text-muted)]">Not Run: {report.summary.not_executed}</span>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Re-Run Checks
          </button>
        </div>
      </div>

      {/* Separated Current-Host vs Saved Historical MATLAB Evidence Banner */}
      <div
        className={`lab-panel p-4 ${
          report.environment.saved_matlab_all_passed && report.environment.saved_comm_toolbox_validated
            ? 'border-[var(--success)]'
            : report.environment.saved_matlab_evidence_present
            ? 'border-[var(--accent-primary)]'
            : 'border-[var(--warning)]'
        }`}
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="lab-surface space-y-1 p-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              <Terminal className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              <span>Current Computer MATLAB Availability</span>
            </div>
            <div className="font-mono-tech text-xs text-[var(--text-primary)]">
              Local MATLAB Detected:{' '}
              <span
                className={
                  report.environment.local_matlab_detected
                    ? 'font-semibold text-[var(--success)]'
                    : 'font-semibold text-[var(--warning)]'
                }
              >
                {report.environment.local_matlab_detected
                  ? `YES (${report.environment.local_matlab_count} installation(s))`
                  : 'NO'}
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              {report.environment.local_matlab_note}
            </p>
          </div>

          <div className="lab-surface space-y-1 p-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--success)]" />
              <span>Saved Historical MATLAB Validation Evidence</span>
            </div>
            <div className="font-mono-tech text-xs text-[var(--text-primary)]">
              Saved Evidence:{' '}
              <span
                className={
                  report.environment.saved_matlab_all_passed
                    ? 'font-semibold text-[var(--success)]'
                    : 'font-semibold text-[var(--warning)]'
                }
              >
                {report.environment.saved_matlab_evidence_present
                  ? `${report.environment.saved_matlab_version ?? 'MATLAB'} (${
                      report.environment.saved_matlab_generated_at ?? 'verified'
                    })`
                  : 'None'}
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              {report.environment.matlab_status_reason}
            </p>
          </div>
        </div>
      </div>

      {/* Detailed Check Table */}
      <div className="lab-panel overflow-x-auto p-4">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
              <th className="py-2 pr-3">ID</th>
              <th className="py-2 pr-3">Category</th>
              <th className="py-2 pr-3">Verification Check</th>
              <th className="py-2 pr-3">Status</th>
              <th className="py-2 pr-3">Expected</th>
              <th className="py-2">Observed Output</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {report.checks.map((chk) => (
              <tr key={chk.id}>
                <td className="font-mono-tech py-2.5 pr-3 text-[var(--text-secondary)]">{chk.id}</td>
                <td className="py-2.5 pr-3 font-medium text-[var(--text-primary)]">{chk.category}</td>
                <td className="py-2.5 pr-3 text-[var(--text-primary)]">
                  <div>{chk.name}</div>
                  {chk.notes && (
                    <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">{chk.notes}</div>
                  )}
                </td>
                <td className="py-2.5 pr-3">{badgeFor(chk.status)}</td>
                <td className="font-mono-tech py-2.5 pr-3 text-[11px] text-[var(--text-secondary)]">
                  {chk.expected}
                </td>
                <td className="font-mono-tech py-2.5 text-[11px] text-[var(--text-primary)]">
                  {chk.observed}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
