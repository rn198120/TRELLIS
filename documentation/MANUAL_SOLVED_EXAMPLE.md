# Complete Manual Solved Example (Hand Calculation)

This walkthrough uses the mandatory example **`1011`** so every single step can be verified with pen and paper.

---

## Part A: Convolutional Encoding (`u = 1011`, Terminated)

**Encoder rules:**
- Start in state `00` (`m1 = 0, m2 = 0`).
- Append **two zero tail bits**: padded input = `1, 0, 1, 1, 0, 0`.
- `v1 = u ⊕ m1 ⊕ m2`, `v2 = u ⊕ m2`, `next_state = (u, m1)`.

| Step `t` | Input `u` | Role | `(m1, m2)` | `v1 = u⊕m1⊕m2` | `v2 = u⊕m2` | Output | Next `(u, m1)` |
|:---:|:---:|---|:---:|:---:|:---:|:---:|:---:|
| 1 | `1` | Info | `(0, 0)` | `1⊕0⊕0 = 1` | `1⊕0 = 1` | **`11`** | `10` |
| 2 | `0` | Info | `(1, 0)` | `0⊕1⊕0 = 1` | `0⊕0 = 0` | **`10`** | `01` |
| 3 | `1` | Info | `(0, 1)` | `1⊕0⊕1 = 0` | `1⊕1 = 0` | **`00`** | `10` |
| 4 | `1` | Info | `(1, 0)` | `1⊕1⊕0 = 0` | `1⊕0 = 1` | **`01`** | `11` |
| 5 | `0` | Tail | `(1, 1)` | `0⊕1⊕1 = 0` | `0⊕1 = 1` | **`01`** | `01` |
| 6 | `0` | Tail | `(0, 1)` | `0⊕0⊕1 = 1` | `0⊕1 = 1` | **`11`** | `00` |

- **Unterminated output:** `11 10 00 01`
- **Terminated output:** **`11 10 00 01 01 11`** (final state `00`).

---

## Part B: Channel Error Injection (Scenario 2)

Transmit **`11 10 00 01 01 11`** over BPSK (`0 -> +1`, `1 -> -1`). Suppose noise flips **bit index 2** (the first bit of pair `t=2`, turning `10` into **`00`**).

- **Received sequence `Rx`:** **`11  00  00  01  01  11`**

---

## Part C: Step-by-Step Viterbi Decoding

**Initialization (`t = 0`):** `PM[00] = 0`, `PM[01] = ∞`, `PM[10] = ∞`, `PM[11] = ∞`.

### Step `t = 1` (`Rx = 11`)
Only state `00` is reachable:
- `00 -> 00` (`u=0`, exp `00`): `BM = Hamming(11, 00) = 2` → `PM[00] = 0 + 2 = 2` (from `00`)
- `00 -> 10` (`u=1`, exp `11`): `BM = Hamming(11, 11) = 0` → `PM[10] = 0 + 0 = 0` (from `00`)
- `PM[01] = ∞`, `PM[11] = ∞`.

### Step `t = 2` (`Rx = 00`)
- To `00`: from `00` (`00`, `BM=0`) → `2+0 = 2`; from `01` (`∞`). Survivor: **`00` (`PM=2`)**.
- To `01`: from `10` (`10`, `BM=1`) → `0+1 = 1`; from `11` (`∞`). Survivor: **`10` (`PM=1`)**.
- To `10`: from `00` (`11`, `BM=2`) → `2+2 = 4`; from `01` (`∞`). Survivor: **`00` (`PM=4`)**.
- To `11`: from `10` (`01`, `BM=1`) → `0+1 = 1`; from `11` (`∞`). Survivor: **`10` (`PM=1`)**.

### Step `t = 3` (`Rx = 00`)
Now all 4 states are reachable (ACS runs 2 candidates per state):
- To `00`: `00` (`2 + BM(00,00)=0 = 2`) vs `01` (`1 + BM(00,11)=2 = 3`) → Survivor **`00` (`PM=2`)**
- To `01`: `10` (`4 + BM(00,10)=1 = 5`) vs `11` (`1 + BM(00,01)=1 = 2`) → Survivor **`11` (`PM=2`)**
- To `10`: `00` (`2 + BM(00,11)=2 = 4`) vs `01` (`1 + BM(00,00)=0 = 1`) → Survivor **`01` (`PM=1`)**
- To `11`: `10` (`4 + BM(00,01)=1 = 5`) vs `11` (`1 + BM(00,10)=1 = 2`) → Survivor **`11` (`PM=2`)**

### Step `t = 4` (`Rx = 01`)
- To `00`: `00` (`2+1=3`) vs `01` (`2+1=3`, tie → lower state `00` wins) → **`00` (`PM=3`)**
- To `01`: `10` (`1+2=3`) vs `11` (`2+0=2`) → **`11` (`PM=2`)**
- To `10`: `00` (`2+1=3`) vs `01` (`2+1=3`, tie → `00` wins) → **`00` (`PM=3`)**
- To `11`: `10` (`1+0=1`) vs `11` (`2+1=3`) → **`10` (`PM=1`)**

### Step `t = 5` (`Rx = 01`, tail bit 1)
- To `00`: `00` (`3+1=4`) vs `01` (`2+1=3`) → **`01` (`PM=3`)**
- To `01`: `10` (`3+2=5`) vs `11` (`1+0=1`) → **`11` (`PM=1`)**
- To `10`: `00` (`3+1=4`) vs `01` (`2+1=3`) → **`01` (`PM=3`)**
- To `11`: `10` (`3+0=3`) vs `11` (`1+2=3`, tie → `10` wins) → **`10` (`PM=3`)**

### Step `t = 6` (`Rx = 11`, tail bit 2)
- To `00`: `00` (`3+2=5`) vs `01` (`1+0=1`) → **`01` (`PM=1`)**
- To `01`: `10` (`3+1=4`) vs `11` (`3+1=4`, tie → `10` wins) → **`10` (`PM=4`)**
- To `10`: `00` (`3+0=3`) vs `01` (`1+2=3`, tie → `00` wins) → **`00` (`PM=3`)**
- To `11`: `10` (`3+1=4`) vs `11` (`3+1=4`, tie → `10` wins) → **`10` (`PM=4`)**

---

## Part D: Traceback from State `00` (`PM = 1`)

Walk backward following the selected survivors:
1. `t=6` at `00` came from **`01`** (`u = 0`)
2. `t=5` at `01` came from **`11`** (`u = 0`)
3. `t=4` at `11` came from **`10`** (`u = 1`)
4. `t=3` at `10` came from **`01`** (`u = 1`)
5. `t=2` at `01` came from **`10`** (`u = 0`)
6. `t=1` at `10` came from **`00`** (`u = 1`)

Reversing the recovered bits gives **`1, 0, 1, 1, 0, 0`**.  
Strip the 2 zero tail bits → **`1011`**. The single channel error was completely corrected!
