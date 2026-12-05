# MATLAB Demonstration Guide (For Live Evaluation)

## 1. MATLAB Version & PATH Note
- Validated environment: **MATLAB R2026b Update 3** with **Communications Toolbox (26.2)**.
- If a system has multiple MATLAB versions installed (e.g., an older unlicensed version earlier on `PATH`), launch your licensed MATLAB version explicitly from the Start Menu or its `bin/matlab` path.

## 2. One-Command Demonstration (`MAIN.m`)
1. Open **MATLAB**.
2. Set the **Current Folder** to `<project-folder>` (`DCS_Convolutional_Viterbi_PBL`).
3. In the Command Window, type:
   ```matlab
   MAIN
   ```
   *(Or via CLI from `<project-folder>`: `matlab -batch "MAIN"`)*

## 3. What `MAIN.m` Demonstrates Automatically
1. **8-Row State Transition Table:** Verifies every transition of `v1 = u ^ m1 ^ m2`, `v2 = u ^ m2`, `nextState = (u, m1)`.
2. **Exact Free Distance Proof (`d_free = 5`):** Runs `verify_free_distance()` using Dijkstra's shortest detour search from `00 -> 10 -> 01 -> 00`.
3. **Mandatory `1011` Walkthrough + 1-Bit Error Correction:** Shows `11 10 00 01 01 11`, flips bit 3, prints the `t=0..6` Path Metric matrix (`PM = [0..4]`), traces back `00 -> 10 -> 01 -> 10 -> 11 -> 01 -> 00`, and recovers `1011` with `Final PM = 1`.
4. **Multi-Error & Burst-Limit Demo (`10110100`):** Shows 3 distributed errors (`[2, 11, 18]`) recovered with 0 errors, followed by a 6-bit burst (`[1..6]`) demonstrating Viterbi's finite capacity.
5. **BER Performance Table & Figures (`figures/matlab/`):** Prints the full Monte Carlo BER table (`0..10 dB`) + coding gains and renders 4 MATLAB figures (`matlab_ber_comparison`, `matlab_bpsk_signals`, `matlab_viterbi_trellis_pm`, `matlab_vs_python_ber`).
6. **Automated MATLAB + Communications Toolbox Validation (`validate_matlab_suite.m` & `validate_against_toolbox.m`):** Confirms **9/9 checks PASS**, including exact cross-validation against `poly2trellis(3,[7 5])`, `convenc`, and `vitdec(..., 'term', 'hard')`.
