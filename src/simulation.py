"""Complete Digital Communication System Simulation, Monte Carlo BER Engine, and Demo Scenarios."""

from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Sequence

import numpy as np

from .channel import (
    add_awgn,
    bpsk_demodulate_hard,
    bpsk_modulate,
    compute_noise_params,
    inject_bit_errors,
    theoretical_uncoded_bpsk_ber,
)
from .encoder import bits_to_string, convolutional_encode, parse_bit_string, validate_bits
from .viterbi import viterbi_decode, viterbi_decode_batch_numpy

PROJECT_ROOT = Path(__file__).resolve().parent.parent
RESULTS_DIR = PROJECT_ROOT / "results"


def run_single_transmission(
    bits: Sequence[int] | str | None = None,
    num_bits: int = 8,
    eb_n0_db: float = 4.0,
    noise_mode: str = "awgn",
    manual_error_indices: Sequence[int] | None = None,
    seed: int = 42,
    terminate: bool = True,
) -> dict:
    """Run one complete coded + uncoded BPSK transmission through the pipeline.

    Args:
        bits: Explicit bit sequence or binary string. If None, generates `num_bits` random bits.
        num_bits: Number of random information bits when `bits` is None.
        eb_n0_db: Energy per information bit to noise PSD ratio in dB.
        noise_mode: One of {'awgn', 'manual', 'none'}.
        manual_error_indices: 0-based indices of encoded bits to flip when noise_mode == 'manual'
                              (or additionally if provided).
        seed: Reproducible RNG seed.
        terminate: Whether to append 2 zero tail bits to terminate trellis at state 00.
    """
    rng = np.random.default_rng(seed)
    if bits is None:
        if num_bits < 1:
            raise ValueError("num_bits must be >= 1.")
        info_bits = rng.integers(0, 2, size=int(num_bits)).tolist()
    elif isinstance(bits, str):
        info_bits = parse_bit_string(bits)
    else:
        info_bits = validate_bits(bits)

    enc = convolutional_encode(info_bits, terminate=terminate)
    encoded_bits = enc["encoded_bits"]
    tx_coded = bpsk_modulate(encoded_bits)
    tx_uncoded = bpsk_modulate(info_bits)

    effective_rate = enc["effective_rate"]
    noise_params_coded = compute_noise_params(eb_n0_db, effective_rate=effective_rate)
    noise_params_uncoded = compute_noise_params(eb_n0_db, effective_rate=1.0)

    error_indices_clean = sorted(set(int(i) for i in (manual_error_indices or [])))

    if noise_mode == "none":
        rx_coded_signal = tx_coded.copy()
        rx_uncoded_signal = tx_uncoded.copy()
        rx_coded_bits = list(encoded_bits)
        rx_uncoded_bits = list(info_bits)
    elif noise_mode == "manual":
        rx_coded_bits = inject_bit_errors(encoded_bits, error_indices_clean)
        # Synthesize clean antipodal samples reflecting the injected bit flips for waveform plots
        rx_coded_signal = bpsk_modulate(rx_coded_bits)
        rx_uncoded_signal = tx_uncoded.copy()
        rx_uncoded_bits = list(info_bits)
    elif noise_mode == "awgn":
        rx_coded_signal, _, _ = add_awgn(
            tx_coded, eb_n0_db=eb_n0_db, effective_rate=effective_rate, rng=rng
        )
        rx_uncoded_signal, _, _ = add_awgn(
            tx_uncoded, eb_n0_db=eb_n0_db, effective_rate=1.0, rng=rng
        )
        rx_coded_bits = bpsk_demodulate_hard(rx_coded_signal)
        if error_indices_clean:
            rx_coded_bits = inject_bit_errors(rx_coded_bits, error_indices_clean)
        rx_uncoded_bits = bpsk_demodulate_hard(rx_uncoded_signal)
    else:
        raise ValueError(f"Unsupported noise_mode {noise_mode!r}; expected 'awgn', 'manual', or 'none'.")

    dec = viterbi_decode(rx_coded_bits, terminated=terminate)
    recovered_bits = dec["decoded_info_bits"]

    channel_error_indices = [
        i for i, (tx_b, rx_b) in enumerate(zip(encoded_bits, rx_coded_bits)) if tx_b != rx_b
    ]
    decoded_error_indices = [
        i for i, (orig_b, rec_b) in enumerate(zip(info_bits, recovered_bits)) if orig_b != rec_b
    ]
    uncoded_error_indices = [
        i for i, (orig_b, rx_b) in enumerate(zip(info_bits, rx_uncoded_bits)) if orig_b != rx_b
    ]

    num_info = len(info_bits)
    num_encoded = len(encoded_bits)
    num_channel_errors = len(channel_error_indices)
    num_decoded_errors = len(decoded_error_indices)
    num_uncoded_errors = len(uncoded_error_indices)

    coded_ber = num_decoded_errors / num_info
    channel_ber = num_channel_errors / num_encoded
    uncoded_ber = num_uncoded_errors / num_info

    return {
        "parameters": {
            "num_info_bits": num_info,
            "num_encoded_bits": num_encoded,
            "eb_n0_db": float(eb_n0_db),
            "noise_mode": noise_mode,
            "manual_error_indices": error_indices_clean,
            "seed": int(seed),
            "terminated": terminate,
            "nominal_rate": 0.5,
            "effective_rate": effective_rate,
            "coded_noise": noise_params_coded,
            "uncoded_noise": noise_params_uncoded,
        },
        "sequences": {
            "original_bits": info_bits,
            "original_string": bits_to_string(info_bits),
            "tail_bits": enc["tail_bits"],
            "encoded_bits": encoded_bits,
            "encoded_grouped": enc["encoded_grouped"],
            "received_bits": rx_coded_bits,
            "received_grouped": bits_to_string(rx_coded_bits, group_size=2),
            "recovered_bits": recovered_bits,
            "recovered_string": bits_to_string(recovered_bits),
            "uncoded_received_bits": rx_uncoded_bits,
            "uncoded_received_string": bits_to_string(rx_uncoded_bits),
        },
        "signals": {
            "tx_coded_bpsk": [round(float(x), 6) for x in tx_coded],
            "rx_coded_signal": [round(float(x), 6) for x in rx_coded_signal],
            "tx_uncoded_bpsk": [round(float(x), 6) for x in tx_uncoded],
            "rx_uncoded_signal": [round(float(x), 6) for x in rx_uncoded_signal],
        },
        "metrics": {
            "num_channel_errors": num_channel_errors,
            "channel_error_indices": channel_error_indices,
            "channel_ber": channel_ber,
            "num_decoded_errors": num_decoded_errors,
            "decoded_error_indices": decoded_error_indices,
            "coded_ber": coded_ber,
            "num_uncoded_errors": num_uncoded_errors,
            "uncoded_error_indices": uncoded_error_indices,
            "uncoded_ber": uncoded_ber,
            "perfect_recovery": num_decoded_errors == 0,
        },
        "encoder": enc,
        "decoder": dec,
        "status": "PERFECT_RECOVERY" if num_decoded_errors == 0 else "RESIDUAL_ERRORS",
    }


