"""BPSK Modulation, AWGN Channel with Accurate Eb/N0 Normalization, and Manual Error Injection.

Conventions:
- BPSK Mapping: bit 0 -> +1.0, bit 1 -> -1.0 (Es = 1.0)
- Hard-decision Demodulator: bit 0 if y >= 0.0 else bit 1
- Real-valued AWGN variance for real BPSK baseband:
    sigma^2 = N0 / 2 = 1 / (2 * R_eff * (Eb / N0)_linear)
  where R_eff = 1.0 for uncoded BPSK, R_eff = L / (2 * (L + 2)) for terminated R=1/2 coded BPSK,
  and R_eff = 0.5 for unterminated R=1/2 coded BPSK.
"""

from __future__ import annotations

import math
from typing import Iterable, Sequence

import numpy as np

from .encoder import validate_bits


def bpsk_modulate(bits: Sequence[int]) -> np.ndarray:
    """Map binary {0, 1} bits to BPSK symbols {+1.0, -1.0}."""
    arr = np.asarray(bits, dtype=np.int8)
    if arr.ndim != 1 or arr.size == 0:
        raise ValueError("Input bits for BPSK modulation must be a non-empty 1D sequence.")
    if not np.all((arr == 0) | (arr == 1)):
        raise ValueError("BPSK modulation requires binary values in {0, 1}.")
    return np.where(arr == 0, 1.0, -1.0).astype(np.float64)


def bpsk_demodulate_hard(rx_signal: Sequence[float] | np.ndarray) -> list[int]:
    """Hard-decision BPSK demodulation with threshold at 0.0: y >= 0 -> 0, y < 0 -> 1."""
    arr = np.asarray(rx_signal, dtype=np.float64)
    if arr.ndim != 1 or arr.size == 0:
        raise ValueError("Received signal must be a non-empty 1D array.")
    return [0 if float(val) >= 0.0 else 1 for val in arr]


def compute_noise_params(eb_n0_db: float, effective_rate: float = 1.0) -> dict:
    """Compute linear SNR, Es/N0, N0, and real-valued AWGN variance/std."""
    if effective_rate <= 0.0 or effective_rate > 1.0:
        raise ValueError(f"effective_rate must be in (0, 1]; got {effective_rate}.")
    eb_n0_linear = 10.0 ** (float(eb_n0_db) / 10.0)
    es_n0_linear = effective_rate * eb_n0_linear
    es_n0_db = 10.0 * math.log10(es_n0_linear)
    # With Es = 1.0, Eb = 1.0 / R_eff, so N0 = Eb / (Eb/N0) = 1 / (R_eff * eb_n0_linear)
    n0 = 1.0 / (effective_rate * eb_n0_linear)
    noise_variance = n0 / 2.0
    noise_std = math.sqrt(noise_variance)
    return {
        "eb_n0_db": float(eb_n0_db),
        "eb_n0_linear": eb_n0_linear,
        "effective_rate": float(effective_rate),
        "es_n0_db": es_n0_db,
        "es_n0_linear": es_n0_linear,
        "n0": n0,
        "noise_variance": noise_variance,
        "noise_std": noise_std,
    }


def add_awgn(
    symbols: np.ndarray,
    eb_n0_db: float,
    effective_rate: float = 1.0,
    rng: np.random.Generator | None = None,
    seed: int | None = None,
) -> tuple[np.ndarray, np.ndarray, dict]:
    """Add real-valued zero-mean AWGN calibrated to Eb/N0 and effective code rate."""
    params = compute_noise_params(eb_n0_db, effective_rate)
    if rng is None:
        rng = np.random.default_rng(seed)
    noise = rng.normal(loc=0.0, scale=params["noise_std"], size=symbols.shape)
    rx = symbols + noise
    return rx, noise, params


def inject_bit_errors(bits: Sequence[int], error_indices: Iterable[int]) -> list[int]:
    """Flip encoded bits at the specified 0-based indices for deterministic testing."""
    corrupted = validate_bits(bits)
    unique_indices = sorted(set(int(idx) for idx in error_indices))
    for idx in unique_indices:
        if idx < 0 or idx >= len(corrupted):
            raise ValueError(
                f"Error injection index {idx} out of range for bit sequence of length {len(corrupted)}."
            )
        corrupted[idx] ^= 1
    return corrupted


def theoretical_uncoded_bpsk_ber(eb_n0_db: float) -> float:
    """Exact theoretical BER for coherent uncoded BPSK over AWGN: Q(sqrt(2*Eb/N0)) = 0.5*erfc(sqrt(Eb/N0))."""
    eb_n0_linear = 10.0 ** (float(eb_n0_db) / 10.0)
    return 0.5 * math.erfc(math.sqrt(eb_n0_linear))
