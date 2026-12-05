"""TRELLIS Digital Communication Laboratory — Rate 1/2, K=3 (7,5) Convolutional Encoder & Viterbi Decoder."""

from .encoder import (
    STATE_LABELS,
    build_state_transition_table,
    convolutional_encode,
    parse_bit_string,
    bits_to_string,
)
from .viterbi import (
    build_trellis,
    viterbi_decode,
    viterbi_decode_batch_numpy,
)
from .channel import (
    bpsk_modulate,
    bpsk_demodulate_hard,
    compute_noise_params,
    add_awgn,
    inject_bit_errors,
    theoretical_uncoded_bpsk_ber,
)

__all__ = [
    "STATE_LABELS",
    "build_state_transition_table",
    "convolutional_encode",
    "parse_bit_string",
    "bits_to_string",
    "build_trellis",
    "viterbi_decode",
    "viterbi_decode_batch_numpy",
    "bpsk_modulate",
    "bpsk_demodulate_hard",
    "compute_noise_params",
    "add_awgn",
    "inject_bit_errors",
    "theoretical_uncoded_bpsk_ber",
]