def _interpolate_eb_n0_at_ber(
    points: list[dict], ber_key: str, target_ber: float
) -> float | None:
    """Linearly interpolate Eb/N0 in dB vs log10(BER) strictly between nonzero simulated points."""
    valid = [p for p in points if p[ber_key] is not None and p[ber_key] > 0.0]
    for i in range(len(valid) - 1):
        p1, p2 = valid[i], valid[i + 1]
        b1, b2 = p1[ber_key], p2[ber_key]
        if (b1 >= target_ber >= b2) or (b2 >= target_ber >= b1):
            if b1 == b2:
                return float(p1["eb_n0_db"])
            y1 = math.log10(b1)
            y2 = math.log10(b2)
            yt = math.log10(target_ber)
            frac = (yt - y1) / (y2 - y1)
            return float(p1["eb_n0_db"] + frac * (p2["eb_n0_db"] - p1["eb_n0_db"]))
    return None


def compute_supported_coding_gains(points: list[dict]) -> list[dict]:
    """Compute coding gains only at BER levels genuinely bracketed by nonzero simulated data."""
    targets = [1e-2, 1e-3, 1e-4, 1e-5]
    gains: list[dict] = []
    for target in targets:
        unc_db = _interpolate_eb_n0_at_ber(points, "uncoded_ber", target)
        cod_db = _interpolate_eb_n0_at_ber(points, "coded_ber", target)
        if unc_db is not None and cod_db is not None:
            gains.append(
                {
                    "target_ber": target,
                    "uncoded_eb_n0_db": round(unc_db, 3),
                    "coded_eb_n0_db": round(cod_db, 3),
                    "coding_gain_db": round(unc_db - cod_db, 3),
                }
            )
    return gains


