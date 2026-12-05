import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface BitStripProps {
  label: string;
  bits: number[];
  errorIndices?: number[];
  correctedIndices?: number[];
  tailStartIndex?: number;
  groupSize?: number;
  clickable?: boolean;
  onToggleBit?: (index: number) => void;
  pageSize?: number;
  badge?: string;
}

export const BitStrip: React.FC<BitStripProps> = ({
  label,
  bits,
  errorIndices = [],
  correctedIndices = [],
  tailStartIndex,
  groupSize = 0,
  clickable = false,
  onToggleBit,
  pageSize = 48,
  badge,
}) => {
  const [page, setPage] = useState(0);
  const errorSet = new Set(errorIndices);
  const correctedSet = new Set(correctedIndices);

  const totalPages = Math.max(1, Math.ceil(bits.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const startIdx = safePage * pageSize;
  const endIdx = Math.min(bits.length, startIdx + pageSize);
  const visibleBits = bits.slice(startIdx, endIdx);

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
            {label}
          </span>
          <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
            ({bits.length} bits)
          </span>
          {badge && (
            <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono-tech text-[11px] text-[var(--text-secondary)]">
              {badge}
            </span>
          )}
        </div>

        {totalPages > 1 && (
          <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={safePage === 0}
              className="rounded border border-[var(--border-subtle)] p-0.5 hover:bg-[var(--bg-hover)] disabled:opacity-40"
              aria-label="Previous bits page"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="font-mono-tech text-[11px]">
              {startIdx}..{endIdx - 1}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={safePage >= totalPages - 1}
              className="rounded border border-[var(--border-subtle)] p-0.5 hover:bg-[var(--bg-hover)] disabled:opacity-40"
              aria-label="Next bits page"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1">
        {visibleBits.map((bit, localIdx) => {
          const idx = startIdx + localIdx;
          const isError = errorSet.has(idx);
          const isCorrected = correctedSet.has(idx);
          const isTail = tailStartIndex !== undefined && idx >= tailStartIndex;
          const addPairGap = groupSize > 0 && localIdx > 0 && idx % groupSize === 0;

          let cellStyle =
            'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)]';
          if (isError) {
            cellStyle =
              'border-[var(--error)] bg-[rgba(248,113,113,0.16)] text-[var(--error)] font-semibold';
          } else if (isCorrected) {
            cellStyle =
              'border-[var(--success)] bg-[rgba(52,211,153,0.15)] text-[var(--success)] font-semibold';
          } else if (isTail) {
            cellStyle =
              'border-[var(--accent-secondary)] bg-[rgba(129,140,248,0.12)] text-[var(--accent-secondary)]';
          }

          return (
            <React.Fragment key={idx}>
              {addPairGap && <span className="w-1.5" aria-hidden="true" />}
              <button
                type="button"
                disabled={!clickable}
                onClick={() => clickable && onToggleBit?.(idx)}
                title={`Bit #${idx}${isTail ? ' (tail)' : ''}${isError ? ' — ERROR' : ''}${clickable ? ' (click to flip)' : ''}`}
                className={`font-mono-tech inline-flex h-7 w-7 items-center justify-center rounded border text-xs transition-colors ${cellStyle} ${
                  clickable
                    ? 'cursor-pointer hover:border-[var(--accent-primary)]'
                    : 'cursor-default'
                }`}
              >
                {bit}
              </button>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
