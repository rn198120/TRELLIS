# Graph Interpretation Guide

Every figure in `figures/` and Tab 3 / Tab 5 comes directly from real simulation runs. Here is how to read each graph and what conclusions are scientifically valid.

## 1. BER Performance Comparison (`ber_performance_comparison.png`)
- **Axes:** Horizontal axis is `Eb/N0` (dB); vertical axis is `BER` on a **logarithmic scale** (`10⁰` down to `10⁻⁶`).
- **Three curves:**
  1. **Theoretical Uncoded BPSK (`0.5 * erfc(sqrt(Eb/N0))`):** Exact analytical benchmark.
  2. **Simulated Uncoded BPSK:** Must lie tightly on top of the theoretical dashed line—this confirms our `Eb/N0` noise scaling and RNG are mathematically accurate.
  3. **Simulated Coded BPSK (`R=1/2, K=3`, Viterbi Hard Decision):**
     - **Below ~3.8 dB:** The coded curve is *above* the uncoded curve (`1.98e-1` vs `7.90e-2` at `0 dB`). Why? Because each coded channel symbol receives half the energy (`R_eff ≈ 0.5`), creating too many raw bit flips for a `K=3` hard-decision decoder to untangle.
     - **Crossover (~3.8 dB) and Above:** The coded curve drops steeply below uncoded BPSK.
     - **Genuine Coding Gains Observed:** `+0.23 dB` at `BER = 1e-2`, `+1.06 dB` at `BER = 1e-3`, `+1.35 dB` at `BER = 1e-4`, and `+1.60 dB` at `BER = 1e-5`.
     - **Zero-Error Point at `10 dB`:** `0` errors observed in `1,500,000` bits. Plotted as an **approximate 95% Poisson upper-bound estimate (`3 / N = 2.0e-6`)** downward triangle rather than inventing a fake tiny nonzero point. *(Caveat: `3 / N` assumes independent bit errors; because Viterbi decoded errors occur in correlated multi-bit error events, the true upper confidence limit on coded BER is wider by roughly the average error-event weight.)*

## 2. Errors Before vs After Decoding (`error_reduction_analysis.png`)
- Compares raw channel BER (red) against post-Viterbi decoded BER (green).
- At `0–1 dB`, Viterbi actually outputs slightly *more* info errors than raw channel BER because dense errors cause false traceback merges. From `3 dB` upward, Viterbi eliminates **61% to 100%** of raw channel bit errors.

## 3. BPSK Received Sample Distributions (`bpsk_constellation_awgn.png`)
- Histograms of real received samples `y = x + n` at `Eb/N0 = 2 dB` (`σ = 0.795`) and `6 dB` (`σ = 0.502`).
- At `2 dB`, the blue (`+1`) and amber (`-1`) distributions overlap heavily across the `y = 0` decision line, explaining why raw channel errors spike. At `6 dB`, the two Gaussians separate cleanly.

## Conclusions You Should NOT Overclaim
- Do **not** claim the full asymptotic gain (`~1.76 dB` for `K=3` hard decision) at `BER = 1e-3`; finite-BER gain is smaller (`1.06 dB` at `1e-3`, rising toward `1.60 dB` at `1e-5`).
- Do **not** claim soft-decision performance (~2 dB higher gain) because this implementation uses 1-bit hard decisions.
