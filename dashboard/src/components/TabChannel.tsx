import React from 'react';
import { RefreshCw, Zap, ShieldCheck, Flame } from 'lucide-react';
import type { NoiseMode, SimulationResult, ThemeMode, ViewMode } from '../types';
import { BitStrip } from './BitStrip';
import { PlotlyChart } from './PlotlyChart';

interface TabChannelProps {
  sim: SimulationResult | null;
  theme: ThemeMode;
  viewMode: ViewMode;
  loading: boolean;
  ebN0Db: number;
  numBits: number;
  seed: number;
  noiseMode: NoiseMode;
  manualErrorIndices: number[];
  onChangeEbN0: (val: number) => void;
  onChangeNumBits: (val: number) => void;
  onChangeSeed: (val: number) => void;
  onChangeNoiseMode: (val: NoiseMode) => void;
  onToggleManualError: (index: number) => void;
  onClearManualErrors: () => void;
  onRunChannel: (overrides?: { ebN0?: number; noiseMode?: NoiseMode; manualIdx?: number[] }) => void;
}

export const TabChannel: React.FC<TabChannelProps> = ({
  sim,
  theme,
  viewMode,
  loading,
  ebN0Db,
  numBits,
  seed,
  noiseMode,
  manualErrorIndices,
  onChangeEbN0,
  onChangeNumBits,
  onChangeSeed,
  onChangeNoiseMode,
  onToggleManualError,
  onClearManualErrors,
  onRunChannel,
}) => {
  const tx = sim?.signals.tx_coded_bpsk ?? [];
  const rx = sim?.signals.rx_coded_signal ?? [];
  const xIdx = tx.map((_, i) => i);
  const errorSet = new Set(sim?.metrics.channel_error_indices ?? []);

  const normalRxX = xIdx.filter((i) => !errorSet.has(i));
  const normalRxY = normalRxX.map((i) => rx[i]);
  const errRxX = xIdx.filter((i) => errorSet.has(i));
  const errRxY = errRxX.map((i) => rx[i]);

  return (
    <div className="space-y-4">
      {/* Controls Bar */}
      <div className="lab-panel p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              BPSK Modulator, Rate-Normalized AWGN Channel & Manual Fault Injection
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Bit 0 → +1.0, Bit 1 → -1.0. Decision threshold at y = 0.0. Click encoded bits below to inject deterministic errors.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onRunChannel({ ebN0: 8.0, noiseMode: 'awgn', manualIdx: [] })}
              className="inline-flex items-center gap-1 rounded border border-[var(--success)] bg-[rgba(52,211,153,0.10)] px-2.5 py-1 text-xs font-medium text-[var(--success)]"
            >
              <ShieldCheck className="h-3.5 w-3.5" /> Low Noise (8 dB)
            </button>
            <button
              type="button"
              onClick={() => onRunChannel({ ebN0: 0.5, noiseMode: 'awgn', manualIdx: [] })}
              className="inline-flex items-center gap-1 rounded border border-[var(--error)] bg-[rgba(248,113,113,0.10)] px-2.5 py-1 text-xs font-medium text-[var(--error)]"
            >
              <Flame className="h-3.5 w-3.5" /> High Noise (0.5 dB)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end">
          <div className="md:col-span-3">
            <label className="mb-1 flex justify-between text-xs font-medium text-[var(--text-secondary)]">
              <span>Eb/N0 (dB)</span>
              <span className="font-mono-tech text-[var(--accent-primary)]">{ebN0Db.toFixed(1)} dB</span>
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

          <div className="md:col-span-3">
            <label className="mb-1 flex justify-between text-xs font-medium text-[var(--text-secondary)]">
              <span>Info Bits</span>
              <span className="font-mono-tech text-[var(--text-primary)]">{numBits}</span>
            </label>
            <input
              type="range"
              min={4}
              max={32}
              step={1}
              value={numBits}
              onChange={(e) => onChangeNumBits(parseInt(e.target.value, 10))}
              className="w-full accent-[var(--accent-primary)]"
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Noise Mode
            </label>
            <select
              value={noiseMode}
              onChange={(e) => onChangeNoiseMode(e.target.value as NoiseMode)}
              className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-main)] px-2 py-1.5 text-sm text-[var(--text-primary)]"
            >
              <option value="awgn">AWGN</option>
              <option value="manual">Manual Flip Only</option>
              <option value="none">Noiseless</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Seed
            </label>
            <input
              type="number"
              value={seed}
              onChange={(e) => onChangeSeed(Number(e.target.value) || 0)}
              className="font-mono-tech w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-main)] px-2.5 py-1.5 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => onRunChannel()}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded bg-[var(--accent-primary)] px-3 py-1.5 text-sm font-semibold text-[#09090B] hover:opacity-90 disabled:opacity-50"
            >
              {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
              <span>Simulate</span>
            </button>
          </div>
        </div>
      </div>

      {/* Noise & Energy Normalization Readout */}
      {sim && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="lab-panel p-3">
            <div className="text-xs text-[var(--text-secondary)]">Coded Noise Std (σ)</div>
            <div className="font-mono-tech mt-1 text-lg font-semibold text-[var(--accent-primary)]">
              {sim.parameters.coded_noise.noise_std.toFixed(4)}
            </div>
            <div className="font-mono-tech text-[11px] text-[var(--text-muted)]">
              σ² = {sim.parameters.coded_noise.noise_variance.toFixed(5)}
            </div>
          </div>

          <div className="lab-panel p-3">
            <div className="text-xs text-[var(--text-secondary)]">Uncoded Noise Std (σ)</div>
            <div className="font-mono-tech mt-1 text-lg font-semibold text-[var(--text-primary)]">
              {sim.parameters.uncoded_noise.noise_std.toFixed(4)}
            </div>
            <div className="font-mono-tech text-[11px] text-[var(--text-muted)]">
              σ² = {sim.parameters.uncoded_noise.noise_variance.toFixed(5)}
            </div>
          </div>

          <div className="lab-panel p-3">
            <div className="text-xs text-[var(--text-secondary)]">Es/N0 (Coded)</div>
            <div className="font-mono-tech mt-1 text-lg font-semibold text-[var(--accent-secondary)]">
              {sim.parameters.coded_noise.es_n0_db.toFixed(2)} dB
            </div>
            <div className="font-mono-tech text-[11px] text-[var(--text-muted)]">
              R_eff = {sim.parameters.effective_rate.toFixed(4)}
            </div>
          </div>

          <div className="lab-panel p-3">
            <div className="text-xs text-[var(--text-secondary)]">Encoded Channel vs Post-Viterbi Info Errors</div>
            <div className="font-mono-tech mt-1 text-lg font-semibold text-[var(--success)]">
              <span className="text-[var(--warning)]">{sim.metrics.num_channel_errors}</span>
              <span className="mx-1 text-xs font-normal text-[var(--text-muted)]">ch</span>
              {' | '}
              <span
                className={
                  sim.metrics.num_decoded_errors === 0
                    ? 'text-[var(--success)]'
                    : 'text-[var(--error)]'
                }
              >
                {sim.metrics.num_decoded_errors}
              </span>
              <span className="ml-1 text-xs font-normal text-[var(--text-muted)]">info</span>
            </div>
            <div className="font-mono-tech text-[11px] text-[var(--text-muted)]">
              Ch BER: {sim.metrics.channel_ber.toFixed(4)} | Coded BER: {sim.metrics.coded_ber.toFixed(4)}
            </div>
          </div>
        </div>
      )}

      {/* BPSK Transmitted & Noisy Received Plots */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <PlotlyChart
          title="Transmitted BPSK Signal"
          subtitle="Antipodal symbols: bit 0 -> +1.0, bit 1 -> -1.0"
          theme={theme}
          height={310}
          filename="bpsk_transmitted_signal"
          data={[
            {
              x: xIdx,
              y: tx,
              type: 'scatter',
              mode: 'lines+markers',
              line: { shape: 'hv', color: '#38BDF8', width: 2 },
              marker: { size: 6, color: '#38BDF8' },
              name: 'Tx BPSK',
            },
          ]}
          layout={{
            xaxis: { title: { text: 'Encoded Bit Index k' } },
            yaxis: { title: { text: 'Amplitude' }, range: [-1.6, 1.6] },
          }}
        />

        <PlotlyChart
          title="Noisy Received Signal & Hard-Decision Threshold"
          subtitle="Red markers indicate samples pushed across y = 0 that cause hard-decision bit errors"
          theme={theme}
          height={310}
          filename="bpsk_received_noisy_signal"
          data={[
            {
              x: xIdx,
              y: rx,
              type: 'scatter',
              mode: 'lines',
              line: { color: 'rgba(129, 140, 248, 0.45)', width: 1.5 },
              name: 'Rx Waveform',
            },
            {
              x: normalRxX,
              y: normalRxY,
              type: 'scatter',
              mode: 'markers',
              marker: { size: 7, color: '#34D399' },
              name: 'Correctly Demodulated',
            },
            {
              x: errRxX,
              y: errRxY,
              type: 'scatter',
              mode: 'markers',
              marker: { size: 10, color: '#F87171', symbol: 'x' },
              name: 'Corrupted Bit (Crossed y=0)',
            },
          ]}
          layout={{
            xaxis: { title: { text: 'Encoded Bit Index k' } },
            yaxis: { title: { text: 'Received Amplitude y[k]' } },
            shapes: [
              {
                type: 'line',
                x0: -0.5,
                x1: Math.max(1, xIdx.length - 0.5),
                y0: 0,
                y1: 0,
                line: { color: '#FBBF24', width: 2, dash: 'dash' },
              },
            ],
          }}
        />
      </div>

      {/* Interactive Manual Bit-Error Injection Strip */}
      {sim && (
        <div className="lab-panel space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Interactive Encoded Bit-Error Injector
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Click any bit in the transmitted sequence below to toggle a manual bit flip, then inspect the recovery in Viterbi Decoder Visualizer.
              </p>
            </div>
            {manualErrorIndices.length > 0 && (
              <button
                type="button"
                onClick={onClearManualErrors}
                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                Clear {manualErrorIndices.length} Manual Flip(s)
              </button>
            )}
          </div>

          <BitStrip
            label="Encoded Bits (Click to Toggle Error)"
            bits={sim.sequences.encoded_bits}
            errorIndices={manualErrorIndices}
            groupSize={2}
            clickable
            onToggleBit={onToggleManualError}
          />
          <BitStrip
            label="Received Bits After Channel + Injection"
            bits={sim.sequences.received_bits}
            errorIndices={sim.metrics.channel_error_indices}
            groupSize={2}
            badge={`${sim.metrics.num_channel_errors} total flip(s)`}
          />

          <div className="lab-surface p-3 text-xs leading-relaxed text-[var(--text-secondary)]">
            {viewMode === 'learning' ? (
              <span>
                <strong className="text-[var(--text-primary)]">Why does noise flip bits?</strong>{' '}
                Bit <code className="font-mono-tech">0</code> is sent as <code className="font-mono-tech">+1</code> and bit{' '}
                <code className="font-mono-tech">1</code> as <code className="font-mono-tech">-1</code>. Random Gaussian channel noise{' '}
                <code className="font-mono-tech">n</code> adds to the signal. Whenever noise pushes a <code className="font-mono-tech">+1</code> below{' '}
                <code className="font-mono-tech">0</code> (or a <code className="font-mono-tech">-1</code> above <code className="font-mono-tech">0</code>),
                the hard-decision detector flips the bit. Because coded symbols carry half the energy per symbol (
                <code className="font-mono-tech">Es = R_eff * Eb</code>), the raw coded channel experiences more flips than uncoded BPSK — which the Viterbi decoder then cleans up using sequence redundancy!
              </span>
            ) : (
              <span>
                <strong className="text-[var(--text-primary)]">Rate-Normalized Variance:</strong>{' '}
                With <code className="font-mono-tech">Es = 1</code>, holding <code className="font-mono-tech">Eb/N0</code> equal between coded and uncoded chains requires{' '}
                <code className="font-mono-tech">N0 = 1 / (R_eff * Eb/N0)</code>, giving{' '}
                <code className="font-mono-tech">σ² = 1 / (2 * R_eff * Eb/N0)</code> where{' '}
                <code className="font-mono-tech">R_eff = L / (2*(L+2)) = {sim.parameters.effective_rate.toFixed(4)}</code>.
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
