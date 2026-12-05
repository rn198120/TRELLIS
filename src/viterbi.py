"""Custom Hard-Decision Viterbi Decoder for Rate 1/2, K=3, (7, 5) Octal Convolutional Code.

Implements the complete Viterbi algorithm from scratch:
- Trellis construction directly from encoder shift-register equations
- Initial state metric: PM[0] = 0, PM[1..3] = +inf
- Hamming-distance branch metric
- Add-Compare-Select (ACS) with deterministic tie-breaking (smaller prev_state index wins)
- Predecessor & input-bit survivor storage
- Terminated (final state 00) or unterminated (min final PM) traceback
- Vectorized NumPy batch decoder matching the scalar decoder bit-for-bit
"""

from __future__ import annotations

import math
from typing import Sequence

import numpy as np

from .encoder import STATE_LABELS, bits_to_string, encode_step, validate_bits


def build_trellis() -> dict:
    """Build forward and backward trellis adjacency structures from encoder logic."""
    next_state = [[0, 0] for _ in range(4)]
    output_bits = [[(0, 0), (0, 0)] for _ in range(4)]
    predecessors: list[list[dict]] = [[] for _ in range(4)]

    for prev_s in range(4):
        for u in (0, 1):
            _, _, v1, v2, nxt_s, _ = encode_step(prev_s, u)
            next_state[prev_s][u] = nxt_s
            output_bits[prev_s][u] = (v1, v2)
            predecessors[nxt_s].append(
                {
                    "prev_state": prev_s,
                    "prev_state_label": STATE_LABELS[prev_s],
                    "input_bit": u,
                    "expected_bits": [v1, v2],
                    "expected_pair": f"{v1}{v2}",
                    "next_state": nxt_s,
                    "next_state_label": STATE_LABELS[nxt_s],
                }
            )

    # Sort predecessors deterministically by ascending prev_state index
    for nxt_s in range(4):
        predecessors[nxt_s].sort(key=lambda item: item["prev_state"])

    return {
        "num_states": 4,
        "state_labels": list(STATE_LABELS),
        "next_state": next_state,
        "output_bits": output_bits,
        "predecessors": predecessors,
    }


_TRELLIS = build_trellis()


def _serialize_metric(val: float) -> int | None:
    """Convert finite path metric to int, and +inf to None (JSON-safe)."""
    if math.isinf(val):
        return None
    return int(val)


