export type TabId =
  | 'overview'
  | 'encoder'
  | 'channel'
  | 'viterbi'
  | 'performance'
  | 'validation'
  | 'learn';

export type ViewMode = 'learning' | 'engineering';
export type ThemeMode = 'dark' | 'light';
export type NoiseMode = 'awgn' | 'manual' | 'none';

export interface TransitionRow {
  prev_state: number;
  prev_state_label: string;
  m1: number;
  m2: number;
  input_bit: number;
  v1: number;
  v2: number;
  output_pair: string;
  output_bits: [number, number];
  next_state: number;
  next_state_label: string;
  v1_expr: string;
  v2_expr: string;
}

export interface EncoderStep {
  step_index: number;
  is_tail: boolean;
  input_bit: number;
  prev_state: number;
  prev_state_label: string;
  m1: number;
  m2: number;
  v1: number;
  v2: number;
  v1_expr: string;
  v2_expr: string;
  output_bits: [number, number];
  output_pair: string;
  next_state: number;
  next_state_label: string;
  explanation: string;
}

export interface EncodeResult {
  input_bits: number[];
  tail_bits: number[];
  padded_input_bits: number[];
  encoded_bits: number[];
  encoded_pairs: string[];
  encoded_grouped: string;
  input_string: string;
  encoded_string: string;
  terminated: boolean;
  initial_state: number;
  initial_state_label: string;
  final_state: number;
  final_state_label: string;
  nominal_rate: number;
  effective_rate: number;
  steps: EncoderStep[];
  transition_table: TransitionRow[];
}

export interface ViterbiCandidate {
  prev_state: number;
  prev_state_label: string;
  input_bit: number;
  expected_bits: [number, number];
  expected_pair: string;
  branch_metric: number;
  prev_path_metric: number | null;
  candidate_path_metric: number | null;
  reachable: boolean;
  selected: boolean;
}

export interface ViterbiStateDetail {
  state: number;
  state_label: string;
  candidates: ViterbiCandidate[];
  is_tie: boolean;
  survivor_prev_state: number;
  survivor_prev_label: string | null;
  survivor_input_bit: number;
  new_path_metric: number | null;
}

export interface ViterbiStep {
  step_index: number;
  received_bits: [number, number];
  received_pair: string;
  prev_path_metrics: (number | null)[];
  new_path_metrics: (number | null)[];
  states: ViterbiStateDetail[];
  explanation: string;
}

export interface TracebackTransition {
  step_index: number;
  from_state: number;
  from_state_label: string;
  to_state: number;
  to_state_label: string;
  input_bit: number;
  expected_pair: string;
  received_pair: string;
  branch_metric: number;
  is_tail: boolean;
}

export interface DecodeResult {
  received_bits: number[];
  received_grouped: string;
  terminated: boolean;
  num_steps: number;
  final_state: number;
  final_state_label: string;
  final_path_metric: number;
  decoded_all_bits: number[];
  decoded_info_bits: number[];
  decoded_info_string: string;
  decoded_all_string: string;
  traceback_states: number[];
  traceback_state_labels: string[];
  traceback_transitions: TracebackTransition[];
  steps: ViterbiStep[];
}

export interface NoiseParams {
  eb_n0_db: number;
  eb_n0_linear: number;
  effective_rate: number;
  es_n0_db: number;
  es_n0_linear: number;
  n0: number;
  noise_variance: number;
  noise_std: number;
}

