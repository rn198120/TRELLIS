import React, { useState } from 'react';
import { Play, RefreshCw, CheckCircle2, AlertTriangle, ArrowRight, Shuffle } from 'lucide-react';
import type { NoiseMode, SimulationResult, SystemInfo, TabId, ViewMode } from '../types';
import { BitStrip } from './BitStrip';

interface TabOverviewProps {
  sim: SimulationResult | null;
  systemInfo: SystemInfo | null;
  viewMode: ViewMode;
  loading: boolean;
  bitsInput: string;
  ebN0Db: number;
  noiseMode: NoiseMode;
  seed: number;
  onChangeBits: (val: string) => void;
  onChangeEbN0: (val: number) => void;
  onChangeNoiseMode: (val: NoiseMode) => void;
  onChangeSeed: (val: number) => void;
  onRunSimulation: (overrideBits?: string) => void;
  onNavigateTab: (tab: TabId) => void;
}

const PIPELINE_STAGES: { id: string; label: string; sub: string; targetTab: TabId }[] = [
  { id: 'source', label: 'Binary Source', sub: 'Info Bits u[n]', targetTab: 'overview' },
  { id: 'encoder', label: 'Conv. Encoder', sub: 'R=1/2, K=3 (7,5)', targetTab: 'encoder' },
  { id: 'bpsk', label: 'BPSK Modulator', sub: '0 -> +1, 1 -> -1', targetTab: 'channel' },
  { id: 'awgn', label: 'AWGN Channel', sub: 'Noise + Threshold', targetTab: 'channel' },
  { id: 'viterbi', label: 'Viterbi Decoder', sub: 'Hamming + ACS', targetTab: 'viterbi' },
  { id: 'ber', label: 'BER Analysis', sub: 'Coded vs Uncoded', targetTab: 'performance' },
];

