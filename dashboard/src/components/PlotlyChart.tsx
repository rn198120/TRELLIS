import React, { useEffect, useRef, useState } from 'react';
import Plotly from 'plotly.js-dist-min';
import { Download, Maximize2, X } from 'lucide-react';
import type { ThemeMode } from '../types';

interface PlotlyChartProps {
  title: string;
  subtitle?: string;
  data: Plotly.Data[];
  layout: Partial<Plotly.Layout>;
  theme: ThemeMode;
  height?: number;
  filename?: string;
  headerRight?: React.ReactNode;
}

export const PlotlyChart: React.FC<PlotlyChartProps> = ({
  title,
  subtitle,
  data,
  layout,
  theme,
  height = 360,
  filename = 'trellis_chart',
  headerRight,
}) => {
  const plotRef = useRef<HTMLDivElement | null>(null);
  const modalRef = useRef<HTMLDivElement | null>(null);
  const [fullscreen, setFullscreen] = useState(false);

  const mergedLayout = (targetHeight: number): Partial<Plotly.Layout> => {
    const isDark = theme === 'dark';
    const textPrimary = isDark ? '#F4F4F5' : '#0F172A';
    const textSecondary = isDark ? '#A1A1AA' : '#475569';
    const gridColor = isDark ? 'rgba(161, 161, 170, 0.14)' : 'rgba(15, 23, 42, 0.10)';
    const zeroColor = isDark ? 'rgba(161, 161, 170, 0.25)' : 'rgba(15, 23, 42, 0.22)';

    return {
      autosize: true,
      height: targetHeight,
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: 'rgba(0,0,0,0)',
      font: {
        family: 'Inter, sans-serif',
        color: textPrimary,
        size: 12,
      },
      margin: { l: 74, r: 24, t: 18, b: 54 },
      ...layout,
      xaxis: {
        gridcolor: gridColor,
        zerolinecolor: zeroColor,
        tickfont: { family: 'JetBrains Mono, monospace', size: 11, color: textSecondary },
        title: { font: { size: 12, color: textSecondary } },
        ...(layout.xaxis || {}),
      },
      yaxis: {
        gridcolor: gridColor,
        zerolinecolor: zeroColor,
        tickfont: { family: 'JetBrains Mono, monospace', size: 11, color: textSecondary },
        title: { font: { size: 12, color: textSecondary } },
        ...(layout.yaxis || {}),
      },
      legend: {
        bgcolor: isDark ? 'rgba(17, 19, 24, 0.85)' : 'rgba(255, 255, 255, 0.90)',
        bordercolor: isDark ? '#272B36' : '#CBD5E1',
        borderwidth: 1,
        font: { size: 11, color: textPrimary },
        ...(layout.legend || {}),
      },
    };
  };

  useEffect(() => {
    if (!plotRef.current) return;
    Plotly.react(plotRef.current, data, mergedLayout(height), {
      responsive: true,
      displayModeBar: false,
    });
  }, [data, layout, theme, height]);

  useEffect(() => {
    if (!fullscreen || !modalRef.current) return;
    Plotly.react(modalRef.current, data, mergedLayout(620), {
      responsive: true,
      displayModeBar: true,
    });
  }, [fullscreen, data, layout, theme]);

  const handleDownload = async () => {
    const target = fullscreen ? modalRef.current : plotRef.current;
    if (!target) return;
    await Plotly.downloadImage(target, {
      format: 'png',
      width: 1600,
      height: 900,
      filename,
    });
  };

  return (
    <>
      <div className="lab-panel p-4">
        <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">{title}</h3>
            {subtitle && (
              <p className="text-xs text-[var(--text-secondary)]">{subtitle}</p>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            {headerRight}
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              title="Export high-resolution PNG"
            >
              <Download className="h-3.5 w-3.5" />
              <span>PNG</span>
            </button>
            <button
              type="button"
              onClick={() => setFullscreen(true)}
              className="inline-flex items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              title="Expand chart"
              aria-label="Expand chart"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
        <div ref={plotRef} className="w-full" />
      </div>

      {fullscreen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-6">
          <div className="lab-panel flex w-full max-w-6xl flex-col p-5">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-[var(--text-primary)]">{title}</h3>
                {subtitle && (
                  <p className="text-xs text-[var(--text-secondary)]">{subtitle}</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs text-[var(--text-primary)]"
                >
                  <Download className="h-3.5 w-3.5" /> Export PNG
                </button>
                <button
                  type="button"
                  onClick={() => setFullscreen(false)}
                  className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  aria-label="Close fullscreen chart"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div ref={modalRef} className="w-full" />
          </div>
        </div>
      )}
    </>
  );
};
