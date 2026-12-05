# Final Engineering Audit Report

**Project:** TRELLIS — Study and Implementation of Rate 1/2 Convolutional Encoder and Viterbi Hard-Decision Decoder  
**Institution:** RV College of Engineering, Bengaluru (ECE-C)  
**Team:** Rohan J Cherian (`1RV24EC169`), Nesara (`1RV24EC133`), Saketh (`1RV24EC181`)

---

## 1. Alignment Against Proposal (`Topic2_Convolutional_Viterbi.pdf`) & Master Prompt

| Requirement | Verification Result | Evidence |
|---|---|---|
| Rate 1/2, K=3, (7,5) octal custom encoder (shift-register + XOR) | **Verified** (MATLAB R2026b + Python 3.13) | `matlab/custom_conv_encoder.m`, `src/encoder.py`, `1011 -> 11 10 00 01 01 11` |
| 4-state trellis, 2 zero tail bits, final state `00` | **Verified** | `matlab/custom_viterbi_decoder.m`, `src/viterbi.py`, Tab 4 |
| Custom Viterbi hard-decision decoder (Hamming, ACS, traceback) | **Verified** | 12/12 1-bit & 66/66 2-bit errors recovered; deterministic tie-breaking |
| Independent free-distance proof ($d_{\text{free}} = 5$) | **Verified** | `matlab/verify_free_distance.m` (`00->10->01->00`, weight `5`) |
| MATLAB Communications Toolbox (`poly2trellis`/`convenc`/`vitdec`) | **Verified (PASSED)** | `matlab/validate_against_toolbox.m` (`50/50` noisy AWGN exact match, `0` discrepancies) |
| BPSK + rate-normalized AWGN + uncoded comparison | **Verified** | $R_{\text{eff}} = L/(2(L+2))$, simulated uncoded matches $0.5\operatorname{erfc}(\sqrt{E_b/N_0})$ |
| Genuine BER vs $E_b/N_0$ simulation (MATLAB & Python) | **Verified** | `results/matlab_ber_results.csv` (1M bits/pt), `results/ber_simulation_results.csv` (1.5M bits/pt) |
| Zero-error honesty (no fabricated tiny BERs) | **Verified** | Approx. 95% Poisson estimate `3/N` displayed at 9–10 dB (with correlated-error caveat) |
| Single-entry MATLAB demonstration (`MAIN.m`) | **Verified** | Executed cleanly in MATLAB R2026b (`results/matlab_main_output.txt`) |
| Premium React/TypeScript/Plotly/SVG dashboard | **Verified** | 0 console errors, 0 page errors, 0 overflows at `1920x1080` & `1366x768` |

---

## 2. MATLAB vs Python Cross-Engine Consistency

Across `0–7 dB` (all points with $\ge 50$ coded errors in both simulators), independent MATLAB R2026b (`twister`) and Python 3.13 (`PCG64`) Monte Carlo runs agree within `0.077` $\log_{10}(\text{BER})$ decades, confirming identical $E_b/N_0$ normalization, encoder bit ordering, and Viterbi tie-breaking semantics.
