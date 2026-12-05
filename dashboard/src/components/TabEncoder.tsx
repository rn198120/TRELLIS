import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
} from 'lucide-react';
import type { EncodeResult, ViewMode } from '../types';

interface TabEncoderProps {
  initialEncode: EncodeResult | null;
  viewMode: ViewMode;
  onEncodeBits: (bits: string) => Promise<EncodeResult>;
}

const STATE_COORDS: Record<string, { x: number; y: number }> = {
  '00': { x: 85, y: 75 },
  '10': { x: 265, y: 75 },
  '01': { x: 85, y: 205 },
  '11': { x: 265, y: 205 },
};

export const TabEncoder: React.FC<TabEncoderProps> = ({
  initialEncode,
  viewMode,
  onEncodeBits,
}) => {
  const [encodeData, setEncodeData] = useState<EncodeResult | null>(initialEncode);
  const [bitStr, setBitStr] = useState<string>(initialEncode?.input_string || '1011');
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);
  const [speedMs, setSpeedMs] = useState<number>(1100);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (initialEncode && !encodeData) {
      setEncodeData(initialEncode);
      setBitStr(initialEncode.input_string);
    }
  }, [initialEncode]);

  useEffect(() => {
    if (!playing || !encodeData) return;
    const timer = window.setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= encodeData.steps.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, speedMs);
    return () => window.clearInterval(timer);
  }, [playing, speedMs, encodeData]);

  const handleRunEncode = async (customStr?: string) => {
    const target = customStr ?? bitStr;
    try {
      setErrorMsg(null);
      setPlaying(false);
      const res = await onEncodeBits(target);
      setEncodeData(res);
      setStepIdx(0);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid binary input.');
    }
  };

  const handleRandom = () => {
    const rnd = Array.from({ length: 6 }, () => (Math.random() < 0.5 ? '0' : '1')).join('');
    setBitStr(rnd);
    void handleRunEncode(rnd);
  };

  const currentStep = encodeData?.steps[stepIdx] ?? null;

  return (
    <div className="space-y-4">
      {/* Input & Playback Controls */}
      <div className="lab-panel flex flex-wrap items-end justify-between gap-4 p-4">
        <div className="flex flex-wrap items-end gap-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Input Binary Sequence (2 tail 0s appended automatically)
            </label>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={bitStr}
                onChange={(e) => setBitStr(e.target.value)}
                className="font-mono-tech w-48 rounded border border-[var(--border-subtle)] bg-[var(--bg-main)] px-2.5 py-1.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => void handleRunEncode()}
                className="rounded bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-[#09090B] hover:opacity-90"
              >
                Encode
              </button>
              <button
                type="button"
                onClick={() => {
                  setBitStr('1011');
                  void handleRunEncode('1011');
                }}
                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono-tech text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                Preset 1011
              </button>
              <button
                type="button"
                onClick={handleRandom}
                className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <Shuffle className="h-3.5 w-3.5" /> Random
              </button>
            </div>
          </div>
          {errorMsg && (
            <span className="text-xs font-medium text-[var(--error)]">{errorMsg}</span>
          )}
        </div>

        {/* Playback Transport */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStepIdx((s) => Math.max(0, s - 1));
            }}
            disabled={stepIdx <= 0}
            className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Prev
          </button>

          <button
            type="button"
            onClick={() => {
              if (!encodeData) return;
              if (stepIdx >= encodeData.steps.length - 1 && !playing) {
                setStepIdx(0);
              }
              setPlaying((p) => !p);
            }}
            className="inline-flex items-center gap-1 rounded bg-[var(--accent-secondary)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{playing ? 'Pause' : 'Auto Play'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              if (encodeData) {
                setStepIdx((s) => Math.min(encodeData.steps.length - 1, s + 1));
              }
            }}
            disabled={!encodeData || stepIdx >= encodeData.steps.length - 1}
            className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] disabled:opacity-40"
          >
            Next <ChevronRight className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStepIdx(0);
            }}
            className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>

          <div className="flex items-center gap-2 pl-2">
            <span className="text-xs text-[var(--text-secondary)]">Speed</span>
            <input
              type="range"
              min={300}
              max={2000}
              step={100}
              value={2300 - speedMs}
              onChange={(e) => setSpeedMs(2300 - Number(e.target.value))}
              className="w-20 accent-[var(--accent-primary)]"
              aria-label="Encoder animation speed"
            />
          </div>
        </div>
      </div>

      {/* Main SVG Shift-Register Circuit + Live Step Explanation */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="lab-panel p-4 xl:col-span-8">
          <div className="mb-2 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Shift-Register & XOR Hardware Architecture — (7, 5) Octal
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                g1 = (111)₂ → v1 = u ⊕ m1 ⊕ m2 &nbsp;|&nbsp; g2 = (101)₂ → v2 = u ⊕ m2
              </p>
            </div>
            {currentStep && (
              <span className="font-mono-tech rounded border border-[var(--accent-primary)] bg-[rgba(56,189,248,0.12)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-primary)]">
                Step {currentStep.step_index + 1} / {encodeData?.steps.length}{' '}
                {currentStep.is_tail ? '(TAIL)' : ''}
              </span>
            )}
          </div>

          <svg viewBox="0 0 820 330" className="w-full select-none" role="img" aria-label="Convolutional Encoder Circuit Diagram">
            <defs>
              <marker id="arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#38BDF8" />
              </marker>
              <marker id="arrow-indigo" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#818CF8" />
              </marker>
            </defs>

            {/* Backbone shift register wire */}
            <line x1="90" y1="165" x2="210" y2="165" stroke="#38BDF8" strokeWidth="2.5" markerEnd="url(#arrow-cyan)" />
            <line x1="320" y1="165" x2="405" y2="165" stroke="var(--border-strong)" strokeWidth="2.5" markerEnd="url(#arrow-cyan)" />
            <line x1="515" y1="165" x2="575" y2="165" stroke="var(--border-strong)" strokeWidth="2.5" />

            {/* Tap dots */}
            <circle cx="130" cy="165" r="4.5" fill="#38BDF8" />
            <circle cx="165" cy="165" r="4.5" fill="#818CF8" />
            <circle cx="362" cy="165" r="4.5" fill="#38BDF8" />
            <circle cx="550" cy="165" r="4.5" fill="#38BDF8" />

            {/* Generator 1 taps (v1 = u XOR m1 XOR m2) */}
            <path d="M 130 165 L 130 62 L 620 62" fill="none" stroke="#38BDF8" strokeWidth="2" />
            <path d="M 362 165 L 362 76 L 620 76" fill="none" stroke="#38BDF8" strokeWidth="2" />
            <path d="M 550 165 L 550 90 L 620 90" fill="none" stroke="#38BDF8" strokeWidth="2" />

            {/* Generator 2 taps (v2 = u XOR m2) */}
            <path d="M 165 165 L 165 268 L 620 268" fill="none" stroke="#818CF8" strokeWidth="2" />
            <path d="M 550 165 L 550 248 L 620 248" fill="none" stroke="#818CF8" strokeWidth="2" />

            {/* Input u node */}
            <rect x="20" y="138" width="70" height="54" rx="6" fill="var(--bg-elevated)" stroke="#38BDF8" strokeWidth="2" />
            <text x="55" y="156" textAnchor="middle" fill="var(--text-secondary)" fontSize="11">Input u</text>
            <text x="55" y="179" textAnchor="middle" fill="#38BDF8" fontSize="20" fontWeight="700" className="font-mono-tech">
              {currentStep ? currentStep.input_bit : '-'}
            </text>

            {/* Register m1 */}
            <rect x="210" y="130" width="110" height="70" rx="6" fill="var(--bg-elevated)" stroke="var(--accent-primary)" strokeWidth="2" />
            <text x="265" y="150" textAnchor="middle" fill="var(--text-secondary)" fontSize="11">Memory m1</text>
            <text x="265" y="177" textAnchor="middle" fill="var(--text-primary)" fontSize="22" fontWeight="700" className="font-mono-tech">
              {currentStep ? currentStep.m1 : 0}
            </text>
            <text x="265" y="193" textAnchor="middle" fill="var(--text-muted)" fontSize="10">
              next: {currentStep ? currentStep.input_bit : 0}
            </text>

            {/* Register m2 */}
            <rect x="405" y="130" width="110" height="70" rx="6" fill="var(--bg-elevated)" stroke="var(--accent-primary)" strokeWidth="2" />
            <text x="460" y="150" textAnchor="middle" fill="var(--text-secondary)" fontSize="11">Memory m2</text>
            <text x="460" y="177" textAnchor="middle" fill="var(--text-primary)" fontSize="22" fontWeight="700" className="font-mono-tech">
              {currentStep ? currentStep.m2 : 0}
            </text>
            <text x="460" y="193" textAnchor="middle" fill="var(--text-muted)" fontSize="10">
              next: {currentStep ? currentStep.m1 : 0}
            </text>

            {/* IEEE XOR Symbol 1 (Top: v1) */}
            <g transform="translate(642, 76)">
              <circle cx="0" cy="0" r="24" fill="var(--bg-elevated)" stroke="#38BDF8" strokeWidth="2.2" />
              <line x1="-13" y1="0" x2="13" y2="0" stroke="#38BDF8" strokeWidth="2.2" />
              <line x1="0" y1="-13" x2="0" y2="13" stroke="#38BDF8" strokeWidth="2.2" />
            </g>
            <line x1="666" y1="76" x2="715" y2="76" stroke="#38BDF8" strokeWidth="2.5" markerEnd="url(#arrow-cyan)" />

            {/* Output v1 card */}
            <rect x="720" y="45" width="84" height="62" rx="6" fill="rgba(56,189,248,0.12)" stroke="#38BDF8" strokeWidth="2" />
            <text x="762" y="64" textAnchor="middle" fill="var(--text-secondary)" fontSize="11">Output v1</text>
            <text x="762" y="91" textAnchor="middle" fill="#38BDF8" fontSize="22" fontWeight="700" className="font-mono-tech">
              {currentStep ? currentStep.v1 : '-'}
            </text>

            {/* IEEE XOR Symbol 2 (Bottom: v2) */}
            <g transform="translate(642, 258)">
              <circle cx="0" cy="0" r="24" fill="var(--bg-elevated)" stroke="#818CF8" strokeWidth="2.2" />
              <line x1="-13" y1="0" x2="13" y2="0" stroke="#818CF8" strokeWidth="2.2" />
              <line x1="0" y1="-13" x2="0" y2="13" stroke="#818CF8" strokeWidth="2.2" />
            </g>
            <line x1="666" y1="258" x2="715" y2="258" stroke="#818CF8" strokeWidth="2.5" markerEnd="url(#arrow-indigo)" />

            {/* Output v2 card */}
            <rect x="720" y="227" width="84" height="62" rx="6" fill="rgba(129,140,248,0.12)" stroke="#818CF8" strokeWidth="2" />
            <text x="762" y="246" textAnchor="middle" fill="var(--text-secondary)" fontSize="11">Output v2</text>
            <text x="762" y="273" textAnchor="middle" fill="#818CF8" fontSize="22" fontWeight="700" className="font-mono-tech">
              {currentStep ? currentStep.v2 : '-'}
            </text>

            {/* Live XOR Formula callouts */}
            <text x="410" y="42" textAnchor="middle" fill="#38BDF8" fontSize="12" className="font-mono-tech">
              {currentStep ? `v1 = ${currentStep.v1_expr}` : 'v1 = u XOR m1 XOR m2'}
            </text>
            <text x="410" y="294" textAnchor="middle" fill="#818CF8" fontSize="12" className="font-mono-tech">
              {currentStep ? `v2 = ${currentStep.v2_expr}` : 'v2 = u XOR m2'}
            </text>
            <text x="360" y="320" textAnchor="middle" fill="var(--text-secondary)" fontSize="12" className="font-mono-tech">
              {currentStep
                ? `State Transition: ${currentStep.prev_state_label} --(u=${currentStep.input_bit} / ${currentStep.output_pair})--> ${currentStep.next_state_label}`
                : 'Initial State: 00'}
            </text>
          </svg>
        </div>

        {/* Step Explanation & Cumulative Output */}
        <div className="lab-panel flex flex-col justify-between space-y-4 p-4 xl:col-span-4">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              {viewMode === 'learning' ? 'Step-by-Step Explanation' : 'Register & Modulo-2 Arithmetic'}
            </h3>
            {currentStep && (
              <div className="lab-surface space-y-2 p-3 text-xs">
                <p className="leading-relaxed text-[var(--text-primary)]">
                  {currentStep.explanation}
                </p>
                <div className="border-t border-[var(--border-subtle)] pt-2 font-mono-tech space-y-1 text-[11px]">
                  <div className="text-[#38BDF8]">v1: {currentStep.v1_expr}</div>
                  <div className="text-[#818CF8]">v2: {currentStep.v2_expr}</div>
                  <div className="text-[var(--success)]">
                    State: {currentStep.prev_state_label} → {currentStep.next_state_label}
                  </div>
                </div>
              </div>
            )}

            <div>
              <div className="mb-1.5 text-xs font-medium text-[var(--text-secondary)]">
                Encoded Output Pairs Progress
              </div>
              <div className="flex flex-wrap gap-1.5">
                {encodeData?.steps.map((st, idx) => {
                  const isCurrent = idx === stepIdx;
                  const isDone = idx <= stepIdx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setPlaying(false);
                        setStepIdx(idx);
                      }}
                      className={`font-mono-tech rounded border px-2 py-1 text-xs transition-colors ${
                        isCurrent
                          ? 'border-[var(--accent-primary)] bg-[rgba(56,189,248,0.16)] font-bold text-[var(--accent-primary)]'
                          : isDone
                          ? 'border-[var(--success)] bg-[rgba(52,211,153,0.10)] text-[var(--success)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                      }`}
                    >
                      {st.output_pair}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {encodeData && (
            <div className="lab-surface p-3 text-xs">
              <div className="text-[var(--text-secondary)]">Complete Terminated Output</div>
              <div className="font-mono-tech mt-1 break-all text-sm font-semibold text-[var(--text-primary)]">
                {encodeData.encoded_grouped}
              </div>
              <div className="mt-1 font-mono-tech text-[11px] text-[var(--text-muted)]">
                Final State: {encodeData.final_state_label} (flushed) | R_eff ={' '}
                {encodeData.effective_rate.toFixed(4)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* State Transition Table + 4-State FSM Diagram */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="lab-panel overflow-x-auto p-4 xl:col-span-7">
          <h3 className="mb-3 text-sm font-semibold text-[var(--text-primary)]">
            Complete 8-Transition State Table
          </h3>
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
                <th className="py-2 pr-3">Current State</th>
                <th className="py-2 pr-3">m1, m2</th>
                <th className="py-2 pr-3">Input u</th>
                <th className="py-2 pr-3">v1 = u⊕m1⊕m2</th>
                <th className="py-2 pr-3">v2 = u⊕m2</th>
                <th className="py-2 pr-3">Output</th>
                <th className="py-2">Next State</th>
              </tr>
            </thead>
            <tbody className="font-mono-tech divide-y divide-[var(--border-subtle)]">
              {encodeData?.transition_table.map((row, idx) => {
                const isActive =
                  currentStep &&
                  currentStep.prev_state_label === row.prev_state_label &&
                  currentStep.input_bit === row.input_bit;
                return (
                  <tr
                    key={idx}
                    className={
                      isActive
                        ? 'bg-[rgba(56,189,248,0.14)] text-[var(--accent-primary)] font-semibold'
                        : 'text-[var(--text-primary)]'
                    }
                  >
                    <td className="py-2 pr-3">{row.prev_state_label}</td>
                    <td className="py-2 pr-3">
                      {row.m1}, {row.m2}
                    </td>
                    <td className="py-2 pr-3">{row.input_bit}</td>
                    <td className="py-2 pr-3">{row.v1_expr}</td>
                    <td className="py-2 pr-3">{row.v2_expr}</td>
                    <td className="py-2 pr-3 font-bold">{row.output_pair}</td>
                    <td className="py-2">{row.next_state_label}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Interactive 4-State FSM Diagram */}
        <div className="lab-panel p-4 xl:col-span-5">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              4-State Transition Diagram
            </h3>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="text-[#38BDF8]">u = 0</span>
              <span className="text-[#818CF8]">u = 1</span>
              <span className="text-[#34D399]">Active</span>
            </div>
          </div>

          <svg viewBox="-12 0 385 275" className="w-full select-none" role="img" aria-label="4-State Transition Diagram">
            <defs>
              <marker id="fsm-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="context-stroke" />
              </marker>
            </defs>

            {/* Edges */}
            {[
              { from: '00', to: '00', u: 0, pair: '00', d: 'M 63 54 C 24 22, 24 128, 63 96', lx: 22, ly: 75 },
              { from: '00', to: '10', u: 1, pair: '11', d: 'M 111 63 Q 175 34 239 63', lx: 175, ly: 37 },
              { from: '10', to: '01', u: 0, pair: '10', d: 'M 241 89 Q 160 120 109 190', lx: 155, ly: 118 },
              { from: '01', to: '10', u: 1, pair: '00', d: 'M 111 195 Q 190 162 241 92', lx: 195, ly: 168 },
              { from: '01', to: '00', u: 0, pair: '11', d: 'M 85 178 L 85 103', lx: 56, ly: 142 },
              { from: '10', to: '11', u: 1, pair: '01', d: 'M 265 103 L 265 178', lx: 294, ly: 142 },
              { from: '11', to: '01', u: 0, pair: '01', d: 'M 239 217 Q 175 244 111 217', lx: 175, ly: 244 },
              { from: '11', to: '11', u: 1, pair: '10', d: 'M 287 184 C 326 152, 326 258, 287 226', lx: 326, ly: 205 },
            ].map((e) => {
              const active =
                currentStep &&
                currentStep.prev_state_label === e.from &&
                currentStep.next_state_label === e.to &&
                currentStep.input_bit === e.u;
              const stroke = active
                ? '#34D399'
                : e.u === 0
                ? '#38BDF8'
                : '#818CF8';
              return (
                <g key={`${e.from}-${e.to}-${e.u}`}>
                  <path
                    d={e.d}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={active ? 3 : 1.5}
                    opacity={active ? 1 : 0.65}
                    markerEnd="url(#fsm-arrow)"
                  />
                  <text
                    x={e.lx}
                    y={e.ly}
                    textAnchor="middle"
                    fill={stroke}
                    fontSize="10"
                    fontWeight={active ? '700' : '500'}
                    className="font-mono-tech"
                  >
                    {e.u}/{e.pair}
                  </text>
                </g>
              );
            })}

            {/* State Nodes */}
            {Object.entries(STATE_COORDS).map(([label, pos]) => {
              const isSource = currentStep?.prev_state_label === label;
              const isTarget = currentStep?.next_state_label === label;
              const stroke = isTarget
                ? '#34D399'
                : isSource
                ? '#FBBF24'
                : 'var(--border-strong)';
              return (
                <g key={label}>
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r="24"
                    fill="var(--bg-elevated)"
                    stroke={stroke}
                    strokeWidth={isSource || isTarget ? 3 : 1.8}
                  />
                  <text
                    x={pos.x}
                    y={pos.y + 4}
                    textAnchor="middle"
                    fill="var(--text-primary)"
                    fontSize="13"
                    fontWeight="700"
                    className="font-mono-tech"
                  >
                    {label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    </div>
  );
};