def viterbi_decode(rx_bits: Sequence[int], terminated: bool = True) -> dict:
    """Decode a hard-decision received binary sequence using the custom Viterbi algorithm.

    Args:
        rx_bits: Non-empty sequence of binary {0, 1} bits of even length.
                 If terminated=True, length must be >= 4 (at least 2 tail steps).
        terminated: If True, traceback starts from state 00 and the last 2 decoded bits
                    (tail flush bits) are excluded from decoded_info_bits.

    Returns:
        Structured dictionary containing decoded bits, traceback states/transitions,
        and full per-step ACS internals for visualization.
    """
    bits = validate_bits(rx_bits)
    if len(bits) % 2 != 0:
        raise ValueError(
            f"Received sequence length ({len(bits)}) must be even for a Rate 1/2 code."
        )
    num_steps = len(bits) // 2
    if terminated and num_steps < 2:
        raise ValueError(
            "Terminated decoding requires at least 4 received bits (2 trellis steps for 2 tail bits)."
        )

    predecessors = _TRELLIS["predecessors"]

    # Initialize path metrics: state 00 starts at 0, all other states at +inf
    prev_pm: list[float] = [0.0, math.inf, math.inf, math.inf]
    survivor_prev: list[list[int]] = [[-1] * 4 for _ in range(num_steps)]
    survivor_input: list[list[int]] = [[-1] * 4 for _ in range(num_steps)]
    steps: list[dict] = []

    for t in range(num_steps):
        r1 = bits[2 * t]
        r2 = bits[2 * t + 1]
        rx_pair_str = f"{r1}{r2}"
        new_pm: list[float] = [math.inf] * 4
        state_details: list[dict] = []
        step_notes: list[str] = []

        for s_next in range(4):
            candidates: list[dict] = []
            best_metric = math.inf
            best_idx = -1

            # Evaluate incoming branches ordered by ascending prev_state
            for cand_idx, edge in enumerate(predecessors[s_next]):
                s_prev = edge["prev_state"]
                u = edge["input_bit"]
                e1, e2 = edge["expected_bits"]
                bm = (1 if r1 != e1 else 0) + (1 if r2 != e2 else 0)
                pm_before = prev_pm[s_prev]
                cand_pm = math.inf if math.isinf(pm_before) else pm_before + bm

                candidates.append(
                    {
                        "prev_state": s_prev,
                        "prev_state_label": STATE_LABELS[s_prev],
                        "input_bit": u,
                        "expected_bits": [e1, e2],
                        "expected_pair": edge["expected_pair"],
                        "branch_metric": bm,
                        "prev_path_metric": _serialize_metric(pm_before),
                        "candidate_path_metric": _serialize_metric(cand_pm),
                        "reachable": not math.isinf(pm_before),
                        "selected": False,
                    }
                )

                # Strict '<' ensures deterministic tie-break: smaller prev_state wins
                if cand_pm < best_metric:
                    best_metric = cand_pm
                    best_idx = cand_idx

            is_tie = False
            reachable_cands = [c for c in candidates if c["reachable"]]
            if len(reachable_cands) == 2 and (
                reachable_cands[0]["candidate_path_metric"]
                == reachable_cands[1]["candidate_path_metric"]
            ):
                is_tie = True

            if best_idx != -1:
                candidates[best_idx]["selected"] = True
                chosen = candidates[best_idx]
                new_pm[s_next] = float(best_metric)
                survivor_prev[t][s_next] = chosen["prev_state"]
                survivor_input[t][s_next] = chosen["input_bit"]

                if len(reachable_cands) == 1:
                    step_notes.append(
                        f"State {STATE_LABELS[s_next]}: only {chosen['prev_state_label']} is reachable "
                        f"(BM={chosen['branch_metric']}, PM={int(best_metric)})."
                    )
                else:
                    other = candidates[1 - best_idx]
                    tie_note = " [tie resolved by lower state index]" if is_tie else ""
                    step_notes.append(
                        f"State {STATE_LABELS[s_next]}: {chosen['prev_state_label']} (PM={chosen['candidate_path_metric']}) "
                        f"beats {other['prev_state_label']} (PM={other['candidate_path_metric']}){tie_note}."
                    )
            else:
                survivor_prev[t][s_next] = -1
                survivor_input[t][s_next] = -1
                step_notes.append(
                    f"State {STATE_LABELS[s_next]}: unreachable at step t={t + 1}."
                )

            state_details.append(
                {
                    "state": s_next,
                    "state_label": STATE_LABELS[s_next],
                    "candidates": candidates,
                    "is_tie": is_tie,
                    "survivor_prev_state": survivor_prev[t][s_next],
                    "survivor_prev_label": (
                        STATE_LABELS[survivor_prev[t][s_next]]
                        if survivor_prev[t][s_next] >= 0
                        else None
                    ),
                    "survivor_input_bit": survivor_input[t][s_next],
                    "new_path_metric": _serialize_metric(new_pm[s_next]),
                }
            )

        steps.append(
            {
                "step_index": t,
                "received_bits": [r1, r2],
                "received_pair": rx_pair_str,
                "prev_path_metrics": [_serialize_metric(v) for v in prev_pm],
                "new_path_metrics": [_serialize_metric(v) for v in new_pm],
                "states": state_details,
                "explanation": (
                    f"Time t={t + 1} (received pair {rx_pair_str}): " + " ".join(step_notes)
                ),
            }
        )
        prev_pm = new_pm

    # Select final state for traceback
    if terminated:
        final_state = 0
    else:
        final_state = 0
        best_final = prev_pm[0]
        for s in range(1, 4):
            if prev_pm[s] < best_final:
                best_final = prev_pm[s]
                final_state = s

    final_pm = prev_pm[final_state]
    if math.isinf(final_pm):
        raise ValueError(
            "Traceback failed: final state is unreachable (invalid trellis termination)."
        )

    # Traceback from t = num_steps - 1 down to 0
    traceback_states: list[int] = [0] * (num_steps + 1)
    traceback_states[num_steps] = final_state
    decoded_rev: list[int] = []
    traceback_transitions_rev: list[dict] = []

    curr_state = final_state
    for t in range(num_steps - 1, -1, -1):
        prev_s = survivor_prev[t][curr_state]
        u = survivor_input[t][curr_state]
        if prev_s < 0 or u < 0:
            raise RuntimeError(
                f"Corrupted survivor table during traceback at t={t}, state={curr_state}."
            )
        _, _, v1, v2, _, _ = encode_step(prev_s, u)
        r1 = bits[2 * t]
        r2 = bits[2 * t + 1]
        bm = (1 if r1 != v1 else 0) + (1 if r2 != v2 else 0)

        traceback_states[t] = prev_s
        decoded_rev.append(u)
        traceback_transitions_rev.append(
            {
                "step_index": t,
                "from_state": prev_s,
                "from_state_label": STATE_LABELS[prev_s],
                "to_state": curr_state,
                "to_state_label": STATE_LABELS[curr_state],
                "input_bit": u,
                "expected_pair": f"{v1}{v2}",
                "received_pair": f"{r1}{r2}",
                "branch_metric": bm,
                "is_tail": terminated and (t >= num_steps - 2),
            }
        )
        curr_state = prev_s

    decoded_all_bits = list(reversed(decoded_rev))
    traceback_transitions = list(reversed(traceback_transitions_rev))
    decoded_info_bits = decoded_all_bits[:-2] if terminated else list(decoded_all_bits)

    return {
        "received_bits": bits,
        "received_grouped": bits_to_string(bits, group_size=2),
        "terminated": terminated,
        "num_steps": num_steps,
        "final_state": final_state,
        "final_state_label": STATE_LABELS[final_state],
        "final_path_metric": int(final_pm),
        "decoded_all_bits": decoded_all_bits,
        "decoded_info_bits": decoded_info_bits,
        "decoded_info_string": bits_to_string(decoded_info_bits),
        "decoded_all_string": bits_to_string(decoded_all_bits),
        "traceback_states": traceback_states,
        "traceback_state_labels": [STATE_LABELS[s] for s in traceback_states],
        "traceback_transitions": traceback_transitions,
        "steps": steps,
        "trellis": _TRELLIS,
    }


