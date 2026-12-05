"""Custom Rate 1/2, K=3, Generator (7, 5) Octal Convolutional Encoder.

Implemented from scratch using shift-register logic and modulo-2 (XOR) operations:
- Memory registers: (m1, m2), state index = 2*m1 + m2
- Output 1 (g1 = 111_2 = 7_8): v1 = u XOR m1 XOR m2
- Output 2 (g2 = 101_2 = 5_8): v2 = u XOR m2
- Next state: (u, m1) -> index 2*u + m1
"""

from __future__ import annotations

from typing import Iterable, Sequence

STATE_LABELS: tuple[str, ...] = ("00", "01", "10", "11")


def validate_bits(bits: Sequence[int] | Iterable[int]) -> list[int]:
    """Validate and normalize a sequence of binary bits {0, 1}."""
    if isinstance(bits, (str, bytes)):
        raise ValueError("Expected a sequence of integers {0, 1}; use parse_bit_string() for strings.")
    normalized = [int(b) for b in bits]
    if len(normalized) == 0:
        raise ValueError("Input bit sequence must not be empty.")
    for idx, b in enumerate(normalized):
        if b not in (0, 1):
            raise ValueError(f"Invalid bit value {b!r} at index {idx}; only 0 and 1 are allowed.")
    return normalized


def parse_bit_string(bit_str: str) -> list[int]:
    """Parse a binary string (spaces allowed) into a validated list of 0/1 ints."""
    cleaned = "".join(bit_str.split())
    if not cleaned:
        raise ValueError("Bit string must not be empty.")
    bits: list[int] = []
    for idx, ch in enumerate(cleaned):
        if ch not in ("0", "1"):
            raise ValueError(f"Invalid character {ch!r} at position {idx}; only '0' and '1' are allowed.")
        bits.append(1 if ch == "1" else 0)
    return bits


def bits_to_string(bits: Sequence[int], group_size: int = 0) -> str:
    """Format a bit sequence as a compact binary string, optionally grouped."""
    raw = "".join("1" if int(b) else "0" for b in bits)
    if group_size > 0:
        return " ".join(raw[i : i + group_size] for i in range(0, len(raw), group_size))
    return raw


def encode_step(state: int, u: int) -> tuple[int, int, int, int, int, int]:
    """Compute single-step shift-register outputs and next state.

    Returns:
        (m1, m2, v1, v2, next_state, output_int)
    """
    if state not in (0, 1, 2, 3):
        raise ValueError(f"Invalid encoder state {state}; expected 0..3.")
    if u not in (0, 1):
        raise ValueError(f"Invalid input bit {u}; expected 0 or 1.")
    m1 = (state >> 1) & 1
    m2 = state & 1
    v1 = u ^ m1 ^ m2
    v2 = u ^ m2
    next_state = (u << 1) | m1
    output_int = (v1 << 1) | v2
    return m1, m2, v1, v2, next_state, output_int


def build_state_transition_table() -> list[dict]:
    """Generate the complete 8-entry state transition table for R=1/2, K=3, (7,5)_8."""
    table: list[dict] = []
    for state in range(4):
        m1 = (state >> 1) & 1
        m2 = state & 1
        for u in (0, 1):
            _, _, v1, v2, next_state, _ = encode_step(state, u)
            table.append(
                {
                    "prev_state": state,
                    "prev_state_label": STATE_LABELS[state],
                    "m1": m1,
                    "m2": m2,
                    "input_bit": u,
                    "v1": v1,
                    "v2": v2,
                    "output_pair": f"{v1}{v2}",
                    "output_bits": [v1, v2],
                    "next_state": next_state,
                    "next_state_label": STATE_LABELS[next_state],
                    "v1_expr": f"{u} XOR {m1} XOR {m2} = {v1}",
                    "v2_expr": f"{u} XOR {m2} = {v2}",
                }
            )
    return table


def convolutional_encode(bits: Sequence[int], terminate: bool = True) -> dict:
    """Encode a binary sequence from initial state 00 using shift-register + XOR logic.

    Args:
        bits: Non-empty sequence of information bits in {0, 1}.
        terminate: If True, append two 0 tail bits to flush the 2 memory registers back to state 00.

    Returns:
        Dictionary containing input/output bit arrays, grouped strings, step-by-step trace,
        final state, effective code rate, and the state transition table.
    """
    info_bits = validate_bits(bits)
    tail_bits = [0, 0] if terminate else []
    padded_bits = info_bits + tail_bits

    state = 0  # Initial encoder state 00
    encoded_bits: list[int] = []
    encoded_pairs: list[str] = []
    steps: list[dict] = []

    num_info = len(info_bits)
    for idx, u in enumerate(padded_bits):
        m1, m2, v1, v2, next_state, _ = encode_step(state, u)
        is_tail = idx >= num_info
        prev_label = STATE_LABELS[state]
        next_label = STATE_LABELS[next_state]
        pair_str = f"{v1}{v2}"

        encoded_bits.extend((v1, v2))
        encoded_pairs.append(pair_str)

        role = "tail flush bit" if is_tail else "information bit"
        explanation = (
            f"Step {idx + 1}: Input u={u} ({role}) enters with memory (m1={m1}, m2={m2}, state {prev_label}). "
            f"v1 = {u} XOR {m1} XOR {m2} = {v1}, v2 = {u} XOR {m2} = {v2}, producing {pair_str}. "
            f"Shift register updates to (u={u}, m1={m1}) -> next state {next_label}."
        )

        steps.append(
            {
                "step_index": idx,
                "is_tail": is_tail,
                "input_bit": u,
                "prev_state": state,
                "prev_state_label": prev_label,
                "m1": m1,
                "m2": m2,
                "v1": v1,
                "v2": v2,
                "v1_expr": f"{u} XOR {m1} XOR {m2} = {v1}",
                "v2_expr": f"{u} XOR {m2} = {v2}",
                "output_bits": [v1, v2],
                "output_pair": pair_str,
                "next_state": next_state,
                "next_state_label": next_label,
                "explanation": explanation,
            }
        )
        state = next_state

    effective_rate = len(info_bits) / len(encoded_bits)
    return {
        "input_bits": info_bits,
        "tail_bits": tail_bits,
        "padded_input_bits": padded_bits,
        "encoded_bits": encoded_bits,
        "encoded_pairs": encoded_pairs,
        "encoded_grouped": " ".join(encoded_pairs),
        "input_string": bits_to_string(info_bits),
        "encoded_string": bits_to_string(encoded_bits),
        "terminated": terminate,
        "initial_state": 0,
        "initial_state_label": STATE_LABELS[0],
        "final_state": state,
        "final_state_label": STATE_LABELS[state],
        "nominal_rate": 0.5,
        "effective_rate": effective_rate,
        "steps": steps,
        "transition_table": build_state_transition_table(),
    }
