# Validation Report (MATLAB R2026b + Communications Toolbox + Python 3.13)

## 1. MATLAB R2026b & Communications Toolbox Automated Validation
- **MATLAB Version:** `26.2.0.3476561 (R2026b) Update 3` (`C:\Program Files\MATLAB\R2026b`)
- **Communications Toolbox:** Installed & Licensed (`26.2`) — `poly2trellis`, `convenc`, `vitdec` verified executable.
- **Suite Result (`matlab/validate_matlab_suite.m`):** **9 PASSED, 0 FAILED, 0 SKIPPED** (`results/matlab_validation_log.txt`, `results/matlab_validation_results.json`)
- **Reference Toolbox Cross-Check (`matlab/validate_against_toolbox.m`):** **PASSED** (`results/matlab_toolbox_validation_log.txt`)
  - `M-ENC-01`: Known vector `1011` (unterminated `11100001`, terminated `111000010111`, final state `00`) — **PASSED**
  - `M-ENC-02`: All 8 state/input transitions — **PASSED**
  - `M-TRE-01`: Independent Dijkstra graph-search proof of **`d_free = 5`** (`00->10->01->00`, outputs `11 10 11`) — **PASSED**
  - `M-VIT-01` / `02` / `03`: Error-free decoding (`PM=0`), **12/12** 1-bit errors, and **66/66** 2-bit errors recovered — **PASSED**
  - `M-VIT-04`: 50 random frames + `L=1000` long frame recovered cleanly — **PASSED**
  - `M-CHN-01`: Low/high noise behavior + uncoded BPSK `0.01258` vs theory `0.01250` at 4 dB — **PASSED**
  - `M-TBX-01`: Exact match vs `poly2trellis(3, [7 5])`, `convenc`, and `vitdec(..., 'term', 'hard')` across trellis structure, all 8 transitions, `1011`, 50 random encoder frames, `L=1000`, 12/12 1-bit flips, 66/66 2-bit flips, and **50/50** noisy AWGN frames (`exact=50, equal-metric ties=0, non-tie discrepancies=0`) — **PASSED**

## 2. Python Automated Test Suite (`pytest`)
- **Result:** **27 / 27 PASSED** (`results/pytest_output.txt`), covering encoder, Viterbi scalar & vectorized NumPy batch equivalence, BPSK/AWGN statistics, theoretical BER match, Scenarios 1–4, and FastAPI endpoints (`/api/validation` confirms `failed == 0, skipped == 0`).

## 3. Unified Dashboard Validation Ledger (`results/validation_results.json`)
- **Total:** `11`, **Passed:** `11`, **Failed:** `0`, **Skipped:** `0`.
- **Cross-Engine Agreement (`MAT-02`):** MATLAB R2026b and Python coded BERs agree within `< 0.077` $\log_{10}(\text{BER})$ decades across all points with $\ge 50$ coded errors (`0..7 dB`).
