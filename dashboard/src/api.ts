import type {
  BerSimulationData,
  DecodeResult,
  DemoScenario,
  EncodeResult,
  NoiseMode,
  SimulationResult,
  SystemInfo,
  ValidationReport,
} from './types';

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const errBody = await res.json();
      if (errBody?.detail) detail = String(errBody.detail);
    } catch {
      // ignore parse failure
    }
    throw new Error(detail);
  }
  return (await res.json()) as T;
}

export const api = {
  health: () => requestJson<{ status: string; engine: string; matlab_available: boolean; matlab_reason: string }>('/api/health'),
  systemInfo: () => requestJson<SystemInfo>('/api/system-info'),
  encode: (bits: string, terminate = true) =>
    requestJson<EncodeResult>('/api/encode', {
      method: 'POST',
      body: JSON.stringify({ bits, terminate }),
    }),
  decode: (received_bits: string, terminated = true) =>
    requestJson<DecodeResult>('/api/decode', {
      method: 'POST',
      body: JSON.stringify({ received_bits, terminated }),
    }),
  simulate: (payload: {
    bits?: string | null;
    num_bits: number;
    eb_n0_db: number;
    noise_mode: NoiseMode;
    manual_error_indices: number[];
    seed: number;
    terminate?: boolean;
  }) =>
    requestJson<SimulationResult>('/api/simulate', {
      method: 'POST',
      body: JSON.stringify({ terminate: true, ...payload }),
    }),
  getBerResults: () => requestJson<BerSimulationData>('/api/ber-results'),
  getMatlabBerResults: () => requestJson<BerSimulationData>('/api/matlab-ber-results'),
  runBerSimulate: (payload: {
    eb_n0_min: number;
    eb_n0_max: number;
    step: number;
    bits_per_frame: number;
    min_bits: number;
    max_bits: number;
    target_errors: number;
    seed: number;
  }) =>
    requestJson<BerSimulationData>('/api/ber-simulate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getScenarios: () => requestJson<{ scenarios: DemoScenario[] }>('/api/scenarios'),
  getValidation: () => requestJson<ValidationReport>('/api/validation'),
};
