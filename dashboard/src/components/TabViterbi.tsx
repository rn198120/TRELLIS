import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Flag,
  Pause,
  Play,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Move,
} from 'lucide-react';
import type { DecodeResult, SimulationResult, ViewMode, ViterbiCandidate } from '../types';

interface TabViterbiProps {
  sim: SimulationResult | null;
  viewMode: ViewMode;
  onDecodeCustom: (rxBits: string) => Promise<DecodeResult>;
}

const STATE_LABELS = ['00', '01', '10', '11'];
const WINDOW_SIZE = 10;

export const TabViterbi: React.FC<TabViterbiProps> = ({
  sim,
  viewMode,
  onDecodeCustom,
}) => {
  const [customDecoder, setCustomDecoder] = useState<DecodeResult | null>(null);
  const [rxInput, setRxInput] = useState<string>('');
  const [decodeErr, setDecodeErr] = useState<string | null>(null);

  const dec = customDecoder ?? sim?.decoder ?? null;

  // Step index 0..num_steps (0 = initial state only, 1..num_steps = after step t, num_steps+1 = final traceback highlighted)
  const [activeStep, setActiveStep] = useState<number>(dec ? dec.num_steps + 1 : 0);
  const [playing, setPlaying] = useState<boolean>(false);
  const [speedMs, setSpeedMs] = useState<number>(1000);
  const [windowStart, setWindowStart] = useState<number>(0);

  // Interactive hover/selection inspector
  const [hoveredBranch, setHoveredBranch] = useState<{
    stepIndex: number;
    toState: string;
    cand: ViterbiCandidate;
    receivedPair: string;
  } | null>(null);

  // Pan & Zoom state
  const [zoom, setZoom] = useState<number>(1.0);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  // Sync when upstream simulation updates
  useEffect(() => {
    if (sim?.decoder) {
      setCustomDecoder(null);
      setRxInput(sim.decoder.received_grouped);
      setActiveStep(sim.decoder.num_steps + 1);
      setWindowStart(0);
      setPlaying(false);
    }
  }, [sim]);

  // Keep active step visible inside trellis viewing window
  useEffect(() => {
    if (!dec) return;
    const stepCol = Math.min(Math.max(0, activeStep - 1), Math.max(0, dec.num_steps - 1));
    if (stepCol < windowStart) {
      setWindowStart(stepCol);
    } else if (stepCol >= windowStart + WINDOW_SIZE) {
      setWindowStart(Math.max(0, stepCol - WINDOW_SIZE + 1));
    }
  }, [activeStep, dec]);

  useEffect(() => {
    if (!playing || !dec) return;
    const maxStage = dec.num_steps + 1;
    const timer = window.setInterval(() => {
      setActiveStep((prev) => {
        if (prev >= maxStage) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, speedMs);
    return () => window.clearInterval(timer);
  }, [playing, speedMs, dec]);

  const handleDecodeManual = async () => {
    try {
      setDecodeErr(null);
      setPlaying(false);
      const res = await onDecodeCustom(rxInput);
      setCustomDecoder(res);
      setActiveStep(res.num_steps + 1);
      setWindowStart(0);
    } catch (err) {
      setDecodeErr(err instanceof Error ? err.message : 'Invalid received bit sequence.');
    }
  };

  if (!dec) {
    return (
      <div className="lab-panel p-6 text-sm text-[var(--text-secondary)]">
        Run a simulation from System Overview or enter a received bit sequence to visualize the Viterbi trellis.
      </div>
    );
  }

  const maxStage = dec.num_steps + 1;
  const showTraceback = activeStep >= maxStage;
  const inspectedStepIdx = Math.min(Math.max(0, activeStep - 1), dec.num_steps - 1);
  const currentStepObj = activeStep > 0 ? dec.steps[inspectedStepIdx] : null;

  const visibleStepsCount = Math.min(WINDOW_SIZE, dec.num_steps - windowStart);
  const windowEnd = windowStart + visibleStepsCount;

  // Trellis SVG layout geometry
  const colSpacing = 138;
  const leftMargin = 80;
  const rowY = [78, 158, 238, 318];
  const svgWidth = Math.max(760, leftMargin * 2 + visibleStepsCount * colSpacing);
  const svgHeight = 382;

  const tbEdgeSet = new Set(
    dec.traceback_transitions.map((tr) => `${tr.step_index}:${tr.from_state}->${tr.to_state}`)
  );

  return (
    <div className="space-y-4">
      {/* Top Bar: Received Input + Playback + Color Legend */}
      <div className="lab-panel flex flex-wrap items-end justify-between gap-3 p-4">
        <div className="flex flex-wrap items-end gap-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Received Hard-Decision Bit Pairs (Terminated R=1/2)
            </label>
            <div className="flex flex-wrap gap-1.5">
              <input
                type="text"
                value={rxInput}
                onChange={(e) => setRxInput(e.target.value)}
                className="font-mono-tech w-64 rounded border border-[var(--border-subtle)] bg-[var(--bg-main)] px-2.5 py-1.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => void handleDecodeManual()}
                className="rounded bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-[#09090B] hover:opacity-90"
              >
                Decode
              </button>
              <button
                type="button"
                onClick={() => {
                  const sample = '11 00 00 01 01 11';
                  setRxInput(sample);
                  void onDecodeCustom(sample).then((r) => {
                    setCustomDecoder(r);
                    setActiveStep(r.num_steps + 1);
                    setWindowStart(0);
                    setDecodeErr(null);
                  });
                }}
                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono-tech text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                title="Load 1011 with 1 bit error at index 2"
              >
                1011 (1-err)
              </button>
            </div>
          </div>
          {decodeErr && (
            <span className="text-xs font-medium text-[var(--error)]">{decodeErr}</span>
          )}
        </div>

        {/* Step Navigation & Playback */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setActiveStep((s) => Math.max(0, s - 1));
            }}
            disabled={activeStep <= 0}
            className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Prev
          </button>

          <button
            type="button"
            onClick={() => {
              if (activeStep >= maxStage && !playing) {
                setActiveStep(0);
              }
              setPlaying((p) => !p);
            }}
            className="inline-flex items-center gap-1 rounded bg-[var(--accent-secondary)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{playing ? 'Pause' : 'Play ACS'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setActiveStep((s) => Math.min(maxStage, s + 1));
            }}
            disabled={activeStep >= maxStage}
            className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] disabled:opacity-40"
          >
            Next <ChevronRight className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setActiveStep(maxStage);
            }}
            className="inline-flex items-center gap-1 rounded border border-[var(--success)] bg-[rgba(52,211,153,0.12)] px-2.5 py-1.5 text-xs font-medium text-[var(--success)]"
          >
            <Flag className="h-3.5 w-3.5" /> Traceback
          </button>

          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setActiveStep(0);
              setWindowStart(0);
            }}
            className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>

          <input
            type="range"
            min={350}
            max={1800}
            step={150}
            value={2150 - speedMs}
            onChange={(e) => setSpeedMs(2150 - Number(e.target.value))}
            className="w-16 accent-[var(--accent-primary)]"
            title="Playback speed"
            aria-label="Viterbi animation speed"
          />
        </div>
      </div>

      {/* Interactive Pan/Zoom Trellis Canvas */}
      <div className="lab-panel p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="font-semibold text-[var(--text-primary)]">
              4-State Viterbi Trellis{' '}
              <span className="font-mono-tech font-normal text-[var(--text-secondary)]">
                (Steps {windowStart + 1}..{windowEnd} of {dec.num_steps})
              </span>
            </span>

            {/* Legend */}
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-4 bg-[#34D399]" /> Final Traceback
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-4 bg-[#38BDF8]" /> Selected Survivor
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-4 bg-[#FBBF24]" /> Active Step ACS
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-4 border-t border-dashed border-[var(--text-muted)]" /> Pruned Branch
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {dec.num_steps > WINDOW_SIZE && (
              <div className="mr-2 flex items-center gap-1">
                <button
                  type="button"
                  disabled={windowStart === 0}
                  onClick={() => setWindowStart((w) => Math.max(0, w - 4))}
                  className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-xs disabled:opacity-40"
                >
                  ← Earlier
                </button>
                <button
                  type="button"
                  disabled={windowEnd >= dec.num_steps}
                  onClick={() => setWindowStart((w) => Math.min(dec.num_steps - WINDOW_SIZE, w + 4))}
                  className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-xs disabled:opacity-40"
                >
                  Later →
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.15).toFixed(2)))}
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              aria-label="Zoom out trellis"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="font-mono-tech w-11 text-center text-[11px] text-[var(--text-secondary)]">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.75, +(z + 0.15).toFixed(2)))}
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              aria-label="Zoom in trellis"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setZoom(1.0);
                setPan({ x: 0, y: 0 });
              }}
              className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <Move className="h-3 w-3" /> Fit
            </button>
          </div>
        </div>

        {/* SVG Viewport */}
        <div
          className="relative overflow-hidden rounded border border-[var(--border-subtle)] bg-[var(--bg-main)]"
          style={{ cursor: dragRef.current.active ? 'grabbing' : 'grab' }}
          onMouseDown={(e) => {
            dragRef.current = {
              active: true,
              startX: e.clientX,
              startY: e.clientY,
              origX: pan.x,
              origY: pan.y,
            };
          }}
          onMouseMove={(e) => {
            if (!dragRef.current.active) return;
            setPan({
              x: dragRef.current.origX + (e.clientX - dragRef.current.startX),
              y: dragRef.current.origY + (e.clientY - dragRef.current.startY),
            });
          }}
          onMouseUp={() => {
            dragRef.current.active = false;
          }}
          onMouseLeave={() => {
            dragRef.current.active = false;
          }}
        >
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full select-none"
            style={{
              minHeight: '340px',
              maxHeight: '460px',
            }}
          >
            <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
              {/* Left State Row Labels */}
              {STATE_LABELS.map((lbl, sIdx) => (
                <text
                  key={`row-${lbl}`}
                  x={22}
                  y={rowY[sIdx] + 4}
                  fill="var(--text-secondary)"
                  fontSize="12"
                  fontWeight="600"
                  className="font-mono-tech"
                >
                  {lbl}
                </text>
              ))}

              {/* Step Header Labels */}
              {Array.from({ length: visibleStepsCount }, (_, localT) => {
                const t = windowStart + localT;
                const st = dec.steps[t];
                const midX = leftMargin + (localT + 0.5) * colSpacing;
                const isCurr = activeStep === t + 1;
                return (
                  <g key={`hdr-${t}`}>
                    <text
                      x={midX}
                      y={22}
                      textAnchor="middle"
                      fill={isCurr ? '#FBBF24' : 'var(--text-secondary)'}
                      fontSize="11"
                      fontWeight="600"
                      className="font-mono-tech"
                    >
                      t={t + 1} {t >= dec.num_steps - 2 && dec.terminated ? '(tail)' : ''}
                    </text>
                    <text
                      x={midX}
                      y={38}
                      textAnchor="middle"
                      fill={isCurr ? '#FBBF24' : 'var(--text-primary)'}
                      fontSize="12"
                      fontWeight="700"
                      className="font-mono-tech"
                    >
                      Rx: {st.received_pair}
                    </text>
                  </g>
                );
              })}

              {/* Edges for steps up to activeStep */}
              {Array.from({ length: visibleStepsCount }, (_, localT) => {
                const t = windowStart + localT;
                if (t + 1 > activeStep) return null;
                const st = dec.steps[t];
                const x1 = leftMargin + localT * colSpacing;
                const x2 = leftMargin + (localT + 1) * colSpacing;
                const isActiveStepEdge = activeStep === t + 1;

                return st.states.map((sDet) =>
                  sDet.candidates.map((cand) => {
                    if (!cand.reachable) return null;
                    const y1 = rowY[cand.prev_state];
                    const y2 = rowY[sDet.state];
                    const isTb = showTraceback && tbEdgeSet.has(`${t}:${cand.prev_state}->${sDet.state}`);
                    const isSurv = cand.selected;

                    let stroke = 'var(--trellis-rejected)';
                    let strokeWidth = 1.4;
                    let dash = '4 4';
                    let opacity = 0.55;

                    if (isTb) {
                      stroke = '#34D399';
                      strokeWidth = 3.4;
                      dash = '';
                      opacity = 1;
                    } else if (isActiveStepEdge) {
                      stroke = isSurv ? '#38BDF8' : '#FBBF24';
                      strokeWidth = isSurv ? 2.6 : 1.7;
                      dash = isSurv ? '' : '5 3';
                      opacity = isSurv ? 1 : 0.85;
                    } else if (isSurv) {
                      stroke = '#38BDF8';
                      strokeWidth = 2.1;
                      dash = '';
                      opacity = 0.88;
                    }

                    // Position branch label cleanly away from nodes
                    const frac = cand.prev_state < sDet.state ? 0.62 : 0.38;
                    const lx = x1 + (x2 - x1) * frac;
                    const ly = y1 + (y2 - y1) * frac + (cand.prev_state === sDet.state ? -10 : 0);

                    return (
                      <g
                        key={`edge-${t}-${cand.prev_state}-${sDet.state}`}
                        className="cursor-pointer"
                        onMouseEnter={() =>
                          setHoveredBranch({
                            stepIndex: t,
                            toState: sDet.state_label,
                            cand,
                            receivedPair: st.received_pair,
                          })
                        }
                      >
                        <line
                          x1={x1}
                          y1={y1}
                          x2={x2}
                          y2={y2}
                          stroke={stroke}
                          strokeWidth={strokeWidth}
                          strokeDasharray={dash || undefined}
                          opacity={opacity}
                        />
                        {(isTb || isSurv || isActiveStepEdge) && (
                          <g>
                            <rect
                              x={lx - 26}
                              y={ly - 9}
                              width={52}
                              height={16}
                              rx={3}
                              fill="var(--bg-main)"
                              stroke={stroke}
                              strokeWidth={0.7}
                              opacity={0.94}
                            />
                            <text
                              x={lx}
                              y={ly + 3}
                              textAnchor="middle"
                              fill={stroke}
                              fontSize="9.5"
                              fontWeight={isTb || isSurv ? '700' : '500'}
                              className="font-mono-tech"
                            >
                              {cand.expected_pair}·d{cand.branch_metric}
                            </text>
                          </g>
                        )}
                      </g>
                    );
                  })
                );
              })}

              {/* State Nodes */}
              {Array.from({ length: visibleStepsCount + 1 }, (_, localCol) => {
                const tCol = windowStart + localCol;
                if (tCol > activeStep) return null;
                const x = leftMargin + localCol * colSpacing;
                const pms =
                  tCol === 0
                    ? dec.steps[0].prev_path_metrics
                    : dec.steps[tCol - 1].new_path_metrics;

                return STATE_LABELS.map((lbl, sIdx) => {
                  const y = rowY[sIdx];
                  const pmVal = pms[sIdx];
                  const isTbNode = showTraceback && dec.traceback_states[tCol] === sIdx;
                  const isReachable = pmVal !== null;

                  const stroke = isTbNode
                    ? '#34D399'
                    : isReachable
                    ? '#38BDF8'
                    : 'var(--border-subtle)';
                  const fill = isTbNode
                    ? 'var(--node-tb-fill)'
                    : isReachable
                    ? 'var(--bg-elevated)'
                    : 'var(--bg-secondary)';

                  return (
                    <g key={`node-${tCol}-${sIdx}`}>
                      <circle
                        cx={x}
                        cy={y}
                        r={22}
                        fill={fill}
                        stroke={stroke}
                        strokeWidth={isTbNode ? 2.8 : 1.6}
                      />
                      <text
                        x={x}
                        y={y - 3}
                        textAnchor="middle"
                        fill="var(--text-primary)"
                        fontSize="10.5"
                        fontWeight="700"
                        className="font-mono-tech"
                      >
                        {lbl}
                      </text>
                      <text
                        x={x}
                        y={y + 11}
                        textAnchor="middle"
                        fill={isTbNode ? '#34D399' : isReachable ? '#38BDF8' : 'var(--text-muted)'}
                        fontSize="10"
                        fontWeight="600"
                        className="font-mono-tech"
                      >
                        {pmVal === null ? '∞' : `PM=${pmVal}`}
                      </text>
                    </g>
                  );
                });
              })}
            </g>
          </svg>
        </div>

        {/* Hovered Branch Inspector Bar */}
        <div className="lab-surface mt-2.5 flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs">
          {hoveredBranch ? (
            <div className="font-mono-tech flex flex-wrap items-center gap-3">
              <span className="text-[var(--accent-primary)]">
                t={hoveredBranch.stepIndex + 1} | {hoveredBranch.cand.prev_state_label} → {hoveredBranch.toState}
              </span>
              <span>Input u={hoveredBranch.cand.input_bit}</span>
              <span>
                Expected={hoveredBranch.cand.expected_pair} vs Rx={hoveredBranch.receivedPair}
              </span>
              <span>Hamming BM={hoveredBranch.cand.branch_metric}</span>
              <span>
                PM: {hoveredBranch.cand.prev_path_metric ?? '∞'} + {hoveredBranch.cand.branch_metric} ={' '}
                {hoveredBranch.cand.candidate_path_metric ?? '∞'}
              </span>
              <span
                className={
                  hoveredBranch.cand.selected ? 'text-[var(--success)] font-bold' : 'text-[var(--text-muted)]'
                }
              >
                {hoveredBranch.cand.selected ? 'SURVIVOR' : 'PRUNED'}
              </span>
            </div>
          ) : (
            <span className="text-[var(--text-secondary)]">
              Hover over any trellis branch to inspect exact Hamming distance and Add-Compare-Select arithmetic. Drag canvas to pan.
            </span>
          )}
          <div className="font-mono-tech text-[var(--success)]">
            Decoded Info: <strong>{dec.decoded_info_string}</strong> (Final PM = {dec.final_path_metric})
          </div>
        </div>
      </div>

      {/* Synchronized ACS Breakdown & Traceback Table */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="lab-panel p-4 xl:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              {currentStepObj
                ? `Add-Compare-Select (ACS) Details — Step t=${currentStepObj.step_index + 1} (Rx: ${currentStepObj.received_pair})`
                : 'Initial Trellis State (t = 0)'}
            </h3>
            {currentStepObj && (
              <span className="font-mono-tech text-xs text-[var(--accent-primary)]">
                Rx = {currentStepObj.received_pair}
              </span>
            )}
          </div>

          {currentStepObj ? (
            <div className="space-y-2.5">
              {currentStepObj.states.map((stDet) => (
                <div
                  key={stDet.state_label}
                  className="lab-surface flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tech rounded bg-[var(--bg-main)] px-2 py-0.5 font-bold text-[var(--accent-primary)]">
                      State {stDet.state_label}
                    </span>
                    {stDet.is_tie && (
                      <span className="rounded border border-[var(--warning)] bg-[rgba(251,191,36,0.12)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--warning)]">
                        Tie → Lower state wins
                      </span>
                    )}
                  </div>

                  <div className="font-mono-tech flex flex-wrap items-center gap-3">
                    {stDet.candidates.map((c, ci) => (
                      <span
                        key={ci}
                        className={`rounded px-2 py-0.5 ${
                          c.selected
                            ? 'border border-[var(--success)] bg-[rgba(52,211,153,0.12)] text-[var(--success)] font-semibold'
                            : c.reachable
                            ? 'text-[var(--text-secondary)] line-through opacity-75'
                            : 'text-[var(--text-muted)] opacity-50'
                        }`}
                      >
                        from {c.prev_state_label} (u={c.input_bit}, exp={c.expected_pair}):{' '}
                        {c.reachable
                          ? `${c.prev_path_metric}+${c.branch_metric}=${c.candidate_path_metric}`
                          : '∞'}
                      </span>
                    ))}
                  </div>

                  <div className="font-mono-tech text-xs font-bold text-[var(--text-primary)]">
                    PM = {stDet.new_path_metric ?? '∞'}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="lab-surface p-4 text-xs text-[var(--text-secondary)]">
              At <code className="font-mono-tech">t = 0</code>, the encoder always starts in state{' '}
              <code className="font-mono-tech">00</code>, so{' '}
              <code className="font-mono-tech">PM[00] = 0</code> and{' '}
              <code className="font-mono-tech">PM[01] = PM[10] = PM[11] = ∞</code>. Click{' '}
              <strong>Next</strong> or <strong>Play ACS</strong> to advance step by step.
            </div>
          )}
        </div>

        {/* Beginner Explanation / Traceback Matrix */}
        <div className="lab-panel flex flex-col justify-between space-y-3 p-4 xl:col-span-5">
          <div>
            <h3 className="mb-2 text-sm font-semibold text-[var(--text-primary)]">
              {viewMode === 'learning'
                ? 'Decision Walkthrough'
                : 'Traceback Path & Path-Metric Matrix'}
            </h3>
            <div className="lab-surface p-3 text-xs leading-relaxed text-[var(--text-primary)]">
              {currentStepObj
                ? currentStepObj.explanation
                : 'Initialization complete: only state 00 is valid at time zero.'}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-medium text-[var(--text-secondary)]">
              Final Traceback Sequence ({dec.traceback_state_labels.join(' → ')})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {dec.traceback_transitions.map((tr) => (
                <div
                  key={tr.step_index}
                  className={`font-mono-tech rounded border px-2 py-1 text-[11px] ${
                    tr.is_tail
                      ? 'border-[var(--accent-secondary)] bg-[rgba(129,140,248,0.12)] text-[var(--accent-secondary)]'
                      : 'border-[var(--success)] bg-[rgba(52,211,153,0.12)] text-[var(--success)]'
                  }`}
                >
                  u={tr.input_bit} ({tr.from_state_label}→{tr.to_state_label}, BM={tr.branch_metric})
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
