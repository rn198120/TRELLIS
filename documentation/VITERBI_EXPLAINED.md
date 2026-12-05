# Custom Viterbi Hard-Decision Decoder Explained

## Why Not Brute-Force Search?
For `L` information bits, there are `2^L` possible input messages. Even for a short 100-bit packet, `2^100` exceeds `10^30` possibilities—impossible to search by brute force.

Andrew Viterbi's insight (1967) was **dynamic programming on the trellis**: at any time step `t`, if two different paths arrive at the **same state**, their future transitions are identical. Only the path with the **smaller cumulative error (Path Metric)** can ever win overall. The worse path can be safely pruned immediately.

## The 4 Steps of the Algorithm

### Step 1 — Initialization (`t = 0`)
The encoder always starts in state `00`. So:
- `PM[00] = 0`
- `PM[01] = PM[10] = PM[11] = +∞`

### Step 2 — Branch Metric (BM)
At time step `t`, read the received 2-bit pair `(r1, r2)`. For each legal trellis branch expecting `(v1, v2)`, compute the **Hamming distance**:
$$\text{BM} = (r_1 \neq v_1) + (r_2 \neq v_2) \in \{0, 1, 2\}$$

### Step 3 — Add-Compare-Select (ACS)
For each target state `s_next` (`00`, `01`, `10`, `11`), two branches enter from two predecessor states:
1. **Add:** `Candidate PM = Previous PM[prev_state] + BM`
2. **Compare:** Check which of the two incoming candidates has the smaller `Candidate PM`.
3. **Select:** Keep the smaller value as the new `PM[s_next]` and record its predecessor state + input bit `u` as the **survivor**.
   - **Deterministic Tie-Breaking:** If both candidates have equal `Candidate PM`, our implementation deterministically picks the branch coming from the **smaller predecessor state index** (`00 < 01 < 10 < 11`).

### Step 4 — Traceback
Because the frame is terminated with two `0` tail bits, the encoder ends in state `00`. Starting at `curr_state = 00` at `t = T`, we walk backward to `t = 0` using the saved survivor pointers, reading off the recovered input bit `u` at every step, and finally discard the last 2 tail `0` bits.
