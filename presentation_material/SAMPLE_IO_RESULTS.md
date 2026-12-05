# Sample Input / Output Results (Verified Execution Ledger)

| Scenario | Input Bits | Noise / Faults | Received Coded Pairs | Recovered Info | Channel Errors | Info Errors | Final PM |
|---|---|---|---|---|---:|---:|---:|
| Scenario 1 (Noiseless) | `1011` | None | `11 10 00 01 01 11` | `1011` | 0 | 0 | 0 |
| Scenario 2 (1-Bit Error) | `1011` | Flip bit idx `2` | `11 00 00 01 01 11` | `1011` | 1 | 0 | 1 |
| Scenario 3 (3-Bit Errors) | `10110100` | Flip indices `1, 10, 17` | `10 10 00 01 11 11 10 11 00 11` | `10110100` | 3 | 0 | 3 |
| Scenario 4 (Burst Limit) | `10110100` | Flip burst `[0..5]` | `00 01 11 01 11 01 10 11 01 11` | `10010100` | 6 | 1 | 4 |

*(Data extracted directly from `results/scenarios_verified.json`.)*
