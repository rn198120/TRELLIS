# Project Overview

## What Problem Does This Project Solve?

When digital data (1s and 0s) travels over wireless links—such as satellite feeds, GSM cellular voice, or Wi-Fi—random thermal noise flips some bits along the way. Sending each bit just once (uncoded transmission) leaves the receiver helpless when noise flips a symbol across the decision threshold.

This project implements a complete **Forward Error Correction (FEC)** link using a **Rate 1/2, Constraint Length K = 3, Generator (7, 5)₈ convolutional encoder** paired with a **hard-decision Viterbi decoder**.

## Fulfilment of Initial Proposal Commitments (`Topic2_Convolutional_Viterbi.pdf`)

| Proposal Commitment | Implementation Status |
|---|---|
| Rate 1/2, K=3, generators (7,5) octal encoder from shift registers + modulo-2 adders | Implemented from scratch in `src/encoder.py` and `matlab/custom_conv_encoder.m` |
| 4-state trellis with 2 branches per state | Implemented in `src/viterbi.py` and interactively visualized in Tab 4 |
| Viterbi hard-decision decoder (Hamming distance, ACS, survivor paths, traceback) | Implemented from scratch (scalar + vectorized NumPy) and in MATLAB |
| End-to-end BPSK + AWGN + Hard Decision + BER comparison chain | Implemented in `src/channel.py` and `src/simulation.py` |
| BER vs Eb/N0 curves comparing uncoded BPSK vs coded Viterbi | Simulated up to 1.5M bits/point in `results/ber_simulation_results.json` |
| Cross-check against MATLAB `poly2trellis` / `convenc` / `vitdec` | Script written in `matlab/validate_against_toolbox.m`; execution skipped on this host due to missing MATLAB license |

## Who Is This For?

- **Complete beginners:** Use **Learning Mode** and Tab 7 (*Learn the Project*) alongside `MANUAL_SOLVED_EXAMPLE.md` to master every calculation by hand.
- **Faculty evaluators:** Use **Presentation Mode** (Scenarios 1–5) and Tab 6 (*Validation & Testing*) to inspect mathematical correctness, boundary conditions, and honest error/MATLAB reporting.
