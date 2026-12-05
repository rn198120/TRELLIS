# Code Walkthrough

## 1. Python Simulation Engine (`src/`)
- **`src/encoder.py`:** Implements `encode_step(state, u)` using pure bitwise XOR (`u ^ m1 ^ m2`, `u ^ m2`) and shift register update (`(u << 1) | m1`). `convolutional_encode(bits, terminate=True)` appends `[0, 0]`, builds every step record, and computes `effective_rate`.
- **`src/viterbi.py`:**
  - `build_trellis()` derives the 4-state incoming predecessor table directly from `encode_step()`.
  - `viterbi_decode(rx_bits, terminated=True)` executes Hamming-distance ACS with deterministic tie-breaking (`cand_pm < best_metric` over ascending predecessor index), records all candidate and survivor data, and walks traceback backward from state `00`.
  - `viterbi_decode_batch_numpy(rx_bits_2d, terminated=True)` vectorizes the identical ACS and traceback across hundreds of frames simultaneously using NumPy LUTs (`_PREV_STATES_FOR_NEXT`, `_EXPECTED_PAIR_CODE`, `_HAMMING_LUT`), verified bit-for-bit equal to `viterbi_decode()` in `tests/test_viterbi.py`.
- **`src/channel.py`:** Implements `bpsk_modulate`, `bpsk_demodulate_hard`, `compute_noise_params` (`noise_variance = 1 / (2 * R_eff * Eb/N0)`), `add_awgn`, `inject_bit_errors`, and `theoretical_uncoded_bpsk_ber`.
- **`src/simulation.py`:** Connects everything into `run_single_transmission()`, `run_ber_monte_carlo()`, `compute_supported_coding_gains()`, and `get_demo_scenarios()`.
- **`src/api.py`:** Exposes FastAPI endpoints (`/api/health`, `/api/system-info`, `/api/encode`, `/api/decode`, `/api/simulate`, `/api/ber-results`, `/api/ber-simulate`, `/api/scenarios`, `/api/validation`) and serves the built React app from `dashboard/dist/`.

## 2. MATLAB Reference Implementation (`matlab/`)
- **`custom_conv_encoder.m`** & **`custom_viterbi_decoder.m`**: Exact functional mirrors of the Python engine using 0-based state labels mapped cleanly into MATLAB arrays.
- **`bpsk_awgn_channel.m`**, **`run_single_simulation.m`**, **`run_ber_simulation.m`**: Stand-alone MATLAB simulation drivers.
- **`validate_against_toolbox.m`**: Cross-checks the custom encoder/decoder against `poly2trellis(3, [7 5])`, `convenc([u 0 0], trellis)`, and `vitdec(rx, trellis, L+2, 'term', 'hard')`.

## 3. Interactive Dashboard (`dashboard/src/`)
- **`App.tsx`**: Houses navigation, global Dark/Light theme, Learning/Engineering mode, and Presentation Mode (Scenarios 1–5).
- **`TabEncoder.tsx` & `TabViterbi.tsx`**: Custom SVG hardware schematic, 4-state FSM diagram, and pan/zoom interactive Viterbi trellis directly bound to API JSON traces.
- **`TabChannel.tsx` & `TabPerformance.tsx`**: Interactive Plotly visualizations with PNG export and fullscreen zoom.
