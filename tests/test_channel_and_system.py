"""Automated tests for BPSK, AWGN statistics, Eb/N0 normalization, and complete system scenarios."""

import numpy as np

from src.channel import (
    add_awgn,
    bpsk_demodulate_hard,
    bpsk_modulate,
    compute_noise_params,
    theoretical_uncoded_bpsk_ber,
)
from src.simulation import get_demo_scenarios, run_single_transmission


def test_bpsk_mapping_and_hard_decision():
    tx = bpsk_modulate([0, 1, 0, 1])
    assert tx.tolist() == [1.0, -1.0, 1.0, -1.0]
    assert bpsk_demodulate_hard([0.8, -0.2, 0.0, -1.5]) == [0, 1, 0, 1]


def test_awgn_statistics_and_rate_normalization():
    p_unc = compute_noise_params(eb_n0_db=4.0, effective_rate=1.0)
    p_cod = compute_noise_params(eb_n0_db=4.0, effective_rate=0.5)
    # Coded R=1/2 has Es = 0.5 * Eb, so noise variance per symbol is 2x uncoded when Es=1
    assert abs(p_cod["noise_variance"] / p_unc["noise_variance"] - 2.0) < 1e-12

    rng = np.random.default_rng(2026)
    symbols = bpsk_modulate([0] * 100_000)
    _, noise, _ = add_awgn(symbols, eb_n0_db=4.0, effective_rate=0.5, rng=rng)
    assert abs(float(np.mean(noise))) < 0.015
    assert abs(float(np.var(noise)) - p_cod["noise_variance"]) / p_cod["noise_variance"] < 0.025


def test_uncoded_bpsk_matches_theoretical_ber():
    rng = np.random.default_rng(31415)
    for eb_db in (2.0, 4.0, 6.0):
        bits = rng.integers(0, 2, size=250_000)
        tx = bpsk_modulate(bits)
        rx, _, _ = add_awgn(tx, eb_n0_db=eb_db, effective_rate=1.0, rng=rng)
        dec = np.array(bpsk_demodulate_hard(rx))
        sim_ber = float(np.mean(dec != bits))
        theo_ber = theoretical_uncoded_bpsk_ber(eb_db)
        rel_err = abs(sim_ber - theo_ber) / theo_ber
        assert rel_err < 0.08, f"At {eb_db} dB: sim={sim_ber}, theo={theo_ber}"


def test_reproducibility_with_fixed_seed():
    r1 = run_single_transmission(num_bits=16, eb_n0_db=3.0, noise_mode="awgn", seed=55)
    r2 = run_single_transmission(num_bits=16, eb_n0_db=3.0, noise_mode="awgn", seed=55)
    assert r1["sequences"] == r2["sequences"]
    assert r1["signals"] == r2["signals"]
    assert r1["metrics"] == r2["metrics"]
    assert "errors_corrected" not in r1["metrics"]
    assert "channel_ber" in r1["metrics"] and "coded_ber" in r1["metrics"]


def test_demo_scenarios_1_to_4_verified():
    scenarios = get_demo_scenarios()
    assert len(scenarios) == 5
    # Scenario 1: noiseless
    assert scenarios[0]["simulation"]["metrics"]["num_channel_errors"] == 0
    assert scenarios[0]["simulation"]["metrics"]["num_decoded_errors"] == 0
    # Scenario 2: single error recovered
    assert scenarios[1]["simulation"]["metrics"]["num_channel_errors"] == 1
    assert scenarios[1]["simulation"]["metrics"]["num_decoded_errors"] == 0
    # Scenario 3: 3 distributed errors recovered
    assert scenarios[2]["simulation"]["metrics"]["num_channel_errors"] == 3
    assert scenarios[2]["simulation"]["metrics"]["num_decoded_errors"] == 0
    # Scenario 4: dense 6-bit burst causes residual errors
    assert scenarios[3]["simulation"]["metrics"]["num_channel_errors"] == 6
    assert scenarios[3]["simulation"]["metrics"]["num_decoded_errors"] > 0