def run_ber_monte_carlo(
    eb_n0_db_list: Sequence[float] | None = None,
    bits_per_frame: int = 1000,
    min_bits: int = 100_000,
    max_bits: int = 2_000_000,
    target_errors: int = 250,
    seed: int = 2026,
    batch_frames: int = 200,
) -> dict:
    """Execute genuine vectorized Monte Carlo BER simulation for coded and uncoded BPSK.

    Uses consistent Eb/N0 energy normalization (including termination overhead R_eff = L / (2*(L+2))).
    Never fabricates nonzero BER when 0 errors are observed; records zero_errors=True and
    the approximate 95% Poisson upper bound (3.0 / num_info_bits; approximate for coded
    Viterbi because decoded bit errors occur in correlated error events).
    """
    if eb_n0_db_list is None:
        eb_n0_db_list = [0.0, 1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0]
    if bits_per_frame < 4:
        raise ValueError("bits_per_frame must be >= 4.")
    if min_bits < bits_per_frame or max_bits < min_bits:
        raise ValueError("Ensure bits_per_frame <= min_bits <= max_bits.")

    rng = np.random.default_rng(seed)
    effective_rate = bits_per_frame / (2.0 * (bits_per_frame + 2))
    points: list[dict] = []

    # Prebuild state transition LUT for fast batch encoding in Python/NumPy
    # next_state[state, u], out_pair[state, u] -> (v1, v2)
    next_state_lut = np.array([[0, 2], [0, 2], [1, 3], [1, 3]], dtype=np.int32)
    out_v1_lut = np.array([[0, 1], [1, 0], [1, 0], [0, 1]], dtype=np.int8)
    out_v2_lut = np.array([[0, 1], [1, 0], [0, 1], [1, 0]], dtype=np.int8)

    for eb_db in eb_n0_db_list:
        coded_noise = compute_noise_params(eb_db, effective_rate=effective_rate)
        uncoded_noise = compute_noise_params(eb_db, effective_rate=1.0)

        total_info_bits = 0
        total_coded_bits = 0
        total_frames = 0
        coded_errors = 0
        channel_errors = 0
        uncoded_errors = 0

        while total_info_bits < max_bits:
            if total_info_bits >= min_bits and coded_errors >= target_errors:
                break

            remaining_frames = max(
                1, min(batch_frames, math.ceil((max_bits - total_info_bits) / bits_per_frame))
            )
            info = rng.integers(0, 2, size=(remaining_frames, bits_per_frame), dtype=np.uint8)
            tail = np.zeros((remaining_frames, 2), dtype=np.uint8)
            padded = np.concatenate([info, tail], axis=1)

            # Encode batch sequentially over time step (L+2 steps, vectorized across frames)
            num_steps = bits_per_frame + 2
            encoded = np.empty((remaining_frames, 2 * num_steps), dtype=np.int8)
            state = np.zeros(remaining_frames, dtype=np.int32)
            for t in range(num_steps):
                u_t = padded[:, t]
                encoded[:, 2 * t] = out_v1_lut[state, u_t]
                encoded[:, 2 * t + 1] = out_v2_lut[state, u_t]
                state = next_state_lut[state, u_t]

            # Coded BPSK + AWGN + hard decision + Viterbi batch decode
            tx_coded = np.where(encoded == 0, 1.0, -1.0)
            rx_coded_sig = tx_coded + rng.normal(
                0.0, coded_noise["noise_std"], size=tx_coded.shape
            )
            rx_coded_bits = (rx_coded_sig < 0.0).astype(np.uint8)
            channel_errors += int(np.count_nonzero(rx_coded_bits != encoded))

            decoded_info = viterbi_decode_batch_numpy(rx_coded_bits, terminated=True)
            coded_errors += int(np.count_nonzero(decoded_info != info))

            # Uncoded BPSK + AWGN + hard decision
            tx_uncoded = np.where(info == 0, 1.0, -1.0)
            rx_uncoded_sig = tx_uncoded + rng.normal(
                0.0, uncoded_noise["noise_std"], size=tx_uncoded.shape
            )
            rx_uncoded_bits = (rx_uncoded_sig < 0.0).astype(np.uint8)
            uncoded_errors += int(np.count_nonzero(rx_uncoded_bits != info))

            total_frames += remaining_frames
            total_info_bits += remaining_frames * bits_per_frame
            total_coded_bits += remaining_frames * (2 * num_steps)

        coded_ber = coded_errors / total_info_bits
        uncoded_ber = uncoded_errors / total_info_bits
        channel_ber = channel_errors / total_coded_bits
        theo_ber = theoretical_uncoded_bpsk_ber(eb_db)

        error_reduction_pct = (
            ((channel_ber - coded_ber) / channel_ber) * 100.0 if channel_ber > 0.0 else 0.0
        )

        points.append(
            {
                "eb_n0_db": float(eb_db),
                "num_frames": total_frames,
                "num_info_bits": total_info_bits,
                "num_coded_bits": total_coded_bits,
                "coded_bit_errors": coded_errors,
                "coded_ber": coded_ber,
                "coded_zero_errors": coded_errors == 0,
                "coded_upper_bound_95": 3.0 / total_info_bits,
                "uncoded_bit_errors": uncoded_errors,
                "uncoded_ber": uncoded_ber,
                "uncoded_zero_errors": uncoded_errors == 0,
                "uncoded_upper_bound_95": 3.0 / total_info_bits,
                "theoretical_uncoded_ber": theo_ber,
                "channel_bit_errors": channel_errors,
                "channel_ber": channel_ber,
                "error_reduction_pct": round(error_reduction_pct, 2),
                "coded_noise_std": round(coded_noise["noise_std"], 6),
                "uncoded_noise_std": round(uncoded_noise["noise_std"], 6),
            }
        )

    # Also capture genuine received BPSK sample distributions at 2 dB and 6 dB for diagnostics
    sample_rng = np.random.default_rng(seed + 999)
    sample_bits = sample_rng.integers(0, 2, size=2000)
    sample_tx = np.where(sample_bits == 0, 1.0, -1.0)
    distributions = {}
    for label, db in [("low_snr_2db", 2.0), ("high_snr_6db", 6.0)]:
        np_c = compute_noise_params(db, effective_rate=effective_rate)
        rx_s = sample_tx + sample_rng.normal(0.0, np_c["noise_std"], size=sample_tx.shape)
        distributions[label] = {
            "eb_n0_db": db,
            "noise_std": round(np_c["noise_std"], 5),
            "bit0_samples": [round(float(x), 4) for x in rx_s[sample_bits == 0]],
            "bit1_samples": [round(float(x), 4) for x in rx_s[sample_bits == 1]],
        }

    coding_gains = compute_supported_coding_gains(points)
    return {
        "metadata": {
            "code": "Rate 1/2, K=3, Generator (7, 5) Octal",
            "decoder": "Custom Hard-Decision Viterbi (Hamming Distance, Terminated)",
            "modulation": "BPSK (0 -> +1, 1 -> -1)",
            "bits_per_frame": bits_per_frame,
            "effective_rate": effective_rate,
            "min_bits_per_point": min_bits,
            "max_bits_per_point": max_bits,
            "target_errors_per_point": target_errors,
            "seed": seed,
        },
        "points": points,
        "coding_gains": coding_gains,
        "sample_distributions": distributions,
    }