export const TabOverview: React.FC<TabOverviewProps> = ({
  sim,
  systemInfo,
  viewMode,
  loading,
  bitsInput,
  ebN0Db,
  noiseMode,
  seed,
  onChangeBits,
  onChangeEbN0,
  onChangeNoiseMode,
  onChangeSeed,
  onRunSimulation,
  onNavigateTab,
}) => {
  const [selectedStage, setSelectedStage] = useState<string>('viterbi');

  const generateRandomBits = () => {
    const len = 8;
    const arr = Array.from({ length: len }, () => (Math.random() < 0.5 ? '0' : '1')).join('');
    onChangeBits(arr);
    onRunSimulation(arr);
  };

  const renderStageInspector = () => {
    if (!sim) return null;
    switch (selectedStage) {
      case 'source':
        return `Input: ${sim.sequences.original_string} (${sim.parameters.num_info_bits} info bits + ${sim.sequences.tail_bits.length} tail bits).`;
      case 'encoder':
        return `Encoded output: ${sim.sequences.encoded_grouped} (${sim.parameters.num_encoded_bits} bits, R_eff = ${sim.parameters.effective_rate.toFixed(4)}).`;
      case 'bpsk':
        return `Mapped ${sim.parameters.num_encoded_bits} coded bits to antipodal BPSK symbols {+1.0, -1.0}.`;
      case 'awgn':
        return `Mode: ${sim.parameters.noise_mode.toUpperCase()} at Eb/N0 = ${sim.parameters.eb_n0_db} dB (sigma = ${sim.parameters.coded_noise.noise_std.toFixed(4)}). Channel bit flips: ${sim.metrics.num_channel_errors}.`;
      case 'viterbi':
        return `Terminated Viterbi traceback from state 00 completed (Final PM = ${sim.decoder.final_path_metric}): ${sim.metrics.num_channel_errors} encoded channel error(s) (channel BER ${sim.metrics.channel_ber.toFixed(4)}) -> ${sim.metrics.num_decoded_errors} residual info-bit error(s) (coded BER ${sim.metrics.coded_ber.toFixed(4)}).`;
      case 'ber':
        return `Coded info-bit BER = ${sim.metrics.coded_ber.toExponential(2)} (${sim.metrics.num_decoded_errors} errors) vs Uncoded BER = ${sim.metrics.uncoded_ber.toExponential(2)} (${sim.metrics.num_uncoded_errors} errors).`;
      default:
        return '';
    }
  };

  return (
    <div className="space-y-4">
      {/* Compact Project Metadata + Team Strip */}
      <div className="lab-panel flex flex-wrap items-center justify-between gap-4 px-4 py-3">
        <div className="space-y-0.5">
          <div className="text-xs font-medium uppercase tracking-wider text-[var(--accent-primary)]">
            {systemInfo?.institution ?? 'RV College of Engineering, Bengaluru'} — {systemInfo?.department ?? 'ECE'} ({systemInfo?.section ?? 'ECE-C'})
          </div>
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            {systemInfo?.project_title ??
              'Study and Implementation of Rate 1/2 Convolutional Encoder and Viterbi Hard-Decision Decoder'}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(systemInfo?.team_members ?? [
            { name: 'Rohan J Cherian', usn: '1RV24EC169' },
            { name: 'Nesara', usn: '1RV24EC133' },
            { name: 'Saketh', usn: '1RV24EC181' },
          ]).map((m) => (
            <div
              key={m.usn}
              className="lab-surface px-2.5 py-1 text-xs"
            >
              <span className="font-medium text-[var(--text-primary)]">{m.name}</span>
              <span className="font-mono-tech ml-1.5 text-[11px] text-[var(--text-secondary)]">
                {m.usn}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* One-Action Complete Communication Chain Runner */}
      <div className="lab-panel p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              End-to-End Communication Pipeline
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              {viewMode === 'learning'
                ? 'Click any stage block to inspect what happens to your bits, or run the full link with one click.'
                : 'Parallel coded (R=1/2, K=3, terminated) and uncoded BPSK chains evaluated at identical Eb/N0.'}
            </p>
          </div>
          {sim && (
            <div
              className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-medium ${
                sim.status === 'PERFECT_RECOVERY'
                  ? 'border-[var(--success)] bg-[rgba(52,211,153,0.12)] text-[var(--success)]'
                  : 'border-[var(--error)] bg-[rgba(248,113,113,0.12)] text-[var(--error)]'
              }`}
            >
              {sim.status === 'PERFECT_RECOVERY' ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5" />
              )}
              <span>
                {sim.status === 'PERFECT_RECOVERY'
                  ? 'Perfect Data Recovery'
                  : `${sim.metrics.num_decoded_errors} Residual Bit Error(s)`}
              </span>
            </div>
          )}
        </div>

        {/* Interactive Pipeline Diagram */}
        <div className="mb-3 overflow-x-auto pb-1">
          <div className="flex min-w-[780px] items-center justify-between gap-1.5">
            {PIPELINE_STAGES.map((stage, i) => {
              const active = selectedStage === stage.id;
              return (
                <React.Fragment key={stage.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedStage(stage.id)}
                    onDoubleClick={() => onNavigateTab(stage.targetTab)}
                    className={`flex flex-1 flex-col items-start rounded-md border px-3 py-2.5 text-left transition-colors ${
                      active
                        ? 'border-[var(--accent-primary)] bg-[rgba(56,189,248,0.10)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                      Stage {i + 1}
                    </span>
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      {stage.label}
                    </span>
                    <span className="font-mono-tech text-[11px] text-[var(--text-secondary)]">
                      {stage.sub}
                    </span>
                  </button>
                  {i < PIPELINE_STAGES.length - 1 && (
                    <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {sim && (
          <div className="lab-surface mb-4 flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs">
            <span className="text-[var(--text-primary)]">{renderStageInspector()}</span>
            {selectedStage !== 'source' && (
              <button
                type="button"
                onClick={() => {
                  const found = PIPELINE_STAGES.find((s) => s.id === selectedStage);
                  if (found) onNavigateTab(found.targetTab);
                }}
                className="font-medium text-[var(--accent-primary)] hover:underline"
              >
                Open Visualizer →
              </button>
            )}
          </div>
        )}

        {/* Simulation Quick Controls */}
        <div className="grid grid-cols-1 gap-3 border-t border-[var(--border-subtle)] pt-3 md:grid-cols-12 md:items-end">
          <div className="md:col-span-4">
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Information Bits (binary)
            </label>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={bitsInput}
                onChange={(e) => onChangeBits(e.target.value)}
                placeholder="e.g. 1011"
                className="font-mono-tech w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-main)] px-2.5 py-1.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  onChangeBits('1011');
                  onRunSimulation('1011');
                }}
                className="shrink-0 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono-tech text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                title="Load mandatory test vector 1011"
              >
                1011
              </button>
              <button
                type="button"
                onClick={generateRandomBits}
                className="shrink-0 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                title="Generate random 8-bit sequence"
                aria-label="Generate random binary bits"
              >
                <Shuffle className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Channel Mode
            </label>
            <select
              value={noiseMode}
              onChange={(e) => onChangeNoiseMode(e.target.value as NoiseMode)}
              className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-main)] px-2.5 py-1.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            >
              <option value="awgn">AWGN Channel</option>
              <option value="manual">Manual Errors</option>
              <option value="none">Noiseless</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="mb-1 flex justify-between text-xs font-medium text-[var(--text-secondary)]">
              <span>Eb/N0 (dB)</span>
              <span className="font-mono-tech text-[var(--accent-primary)]">{ebN0Db.toFixed(1)}</span>
            </label>
            <input
              type="range"
              min={-2}
              max={12}
              step={0.5}
              value={ebN0Db}
              onChange={(e) => onChangeEbN0(parseFloat(e.target.value))}
              className="w-full accent-[var(--accent-primary)]"
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              RNG Seed
            </label>
            <input
              type="number"
              value={seed}
              onChange={(e) => onChangeSeed(Number(e.target.value) || 0)}
              className="font-mono-tech w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-main)] px-2.5 py-1.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => onRunSimulation()}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded bg-[var(--accent-primary)] px-3 py-1.5 text-sm font-semibold text-[#09090B] transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              <span>Run Chain</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Metrics Row */}
      {sim && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <div className="lab-panel p-3.5">
            <div className="text-xs text-[var(--text-secondary)]">Channel Bit Errors</div>
            <div className="font-mono-tech mt-1 text-2xl font-semibold text-[var(--warning)]">
              {sim.metrics.num_channel_errors}
              <span className="ml-1 text-xs font-normal text-[var(--text-muted)]">
                / {sim.parameters.num_encoded_bits}
              </span>
            </div>
            <div className="font-mono-tech mt-0.5 text-[11px] text-[var(--text-muted)]">
              Raw BER: {sim.metrics.channel_ber.toFixed(4)}
            </div>
          </div>

          <div className="lab-panel p-3.5">
            <div className="text-xs text-[var(--text-secondary)]">Post-Viterbi Errors</div>
            <div
              className={`font-mono-tech mt-1 text-2xl font-semibold ${
                sim.metrics.num_decoded_errors === 0
                  ? 'text-[var(--success)]'
                  : 'text-[var(--error)]'
              }`}
            >
              {sim.metrics.num_decoded_errors}
              <span className="ml-1 text-xs font-normal text-[var(--text-muted)]">
                / {sim.parameters.num_info_bits}
              </span>
            </div>
            <div className="font-mono-tech mt-0.5 text-[11px] text-[var(--text-muted)]">
              Coded BER: {sim.metrics.coded_ber.toFixed(4)}
            </div>
          </div>

          <div className="lab-panel p-3.5">
            <div className="text-xs text-[var(--text-secondary)]">Uncoded BPSK Errors</div>
            <div className="font-mono-tech mt-1 text-2xl font-semibold text-[var(--text-primary)]">
              {sim.metrics.num_uncoded_errors}
              <span className="ml-1 text-xs font-normal text-[var(--text-muted)]">
                / {sim.parameters.num_info_bits}
              </span>
            </div>
            <div className="font-mono-tech mt-0.5 text-[11px] text-[var(--text-muted)]">
              Uncoded BER: {sim.metrics.uncoded_ber.toFixed(4)}
            </div>
          </div>

          <div className="lab-panel p-3.5">
            <div className="text-xs text-[var(--text-secondary)]">Final Path Metric</div>
            <div className="font-mono-tech mt-1 text-2xl font-semibold text-[var(--accent-primary)]">
              {sim.decoder.final_path_metric}
            </div>
            <div className="font-mono-tech mt-0.5 text-[11px] text-[var(--text-muted)]">
              Final State: {sim.decoder.final_state_label}
            </div>
          </div>

          <div className="lab-panel p-3.5">
            <div className="text-xs text-[var(--text-secondary)]">Effective Code Rate</div>
            <div className="font-mono-tech mt-1 text-2xl font-semibold text-[var(--accent-secondary)]">
              {sim.parameters.effective_rate.toFixed(3)}
            </div>
            <div className="font-mono-tech mt-0.5 text-[11px] text-[var(--text-muted)]">
              Nominal R = 0.500 (K=3)
            </div>
          </div>
        </div>
      )}

      {/* Bit Sequences & System Specs */}
      {sim && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <div className="lab-panel space-y-4 p-4 xl:col-span-8">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Signal Bit-Level Comparison
              </h3>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[var(--accent-secondary)]" /> Tail bits (00)
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[var(--error)]" /> Bit error
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[var(--success)]" /> Error-free / corrected
                </span>
              </div>
            </div>

            <BitStrip
              label="1. Original Information Bits"
              bits={sim.sequences.original_bits}
              badge={`u = ${sim.sequences.original_string}`}
            />
            <BitStrip
              label="2. Convolutional Encoded Sequence (with 2 zero tail bits)"
              bits={sim.sequences.encoded_bits}
              groupSize={2}
              tailStartIndex={sim.parameters.num_info_bits * 2}
              badge={`R_eff = ${sim.parameters.num_info_bits}/${sim.parameters.num_encoded_bits}`}
            />
            <BitStrip
              label="3. Hard-Decision Received Sequence"
              bits={sim.sequences.received_bits}
              groupSize={2}
              errorIndices={sim.metrics.channel_error_indices}
              badge={`${sim.metrics.num_channel_errors} channel flip(s)`}
            />
            <BitStrip
              label="4. Viterbi Recovered Information Bits"
              bits={sim.sequences.recovered_bits}
              errorIndices={sim.metrics.decoded_error_indices}
              correctedIndices={
                sim.metrics.num_decoded_errors === 0 && sim.metrics.num_channel_errors > 0
                  ? sim.sequences.recovered_bits.map((_, idx) => idx)
                  : []
              }
              badge={
                sim.metrics.num_decoded_errors === 0
                  ? '100% Match with Original'
                  : `${sim.metrics.num_decoded_errors} Mismatch(es)`
              }
            />
          </div>

          <div className="lab-panel p-4 xl:col-span-4">
            <h3 className="mb-3 text-sm font-semibold text-[var(--text-primary)]">
              Mandatory System Parameters
            </h3>
            <div className="divide-y divide-[var(--border-subtle)] text-xs">
              {[
                ['Coding Rate', 'R = 1/2 (nominal)'],
                ['Constraint Length', 'K = 3 (M = 2 registers)'],
                ['Generator Polynomials', '(7, 5) octal = (111, 101) bin'],
                ['Outputs', 'v1 = u^m1^m2, v2 = u^m2'],
                ['States / Init', '4 states {00,01,10,11}, init 00'],
                ['Termination', '2 zero tail bits -> state 00'],
                ['Modulation', 'BPSK (0 -> +1, 1 -> -1)'],
                ['Branch / Path Metric', 'Hamming distance / ACS'],
                ['Noise Variance (Coded)', `${sim.parameters.coded_noise.noise_variance.toFixed(5)}`],
                ['Noise Variance (Uncoded)', `${sim.parameters.uncoded_noise.noise_variance.toFixed(5)}`],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between py-2">
                  <span className="text-[var(--text-secondary)]">{k}</span>
                  <span className="font-mono-tech font-medium text-[var(--text-primary)]">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
