<div align="center">

# TRELLIS — Digital Communication Laboratory

**Interactive Rate 1/2, Constraint Length K = 3 Convolutional Encoder & Hard-Decision Viterbi Decoder**

![Rate](https://img.shields.io/badge/Convolutional_Code-R%3D1%2F2%2C_K%3D3%2C_(7%2C5)%E2%82%88-0284C7?style=flat-square)
![MATLAB](https://img.shields.io/badge/MATLAB_R2026b_%2B_Comm_Toolbox-9%2F9_Passed-059669?style=flat-square)
![Python](https://img.shields.io/badge/Python_Pytest-28%2F28_Passed-059669?style=flat-square)
![Frontend](https://img.shields.io/badge/React_%2B_TypeScript_%2B_Plotly-Dark_%2F_Light-4F46E5?style=flat-square)

</div>

---

**TRELLIS** is a dual-engine digital communication engineering laboratory that implements and visualizes Forward Error Correction (FEC) from first principles—without treating encoding or Viterbi decoding as opaque black-box library calls. Every mathematical operation is implemented from scratch in **MATLAB** and **Python**, cross-validated against MATLAB Communications Toolbox (`poly2trellis`, `convenc`, `vitdec`), and connected live to an interactive **React + TypeScript + Plotly + SVG** laboratory dashboard.

<p align="center">
  <img src="evidence/04_viterbi_trellis_traceback.png" alt="TRELLIS Interactive 4-State Viterbi Decoder Visualizer" width="95%" />
</p>

---

## Key Features

- **Custom Shift-Register Encoder:** Bitwise modulo-2 (XOR) encoder for Rate $R=1/2$, $K=3$, generators $(7, 5)_8 = (111, 101)_2$ with 2 zero tail-bit trellis termination, full 8-row state table, and interactive SVG hardware schematic.
- **Custom Hard-Decision Viterbi Decoder:** Complete Add-Compare-Select (ACS) engine with Hamming-distance branch metrics, deterministic equal-metric tie-breaking, survivor predecessor memory, terminated traceback, and a vectorized NumPy batch engine for Monte Carlo sweeps.
- **Interactive Trellis & Circuit Visualizers:** Step-by-step playback, pan-and-zoom 4-state trellis with window pagination, hoverable branch metric inspection, and animated shift-register signal propagation.
- **Rate-Normalized BPSK + AWGN Channel:** Antipodal BPSK (`0 -> +1`, `1 -> -1`), calibrated real AWGN variance $\sigma^2 = 1 / (2 R_{\text{eff}} E_b/N_0)$ accounting for termination overhead, parallel uncoded BPSK baseline, and interactive deterministic bit-flip injection.
- **Presentation & Dual-View Modes:** Switch seamlessly between **Learning Mode** (plain-English walkthroughs + 20-concept interactive guide) and **Engineering Mode** (raw path-metric matrices, noise parameters, Monte Carlo ledger), plus a projector-ready **Presentation Mode** with 5 verified scenarios.
- **Standalone MATLAB Reference Suite:** Single-entry `MAIN.m` demonstration, independent Dijkstra proof of $d_{\text{free}} = 5$, and exhaustive reference validation against `poly2trellis`, `convenc`, and `vitdec`.

---

## Dashboard Gallery

| System Overview & Bit-Level Comparison | Convolutional Encoder Circuit & FSM |
| :---: | :---: |
| <img src="evidence/01_system_overview_dark.png" alt="System Overview" width="100%" /> | <img src="evidence/02_encoder_visualizer.png" alt="Encoder Visualizer" width="100%" /> |

| Monte Carlo BER Performance Analysis | Validation & Cross-Engine Status |
| :---: | :---: |
| <img src="evidence/05_performance_ber_analysis.png" alt="Performance Analysis" width="100%" /> | <img src="evidence/06_validation_testing.png" alt="Validation & Testing" width="100%" /> |

---

## System Architecture & Technology Stack

<p align="center">
  <img src="figures/technical_architecture.png" alt="TRELLIS Technical Software Architecture" width="82%" />
</p>

| Layer | Technologies |
|---|---|
| **Frontend UI** | React 19, TypeScript, Vite, Tailwind CSS, Plotly.js, custom SVG diagrams, Lucide icons |
| **Backend API** | FastAPI, Pydantic v2, Uvicorn (strict path containment, bounded simulation budgets, local CORS) |
| **Python Core Engine** | Python 3.10+, NumPy (scalar + vectorized batch Viterbi), Matplotlib (300 DPI PNG + vector SVG) |
| **MATLAB Core & Validation** | MATLAB R2026b (`custom_conv_encoder.m`, `custom_viterbi_decoder.m`, `MAIN.m`, `validate_against_toolbox.m`) |
| **Automated QA** | `pytest` (28 tests), MATLAB `validate_matlab_suite.m` (9 checks), Edge Playwright UI audit |

---

## Installation & Launch

### Option 1 — Windows Prebuilt Release (`TRELLIS_WINDOWS.zip`) *(Recommended)*
> **Requirements:** Python 3.10+ and an internet connection for first-time Python package installation. **No Node.js or MATLAB required** to run the interactive dashboard.

1. Download **`TRELLIS_WINDOWS.zip`** from the **[TRELLIS v1.0.0 Release](../../releases/tag/v1.0.0)** and extract it.
2. Double-click **`SETUP_AND_LAUNCH.bat`**.
   - Automatically creates `.venv`, installs dependencies from `requirements.txt`, detects the prebuilt `dashboard\dist` bundle, and opens `http://127.0.0.1:8000`.
3. For all future runs, double-click **`LAUNCH.bat`**.

### Option 2 — Build & Run from Source (`git clone`)
> **Requirements:** Python 3.10+ and Node.js 20+ (if `dashboard\dist` has not been built yet).

```powershell
git clone https://github.com/rn198120/TRELLIS.git
cd TRELLIS
.\SETUP_AND_LAUNCH.bat
```

Or launch manually after setup:
```powershell
.\.venv\Scripts\python.exe -m uvicorn src.api:app --host 127.0.0.1 --port 8000
```

### Option 3 — Standalone MATLAB Implementation
> **Requirements:** MATLAB (R2024a–R2026b). Communications Toolbox is required only for `validate_against_toolbox.m`; all core algorithms run without toolboxes.

1. Open **MATLAB** and set Current Folder to the cloned `TRELLIS` directory.
2. Run the single-command interactive demonstration:
   ```matlab
   MAIN
   ```
   Or via CLI:
   ```powershell
   matlab -batch "MAIN"
   ```

---

## Core Algorithms & Specifications

| Parameter | Specification |
|---|---|
| **Coding Rate** | $R = 1/2$ nominal; effective terminated rate $R_{\text{eff}} = \frac{L}{2(L+2)}$ |
| **Constraint Length** | $K = 3$ ($M = 2$ shift-register elements $m_1, m_2$; $4$ states `00, 01, 10, 11`) |
| **Generators** | $(7, 5)_8 = (111, 101)_2$: $v_1 = u \oplus m_1 \oplus m_2$, $v_2 = u \oplus m_2$, next state $= (u, m_1)$ |
| **Trellis Termination** | Initial state `00`; 2 zero tail bits flush encoder back to `00` |
| **Free Distance** | $d_{\text{free}} = 5$ (proven via shortest nonzero detour `00 -> 10 -> 01 -> 00`, output `11 10 11`) |
| **Modulation & Channel** | BPSK (`0 -> +1`, `1 -> -1`), real AWGN $\sigma^2 = \frac{1}{2 R_{\text{eff}} (E_b/N_0)}$, hard threshold $y \ge 0$ |
| **Viterbi Decoder** | Hamming-distance branch metrics, Add-Compare-Select (lower `prev_state` wins ties), terminated traceback |

**Mandatory Test Vector (`1011`):**
- Unterminated: `11 10 00 01`
- Terminated (`+ 00` tail): `11 10 00 01 01 11` (recovers `1011` cleanly across all 12 single-bit and all 66 two-bit error patterns).

---

## Performance Results (MATLAB & Python Cross-Engine Verification)

<p align="center">
  <img src="figures/matlab/matlab_vs_python_ber.png" alt="MATLAB R2026b vs Python Reference BER Performance Curves" width="88%" />
</p>

Genuine Monte Carlo results ($L = 1000$ info bits/frame, $R_{\text{eff}} = 0.49900$, seed `2026`; up to `1,000,000` bits/point in MATLAB R2026b and `1,500,000` bits/point in Python 3.13):

| $E_b/N_0$ (dB) | MATLAB Uncoded BER | MATLAB Coded BER | Python Uncoded BER | Python Coded BER |
|---:|---:|---:|---:|---:|
| `0.0` | `8.002e-02` | `1.982e-01` | `7.898e-02` | `1.980e-01` |
| `4.0` | `1.221e-02` | `1.067e-02` | `1.267e-02` | `1.111e-02` |
| `6.0` | `2.344e-03` | `7.128e-04` | `2.566e-03` | `6.480e-04` |
| `7.0` | `7.900e-04` | `9.100e-05` | `7.500e-04` | `1.087e-04` |
| `8.0` | `2.070e-04` | `1.300e-05` | `1.820e-04` | `8.667e-06` |
| `9.0` | `3.100e-05` | `0` (`Approx. UB <= 3.00e-06`) | `3.733e-05` | `1.333e-06` |
| `10.0` | `5.000e-06` | `0` (`Approx. UB <= 3.00e-06`) | `3.333e-06` | `0` (`Approx. UB <= 2.00e-06`) |

- **Measured Coding Gains (MATLAB):** `+0.22 dB` @ $10^{-2}$, `+1.02 dB` @ $10^{-3}$, `+1.43 dB` @ $10^{-4}$
- **Measured Coding Gains (Python):** `+0.23 dB` @ $10^{-2}$, `+1.06 dB` @ $10^{-3}$, `+1.35 dB` @ $10^{-4}$, `+1.60 dB` @ $10^{-5}$
- *Note on Zero-Error Observations:* `3/N` is an approximate 95% Poisson upper-bound estimate assuming independent bit errors; because Viterbi decoded errors occur in correlated multi-bit error events, the true upper confidence limit on coded BER is wider.

---

## Validation Summary

| Verification Suite | Scope | Result | Evidence |
|---|---|---|---|
| **MATLAB R2026b Suite** | Encoder, 8 transitions, $d_{\text{free}}=5$, 12/12 1-err, 66/66 2-err, $L=1000$, AWGN | **9 / 9 PASSED** | [matlab_validation_log.txt](results/matlab_validation_log.txt) |
| **Communications Toolbox** | `poly2trellis(3,[7 5])`, `convenc`, `vitdec` (incl. 50/50 noisy AWGN frames) | **PASSED (0 discrepancies)** | [matlab_toolbox_validation_log.txt](results/matlab_toolbox_validation_log.txt) |
| **Python Automated Tests** | Encoder, Viterbi scalar vs NumPy batch, AWGN stats, API security & traversal | **28 / 28 PASSED** | [pytest_output.txt](results/pytest_output.txt) |
| **Unified System Ledger** | Cross-engine MATLAB vs Python BER agreement ($\max |\Delta \log_{10}\text{BER}| = 0.077$) | **11 / 11 PASSED** | [validation_results.json](results/validation_results.json) |
| **Browser Visual Audit** | All 7 tabs, Dark/Light themes, Presentation Mode (`1920x1080` & `1366x768`) | **0 errors, 0 overflows** | [ui_audit_report.json](evidence/ui_audit_report.json) |

---

## Documentation & Academic Archive

Detailed engineering and beginner guides are preserved in [`documentation/`](documentation/):
- [`PROJECT_OVERVIEW.md`](documentation/PROJECT_OVERVIEW.md) · [`PREREQUISITE_CONCEPTS.md`](documentation/PREREQUISITE_CONCEPTS.md) · [`ENCODER_EXPLAINED.md`](documentation/ENCODER_EXPLAINED.md) · [`VITERBI_EXPLAINED.md`](documentation/VITERBI_EXPLAINED.md)
- [`MANUAL_SOLVED_EXAMPLE.md`](documentation/MANUAL_SOLVED_EXAMPLE.md) · [`CODE_WALKTHROUGH.md`](documentation/CODE_WALKTHROUGH.md) · [`GRAPH_INTERPRETATION.md`](documentation/GRAPH_INTERPRETATION.md)
- [`DEMONSTRATION_GUIDE.md`](documentation/DEMONSTRATION_GUIDE.md) · [`MATLAB_DEMO_GUIDE.md`](documentation/MATLAB_DEMO_GUIDE.md) · [`VIVA_QUESTIONS_AND_ANSWERS.md`](documentation/VIVA_QUESTIONS_AND_ANSWERS.md)
- [`VALIDATION_REPORT.md`](documentation/VALIDATION_REPORT.md) · [`FINAL_AUDIT_REPORT.md`](documentation/FINAL_AUDIT_REPORT.md) · [`LIMITATIONS.md`](documentation/LIMITATIONS.md)

<details>
<summary>Academic Attribution (RV College of Engineering, Bengaluru — ECE-C)</summary>

- **Project Title:** Study and Implementation of Rate 1/2 Convolutional Encoder and Viterbi Hard-Decision Decoder
- **Institution:** RV College of Engineering, Bengaluru — Department of Electronics and Communication Engineering (Section: ECE-C)
- **Authors:** Rohan J Cherian (`1RV24EC169`), Nesara (`1RV24EC133`), Saketh (`1RV24EC181`)

</details>