# Precomputed lookup tables for vectorized NumPy batch Viterbi decoding
_PREV_STATES_FOR_NEXT = np.array([[0, 1], [2, 3], [0, 1], [2, 3]], dtype=np.int32)
_INPUT_BIT_FOR_NEXT = np.array([0, 0, 1, 1], dtype=np.int32)
# Expected encoded outputs (0..3 -> 00, 01, 10, 11) for incoming branch (next_state, branch_idx)
_EXPECTED_PAIR_CODE = np.zeros((4, 2), dtype=np.int32)
for _ns in range(4):
    for _bi, _edge in enumerate(_TRELLIS["predecessors"][_ns]):
        _e1, _e2 = _edge["expected_bits"]
        _EXPECTED_PAIR_CODE[_ns, _bi] = (_e1 << 1) | _e2

# Hamming distance table: shape (4 rx_pair_code, 4 expected_pair_code) -> {0, 1, 2}
_HAMMING_LUT = np.zeros((4, 4), dtype=np.int32)
for _r in range(4):
    for _e in range(4):
        _xor = _r ^ _e
        _HAMMING_LUT[_r, _e] = ((_xor >> 1) & 1) + (_xor & 1)


def viterbi_decode_batch_numpy(
    rx_bits_2d: np.ndarray, terminated: bool = True
) -> np.ndarray:
    """Vectorized hard-decision Viterbi decoder across a batch of frames.

    Implements the exact same ACS, initialization, deterministic tie-breaking
    (smaller prev_state index wins), and traceback as `viterbi_decode()`.

    Args:
        rx_bits_2d: 2D array of shape (num_frames, num_coded_bits) with values in {0, 1}.
        terminated: Whether frames are terminated with 2 zero tail bits.

    Returns:
        2D uint8 array of decoded information bits of shape (num_frames, num_info_bits).
    """
    arr = np.asarray(rx_bits_2d, dtype=np.int32)
    if arr.ndim != 2:
        raise ValueError("rx_bits_2d must be a 2D array of shape (num_frames, num_coded_bits).")
    num_frames, num_coded_bits = arr.shape
    if num_coded_bits == 0 or num_coded_bits % 2 != 0:
        raise ValueError("num_coded_bits must be a positive even integer.")
    num_steps = num_coded_bits // 2
    if terminated and num_steps < 2:
        raise ValueError("Terminated decoding requires at least 4 coded bits per frame.")

    # Convert pairs to 2-bit integers in {0, 1, 2, 3}
    rx_pairs = (arr[:, 0::2] << 1) | arr[:, 1::2]  # (F, T)

    # Use large integer sentinel safely above max possible path metric (2 * T)
    INF_SENTINEL = 10**9
    pm = np.full((num_frames, 4), INF_SENTINEL, dtype=np.int64)
    pm[:, 0] = 0

    survivor_prev = np.empty((num_frames, num_steps, 4), dtype=np.int8)
    frame_idx = np.arange(num_frames)

    for t in range(num_steps):
        pair_t = rx_pairs[:, t]  # (F,)
        new_pm = np.empty((num_frames, 4), dtype=np.int64)

        for s_next in range(4):
            p0, p1 = _PREV_STATES_FOR_NEXT[s_next]
            e0, e1 = _EXPECTED_PAIR_CODE[s_next]

            bm0 = _HAMMING_LUT[pair_t, e0]
            bm1 = _HAMMING_LUT[pair_t, e1]

            c0 = pm[:, p0] + bm0
            c1 = pm[:, p1] + bm1

            # Deterministic tie-break: c0 (smaller prev_state p0 < p1) wins on c0 <= c1
            choose_0 = c0 <= c1
            new_pm[:, s_next] = np.where(choose_0, c0, c1)
            survivor_prev[:, t, s_next] = np.where(choose_0, p0, p1)

        pm = new_pm

    if terminated:
        curr_state = np.zeros(num_frames, dtype=np.int32)
    else:
        # np.argmin selects the smallest state index on ties
        curr_state = np.argmin(pm, axis=1).astype(np.int32)

    decoded_all = np.empty((num_frames, num_steps), dtype=np.uint8)
    for t in range(num_steps - 1, -1, -1):
        decoded_all[:, t] = _INPUT_BIT_FOR_NEXT[curr_state]
        curr_state = survivor_prev[frame_idx, t, curr_state].astype(np.int32)

    if terminated:
        return decoded_all[:, :-2]
    return decoded_all
