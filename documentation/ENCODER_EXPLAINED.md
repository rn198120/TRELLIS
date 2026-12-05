# Custom Convolutional Encoder Explained

## Specifications Used in This Project
- **Coding Rate `R = 1/2`:** Every 1 input bit produces 2 output bits `(v1, v2)`.
- **Constraint Length `K = 3`:** Each output depends on 3 bits—the current input `u` plus `M = K - 1 = 2` stored memory bits `(m1, m2)`.
- **Generator Polynomials `(7, 5)` in octal:**
  - `7₈ = 111₂` → Output 1 uses `u`, `m1`, and `m2`: **`v1 = u ⊕ m1 ⊕ m2`**
  - `5₈ = 101₂` → Output 2 uses `u` and `m2` (skips `m1`): **`v2 = u ⊕ m2`**
- **State Update:** **`next_state = (u, m1)`**, always starting from **`00`**.

## Complete 8-Row State Transition Table

| Current State `(m1, m2)` | Input `u` | `v1 = u ⊕ m1 ⊕ m2` | `v2 = u ⊕ m2` | Output `(v1, v2)` | Next State `(u, m1)` |
|:---:|:---:|:---:|:---:|:---:|:---:|
| `00` | `0` | `0` | `0` | `00` | `00` |
| `00` | `1` | `1` | `1` | `11` | `10` |
| `01` | `0` | `1` | `1` | `11` | `00` |
| `01` | `1` | `0` | `0` | `00` | `10` |
| `10` | `0` | `1` | `0` | `10` | `01` |
| `10` | `1` | `0` | `1` | `01` | `11` |
| `11` | `0` | `0` | `1` | `01` | `01` |
| `11` | `1` | `1` | `0` | `10` | `11` |

## Why Do We Append Two Zero Tail Bits?
After the last information bit is fed in, the encoder could be sitting in any of the four states (`00`, `01`, `10`, or `11`). Appending two `0` bits shifts `0` into `m1` and then into `m2`, **guaranteeing the final state is `00`**. That lets the Viterbi decoder begin traceback cleanly from state `00`.

Because the 2 tail bits carry no user information, a terminated frame of `L` information bits produces `2 * (L + 2)` coded bits, giving an effective code rate:
$$R_{\text{eff}} = \frac{L}{2(L + 2)}$$
For `L = 4` (`1011`), `R_eff = 4 / 12 = 0.3333`. For `L = 1000` (used in BER Monte Carlo curves), `R_eff = 1000 / 2004 = 0.4990`—almost identical to `0.5`.