def load_saved_ber_results() -> dict | None:
    """Load precomputed Monte Carlo results from results/ber_simulation_results.json if present."""
    path = RESULTS_DIR / "ber_simulation_results.json"
    if path.exists():
        with path.open("r", encoding="utf-8") as fh:
            return json.load(fh)
    return None


def get_demo_scenarios() -> list[dict]:
    """Execute and return all 5 presentation demonstration scenarios from real simulation code."""
    s1 = run_single_transmission(
        bits="1011",
        eb_n0_db=8.0,
        noise_mode="none",
        seed=101,
        terminate=True,
    )
    s2 = run_single_transmission(
        bits="1011",
        eb_n0_db=6.0,
        noise_mode="manual",
        manual_error_indices=[2],
        seed=102,
        terminate=True,
    )
    # 8 info bits + 2 tail = 20 encoded bits; 3 spread-out errors well within correction capability
    s3 = run_single_transmission(
        bits="10110100",
        eb_n0_db=5.0,
        noise_mode="manual",
        manual_error_indices=[1, 10, 17],
        seed=103,
        terminate=True,
    )
    # Burst of 6 errors in a short frame exceeds K=3 free distance d_free=5 -> shows real failure limit
    s4 = run_single_transmission(
        bits="10110100",
        eb_n0_db=0.0,
        noise_mode="manual",
        manual_error_indices=[0, 1, 2, 3, 4, 5],
        seed=104,
        terminate=True,
    )
    ber_data = load_saved_ber_results()

    return [
        {
            "id": "scenario_1",
            "number": 1,
            "title": "Scenario 1 — Noiseless Baseline",
            "short_label": "No Noise",
            "objective": "Verify exact encoding of 1011 -> 11 10 00 01 01 11 and zero-error Viterbi recovery.",
            "takeaway": "With zero channel errors, every branch along the true path has Hamming distance 0 and final path metric 0.",
            "simulation": s1,
        },
        {
            "id": "scenario_2",
            "number": 2,
            "title": "Scenario 2 — Single Encoded-Bit Error Correction",
            "short_label": "1-Bit Error",
            "objective": "Flip 1 encoded bit (index 2) on 1011 and observe Viterbi correcting it via d_free = 5.",
            "takeaway": "One flipped bit adds only +1 to the true path metric while rival paths accumulate >= 4, guaranteeing exact recovery.",
            "simulation": s2,
        },
        {
            "id": "scenario_3",
            "number": 3,
            "title": "Scenario 3 — Multiple Distributed Errors Recovered",
            "short_label": "3-Bit Errors",
            "objective": "Inject 3 distributed bit errors (indices 1, 10, 17) across a 20-bit frame and recover 10110100 cleanly.",
            "takeaway": "When errors are separated across trellis spans, Viterbi corrects multiple channel errors across the frame.",
            "simulation": s3,
        },
        {
            "id": "scenario_4",
            "number": 4,
            "title": "Scenario 4 — Excessive Burst Errors (Decoder Limit)",
            "short_label": "Excessive Noise",
            "objective": "Inject a dense 6-bit burst [0..5] exceeding K=3 error-correction capacity to demonstrate limitations.",
            "takeaway": "Convolutional codes have finite free distance (d_free=5); dense bursts cause an incorrect path to look closer than the true path.",
            "simulation": s4,
        },
        {
            "id": "scenario_5",
            "number": 5,
            "title": "Scenario 5 — Coded vs Uncoded BER Performance",
            "short_label": "BER Curve",
            "objective": "Compare genuine Monte Carlo BER vs Eb/N0 curves for coded and uncoded BPSK.",
            "takeaway": "At low Eb/N0 redundancy overhead slightly hurts hard-decision BER, but above ~3.5 dB coding gain emerges clearly.",
            "ber_data": ber_data,
        },
    ]
