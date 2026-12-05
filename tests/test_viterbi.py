"""Automated tests for custom Hard-Decision Viterbi Decoder."""

import numpy as np
import pytest

from src.encoder import convolutional_encode
from src.viterbi import viterbi_decode, viterbi_decode_batch_numpy


def test_error_free_decoding_mandatory():
    enc = convolutional_encode([1, 0, 1, 1], terminate=True)
    dec = viterbi_decode(enc["encoded_bits"], terminated=True)
    assert dec["decoded_info_bits"] == [1, 0, 1, 1]
    assert dec["final_path_metric"] == 0
    assert dec["final_state"] == 0
    assert dec["traceback_state_labels"] == ["00", "10", "01", "10", "11", "01", "00"]


def test_exhaustive_single_bit_errors_1011():
    enc = convolutional_encode([1, 0, 1, 1], terminate=True)
    coded = enc["encoded_bits"]
    for i in range(len(coded)):
        rx = list(coded)
        rx[i] ^= 1
        dec = viterbi_decode(rx, terminated=True)
        assert dec["decoded_info_bits"] == [1, 0, 1, 1], f"Failed at single flip index {i}"
        assert dec["final_path_metric"] == 1


def test_exhaustive_double_bit_errors_1011():
    # Rate 1/2 K=3 (7,5) has free distance d_free = 5 -> guarantees correcting all 2-bit errors!
    enc = convolutional_encode([1, 0, 1, 1], terminate=True)
    coded = enc["encoded_bits"]
    for i in range(len(coded)):
        for j in range(i + 1, len(coded)):
            rx = list(coded)
            rx[i] ^= 1
            rx[j] ^= 1
            dec = viterbi_decode(rx, terminated=True)
            assert dec["decoded_info_bits"] == [1, 0, 1, 1], f"Failed at double flip ({i}, {j})"


def test_verified_multiple_error_correction():
    info = [1, 0, 1, 1, 0, 1, 0, 0]
    enc = convolutional_encode(info, terminate=True)
    rx = list(enc["encoded_bits"])
    for idx in (1, 10, 17):
        rx[idx] ^= 1
    dec = viterbi_decode(rx, terminated=True)
    assert dec["decoded_info_bits"] == info


def test_short_long_all_zero_all_one_and_random():
    rng = np.random.default_rng(123)
    cases = [
        [0],
        [1],
        [0] * 16,
        [1] * 16,
        rng.integers(0, 2, size=500).tolist(),
    ]
    for info in cases:
        enc = convolutional_encode(info, terminate=True)
        dec = viterbi_decode(enc["encoded_bits"], terminated=True)
        assert dec["decoded_info_bits"] == info
        assert dec["final_path_metric"] == 0


def test_deterministic_tie_breaking():
    # Inject a tie-inducing received pattern and ensure scalar and batch produce identical deterministic output
    rx = [1, 0, 0, 1, 1, 1, 0, 0, 1, 0, 0, 1]
    dec = viterbi_decode(rx, terminated=True)
    batch = viterbi_decode_batch_numpy(np.array([rx], dtype=np.uint8), terminated=True)
    assert dec["decoded_info_bits"] == batch[0].tolist()


def test_batch_numpy_matches_scalar_decoder_exactly():
    rng = np.random.default_rng(999)
    rx_frames = rng.integers(0, 2, size=(80, 28), dtype=np.uint8)
    batch_decoded = viterbi_decode_batch_numpy(rx_frames, terminated=True)
    for k in range(rx_frames.shape[0]):
        scalar_decoded = viterbi_decode(rx_frames[k].tolist(), terminated=True)["decoded_info_bits"]
        assert batch_decoded[k].tolist() == scalar_decoded

    batch_unterm = viterbi_decode_batch_numpy(rx_frames, terminated=False)
    for k in range(rx_frames.shape[0]):
        scalar_unterm = viterbi_decode(rx_frames[k].tolist(), terminated=False)["decoded_info_bits"]
        assert batch_unterm[k].tolist() == scalar_unterm


def test_invalid_decoder_inputs():
    with pytest.raises(ValueError):
        viterbi_decode([])
    with pytest.raises(ValueError):
        viterbi_decode([1, 0, 1])  # odd length
    with pytest.raises(ValueError):
        viterbi_decode([1, 1], terminated=True)  # too short for 2 tail bits
    with pytest.raises(ValueError):
        viterbi_decode([0, 2, 1, 0], terminated=True)
