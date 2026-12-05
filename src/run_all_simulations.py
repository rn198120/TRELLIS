"""Run full Monte Carlo BER simulations, validation suite, and save genuine outputs to results/."""

from __future__ import annotations

import csv
import json
import time

from .simulation import (
    RESULTS_DIR,
    get_demo_scenarios,
    run_ber_monte_carlo,
)
from .validation import run_validation_suite, save_validation_report


def main() -> None:
    RESULTS_DIR.mkdir(parents=True, exist_ok=True)

    print("=== Running High-Precision Monte Carlo BER Simulation ===")
    t0 = time.perf_counter()
    ber_results = run_ber_monte_carlo(
        eb_n0_db_list=[0.0, 1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0, 9.0, 10.0],
        bits_per_frame=1000,
        min_bits=150_000,
        max_bits=1_500_000,
        target_errors=250,
        seed=2026,
        batch_frames=250,
    )
    elapsed = time.perf_counter() - t0
    ber_results["metadata"]["elapsed_seconds"] = round(elapsed, 2)

    json_path = RESULTS_DIR / "ber_simulation_results.json"
    with json_path.open("w", encoding="utf-8") as fh:
        json.dump(ber_results, fh, indent=2)
    print(f"Saved {json_path} in {elapsed:.2f}s")

    csv_path = RESULTS_DIR / "ber_simulation_results.csv"
    fieldnames = list(ber_results["points"][0].keys())
    with csv_path.open("w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(ber_results["points"])
    print(f"Saved {csv_path}")

    for pt in ber_results["points"]:
        print(
            f"Eb/N0={pt['eb_n0_db']:4.1f} dB | Bits={pt['num_info_bits']:8d} | "
            f"Uncoded BER={pt['uncoded_ber']:.6e} | Coded BER={pt['coded_ber']:.6e} "
            f"(errors={pt['coded_bit_errors']}, zero={pt['coded_zero_errors']})"
        )
    print("Supported coding gains:", ber_results["coding_gains"])

    print("\n=== Saving Verified Scenarios ===")
    scenarios = get_demo_scenarios()
    scen_path = RESULTS_DIR / "scenarios_verified.json"
    with scen_path.open("w", encoding="utf-8") as fh:
        json.dump(scenarios, fh, indent=2)
    print(f"Saved {scen_path}")

    print("\n=== Running Validation Suite ===")
    val = run_validation_suite()
    val_path = save_validation_report(val)
    print(f"Saved {val_path}: {val['summary']}")


if __name__ == "__main__":
    main()
