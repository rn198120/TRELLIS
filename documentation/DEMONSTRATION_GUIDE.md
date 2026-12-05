# Live Demonstration Guide (For Classroom & Professor Evaluation)

## Before Entering the Classroom
1. On a new Windows PC, run `SETUP_AND_LAUNCH.bat` once; for subsequent runs double-click `LAUNCH.bat` (or run `.\.venv\Scripts\python.exe -m uvicorn src.api:app --host 127.0.0.1 --port 8000` inside `<project-folder>`).
2. Confirm `http://127.0.0.1:8000` loads cleanly and shows **Engine Ready**.
3. Click **Present** in the top-right header to activate **Presentation Mode** (enlarged projector typography, collapsed sidebar, and Scenarios 1–5 bar).

## 5-Minute Structured Presentation Script

### Step 1: System Overview (30 seconds)
- Point out the RVCE ECE-C project banner and the 6-stage pipeline diagram.
- Emphasize that **both** encoder and Viterbi decoder are custom implementations, not `convenc`/`vitdec` black-box calls.

### Step 2: Scenario 1 — No Noise (`1. No Noise`)
- Click **`1. No Noise`**.
- Show `1011` encoded into `11 10 00 01 01 11` (highlighting the 2 zero tail bits returning state to `00`) and Viterbi traceback with `Final PM = 0`.

### Step 3: Scenario 2 — Single Error Recovery (`2. 1-Bit Error`)
- Click **`2. 1-Bit Error`** (or click **Reset Demo** at any time).
- Show that bit index 2 flipped (`10` became `00`), yet the green traceback path recovers **`1011`** cleanly with `Final PM = 1` while rival paths accumulate higher Hamming distance.
- Step through `t=1 -> t=6` using **Next** to show Add-Compare-Select live.

### Step 4: Scenario 3 — Multiple Distributed Errors (`3. 3-Bit Errors`)
- Click **`3. 3-Bit Errors`**.
- Show `10110100` (20 encoded bits) with **3 separated errors** (`indices 1, 10, 17`) still recovered 100% accurately (`0` decoded errors).

### Step 5: Scenario 4 — Excessive Burst Noise (`4. Excessive Noise`)
- Click **`4. Excessive Noise`**.
- Show a dense 6-bit burst `[0..5]` exceeding the `K=3` free distance (`d_free = 5`), producing genuine residual decoding errors—demonstrating engineering honesty about decoder capacity limits.

### Step 6: Scenario 5 — BER Performance & Validation (`5. BER Curve` + Tab 6)
- Click **`5. BER Curve`** to show the genuine 1.5M-bit/point log-scale BER plot, crossover around `~3.8 dB`, `+1.35 dB` gain at `10⁻⁴`, and the approximate `3/N` Poisson upper-bound estimate at `10 dB`.
- Exit Presentation Mode briefly to show **Tab 6 (Validation & Testing)** with all 11 checks passing (`11/11 PASSED`, `0` skipped, including MATLAB `poly2trellis`/`convenc`/`vitdec`) and clear separation between local MATLAB availability and saved historical evidence.
