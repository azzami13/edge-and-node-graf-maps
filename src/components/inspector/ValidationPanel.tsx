import type { ValidationReport } from '../../types/graph';

const SEVERITY_COLOR: Record<string, string> = {
  error: 'text-red-400',
  warning: 'text-amber-400',
  info: 'text-slate-400',
};

export function ValidationPanel({ report }: { report: ValidationReport }) {
  return (
    <details className="border-b border-slate-800 p-3" open>
      <summary className="cursor-pointer text-xs font-semibold uppercase tracking-wide text-slate-400">
        Validation ({report.totalErrors} error, {report.totalWarnings} warning)
      </summary>
      <div className="mt-2 max-h-56 space-y-1 overflow-y-auto text-[11px]">
        {report.issues.map((issue) => (
          <div key={issue.ruleId} className="flex items-center justify-between gap-2">
            <span className="text-slate-400">{issue.ruleLabel}</span>
            <span className={`font-mono ${SEVERITY_COLOR[issue.severity]}`}>{issue.count}</span>
          </div>
        ))}
      </div>
    </details>
  );
}