export interface SimulationResult {
  parameters: {
    num_info_bits: number;
    num_encoded_bits: number;
    eb_n0_db: number;
    noise_mode: NoiseMode;
    manual_error_indices: number[];
    seed: number;
    terminated: boolean;
    nominal_rate: number;
    effective_rate: number;
    coded_noise: NoiseParams;
    uncoded_noise: NoiseParams;
  };
  sequences: {
    original_bits: number[];
    original_string: string;
    tail_bits: number[];
    encoded_bits: number[];
    encoded_grouped: string;
    received_bits: number[];
    received_grouped: string;
    recovered_bits: number[];
    recovered_string: string;
    uncoded_received_bits: number[];
    uncoded_received_string: string;
  };
  signals: {
    tx_coded_bpsk: number[];
    rx_coded_signal: number[];
    tx_uncoded_bpsk: number[];
    rx_uncoded_signal: number[];
  };
  metrics: {
    num_channel_errors: number;
    channel_error_indices: number[];
    channel_ber: number;
    num_decoded_errors: number;
    decoded_error_indices: number[];
    coded_ber: number;
    num_uncoded_errors: number;
    uncoded_error_indices: number[];
    uncoded_ber: number;
    perfect_recovery: boolean;
  };
  encoder: EncodeResult;
  decoder: DecodeResult;
  status: 'PERFECT_RECOVERY' | 'RESIDUAL_ERRORS';
}

export interface BerPoint {
  eb_n0_db: number;
  num_frames: number;
  num_info_bits: number;
  num_coded_bits: number;
  coded_bit_errors: number;
  coded_ber: number;
  coded_zero_errors: boolean;
  coded_upper_bound_95: number;
  uncoded_bit_errors: number;
  uncoded_ber: number;
  uncoded_zero_errors: boolean;
  uncoded_upper_bound_95: number;
  theoretical_uncoded_ber: number;
  channel_bit_errors: number;
  channel_ber: number;
  error_reduction_pct: number;
  coded_noise_std: number;
  uncoded_noise_std: number;
}

export interface CodingGainEntry {
  target_ber: number;
  uncoded_eb_n0_db: number;
  coded_eb_n0_db: number;
  coding_gain_db: number;
}

export interface BerSimulationData {
  metadata: {
    code: string;
    decoder: string;
    modulation: string;
    bits_per_frame: number;
    effective_rate: number;
    min_bits_per_point: number;
    max_bits_per_point: number;
    target_errors_per_point: number;
    seed: number;
    elapsed_seconds?: number;
  };
  points: BerPoint[];
  coding_gains: CodingGainEntry[];
  sample_distributions: {
    low_snr_2db: {
      eb_n0_db: number;
      noise_std: number;
      bit0_samples: number[];
      bit1_samples: number[];
    };
    high_snr_6db: {
      eb_n0_db: number;
      noise_std: number;
      bit0_samples: number[];
      bit1_samples: number[];
    };
  };
}

export interface DemoScenario {
  id: string;
  number: number;
  title: string;
  short_label: string;
  objective: string;
  takeaway: string;
  simulation?: SimulationResult;
  ber_data?: BerSimulationData;
}

export interface ValidationCheck {
  id: string;
  category: string;
  name: string;
  status: 'PASSED' | 'FAILED' | 'SKIPPED' | 'NOT_EXECUTED';
  expected: string;
  observed: string;
  notes: string;
}

export interface ValidationReport {
  generated_at: string;
  environment: {
    python_engine: string;
    local_matlab_detected: boolean;
    local_matlab_count: number;
    local_matlab_note: string;
    saved_matlab_evidence_present: boolean;
    saved_matlab_version?: string | null;
    saved_matlab_generated_at?: string | null;
    saved_matlab_all_passed: boolean;
    saved_comm_toolbox_validated: boolean;
    matlab_binary_present: boolean;
    matlab_version?: string;
    matlab_executable: boolean;
    matlab_comm_toolbox_licensed?: boolean;
    matlab_comm_toolbox_installed?: boolean;
    matlab_status_reason: string;
  };
  summary: {
    total: number;
    passed: number;
    failed: number;
    skipped: number;
    not_executed: number;
  };
  checks: ValidationCheck[];
}

export interface SystemInfo {
  product_name: string;
  product_subtitle: string;
  project_title: string;
  institution: string;
  department: string;
  section: string;
  team_members: { name: string; usn: string }[];
  specifications: Record<string, string | number>;
  transition_table: TransitionRow[];
}
