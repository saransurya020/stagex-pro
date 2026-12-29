import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, FunctionSquare, XCircle } from 'lucide-react';
import { useProjectStore } from '../store/useProjectStore';

export const ValidationLedger: React.FC = () => {
  const { summary, setActiveFormulaTrace } = useProjectStore();
  const [filter, setFilter] = useState<'ALL' | 'FAIL' | 'WARN'>('ALL');

  const filtered = summary.issues.filter((i) => (filter === 'ALL' ? true : i.severity === filter));

  return (
    <section
      style={{
        height: 165,
        backgroundColor: 'var(--bg-panel)',
        borderTop: '1px solid var(--border-subtle)',
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0,
      }}
    >
      <div
        style={{
          padding: '6px 12px',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.03em' }}>
            VALIDATION LEDGER
          </span>
          <div style={{ display: 'flex', gap: 4 }}>
            {(['ALL', 'FAIL', 'WARN'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className="mono"
                style={{
                  padding: '2px 8px',
                  fontSize: 10,
                  fontWeight: 600,
                  borderRadius: 3,
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: filter === f ? 'var(--bg-elevated)' : 'transparent',
                  color: filter === f ? 'var(--accent-engineering)' : 'var(--text-secondary)',
                  cursor: 'pointer',
                }}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
        <span className="mono" style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
          {summary.mode === 'conceptual'
            ? 'CONCEPTUAL ESTIMATE · NOT FOR ENGINEERING SIGN-OFF'
            : summary.isExportableForEngineering
            ? 'READY FOR VERIFIED ENGINEERING EXPORT'
            : 'ENGINEERING SIGN-OFF BLOCKED'}
        </span>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '6px 12px', display: 'grid', gap: 4 }}>
        {filtered.length === 0 ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--status-verified)', fontSize: 12 }}>
            <CheckCircle2 size={14} /> All checks passing under current filter.
          </div>
        ) : (
          filtered.map((issue) => {
            const isFail = issue.severity === 'FAIL';
            const color = isFail ? 'var(--status-critical)' : 'var(--status-warning)';
            return (
              <div
                key={issue.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '5px 8px',
                  borderRadius: 4,
                  backgroundColor: 'var(--bg-elevated)',
                  borderLeft: `3px solid ${color}`,
                  fontSize: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {isFail ? <XCircle size={14} color={color} /> : <AlertTriangle size={14} color={color} />}
                  <span className="mono" style={{ fontSize: 10, fontWeight: 700, color }}>
                    [{issue.severity}] {issue.category}
                  </span>
                  <span style={{ fontWeight: 600 }}>{issue.title}</span>
                  <span style={{ color: 'var(--text-secondary)', fontSize: 11 }}>— {issue.detail}</span>
                </div>
                {issue.trace && (
                  <button
                    type="button"
                    onClick={() => setActiveFormulaTrace(issue.trace ?? null)}
                    style={{
                      background: 'transparent',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 3,
                      color: 'var(--accent-engineering)',
                      padding: '2px 6px',
                      fontSize: 10,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    <FunctionSquare size={11} /> Inspect ƒx
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
