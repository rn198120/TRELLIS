# Viva Questions and Answers (RVCE ECE-C Evaluation Prep)

### Q1. What do Rate `1/2`, Constraint Length `K = 3`, and Generators `(7, 5)` mean?
**A:** Rate `1/2` means 1 input bit generates 2 coded output bits (`v1, v2`). `K = 3` means each output depends on 3 bit positions (current input `u` plus `M = K - 1 = 2` memory registers `m1, m2`), giving `2^(K-1) = 4` states. Octal `7 = 111₂` (`v1 = u ⊕ m1 ⊕ m2`) and octal `5 = 101₂` (`v2 = u ⊕ m2`).

### Q2. Why is a convolutional code different from a block code like Hamming(7,4)?
**A:** A block code encodes independent `k`-bit blocks with no memory between blocks. A convolutional encoder has shift-register memory, so each output pair depends on the current bit and previous bits, creating a structured trellis.

### Q3. Why do we append two `0` tail bits at the end of a frame?
**A:** Since the shift register has `M = 2` memory elements, feeding two `0` bits flushes both registers (`m1 = 0, m2 = 0`), forcing the encoder back to known state `00` so Viterbi traceback starts deterministically from `00`.

### Q4. How does trellis termination affect the code rate and `Eb/N0` calculation?
**A:** Termination adds 2 redundant bits (`4` coded bits), reducing the effective rate from `0.5` to `R_eff = L / (2*(L+2))`. We exclude the 2 tail bits from BER error counts, and scale the AWGN variance by `R_eff` (`σ² = 1 / (2 * R_eff * Eb/N0)`) so coded and uncoded systems are compared fairly at equal energy per **information bit**.

### Q5. Why is the coded BER *worse* than uncoded BPSK below ~3.8 dB?
**A:** At equal `Eb/N0`, splitting bit energy across two coded symbols halves the energy per channel symbol (`Es = R_eff * Eb`, ~3 dB lower per symbol). At very low SNR, the resulting burst of raw hard-decision errors overwhelms the `K=3` code's free distance (`d_free = 5`), causing decoder errors. Above the crossover (~3.8 dB), error correction overcomes the symbol-energy penalty.

### Q6. What is the free distance `d_free` of our `(7,5)₈` code, and how many errors can it guarantee correcting?
**A:** Its minimum free Hamming distance is **`d_free = 5`**. It is guaranteed to correct any `t = floor((d_free - 1)/2) = 2` bit errors within a trellis span (verified exhaustively across all 12 single-bit and all 66 two-bit error patterns on the `1011` frame).

### Q7. Explain Add-Compare-Select (ACS) in one sentence.
**A:** For each of the 4 states at step `t`, we **Add** each incoming branch's Hamming distance to its predecessor's path metric, **Compare** the two incoming candidate totals, and **Select** the smaller total as the state's surviving path.

### Q8. How do you break ties during ACS?
**A:** Deterministically: when both incoming candidate path metrics are equal, we strictly prefer the branch from the smaller predecessor state index (`00 < 01 < 10 < 11`). Both scalar Python, vectorized NumPy, and MATLAB implementations use this identical rule.

### Q9. What is the difference between hard-decision and soft-decision Viterbi decoding?
**A:** Hard-decision slices received analog samples at `0` into binary `{0, 1}` and uses Hamming distance, discarding confidence magnitude. Soft-decision retains unquantized samples (or multi-bit LLRs) and uses Euclidean distance, typically yielding ~2 dB more coding gain.

### Q10. How did you handle zero observed errors at `Eb/N0 = 10 dB`?
**A:** Observing `0` errors in `1,500,000` bits does not mean true `BER = 0`. Instead of fabricating a fake nonzero point, we report `0` errors alongside an **approximate 95% Poisson upper-bound estimate (`3 / N = 2.0 × 10⁻⁶`)**, while noting that `3 / N` is approximate because Viterbi decoded errors occur in correlated multi-bit error events rather than independent bit flips.

### Q11. What is the time and space complexity of your Viterbi decoder?
**A:** Time complexity is `O(T · 2^K)` where `T = L + 2` steps and `2^(K-1) = 4` states (`2` incoming branches per state). For `K=3`, only `8` branch comparisons per step—linear in message length `L`, unlike `O(2^L)` brute force!

### Q12. Did you run MATLAB Communications Toolbox `convenc`/`vitdec` on this machine?
**A:** We wrote the complete cross-validation script (`matlab/validate_against_toolbox.m`), and confirmed MATLAB R2026a + `toolbox/comm` exist on disk, **but execution failed with MathWorks Licensing Error 1 (Error Code: -1.2)**. Therefore, we report MATLAB validation honestly as **SKIPPED** until run on a licensed lab machine.
