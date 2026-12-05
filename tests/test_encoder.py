"""Automated tests for custom Rate 1/2, K=3, (7,5)_8 Convolutional Encoder."""

import pytest

from src.encoder import (
    STATE_LABELS,
    build_state_transition_table,
    convolutional_encode,
    parse_bit_string,
)


def test_mandatory_1011_unterminated():
    res = convolutional_encode([1, 0, 1, 1], terminate=False)
    assert res["encoded_grouped"] == "11 10 00 01"
    assert res["encoded_bits"] == [1, 1, 1, 0, 0, 0, 0, 1]
    assert len(res["encoded_bits"]) == 8
    assert res["final_state_label"] == "11"


def test_mandatory_1011_terminated():
    res = convolutional_encode([1, 0, 1, 1], terminate=True)
    assert res["encoded_grouped"] == "11 10 00 01 01 11"
    assert res["encoded_bits"] == [1, 1, 1, 0, 0, 0, 0, 1, 0, 1, 1, 1]
    assert len(res["encoded_bits"]) == 12
    assert res["tail_bits"] == [0, 0]
    assert res["final_state"] == 0
    assert res["final_state_label"] == "00"


def test_all_eight_state_transitions():
    table = build_state_transition_table()
    assert len(table) == 8
    expected = {
        ("00", 0): ("00", "00"),
        ("00", 1): ("10", "11"),
        ("01", 0): ("00", "11"),
        ("01", 1): ("10", "00"),
        ("10", 0): ("01", "10"),
        ("10", 1): ("11", "01"),
        ("11", 0): ("01", "01"),
        ("11", 1): ("11", "10"),
    }
    for row in table:
        key = (row["prev_state_label"], row["input_bit"])
        assert key in expected
        assert (row["next_state_label"], row["output_pair"]) == expected[key]


@pytest.mark.parametrize("length", [1, 2, 4, 15, 64, 250])
def test_output_length_and_termination(length: int):
    bits = [i % 2 for i in range(length)]
    res_term = convolutional_encode(bits, terminate=True)
    assert len(res_term["encoded_bits"]) == 2 * (length + 2)
    assert res_term["final_state"] == 0
    assert res_term["final_state_label"] == STATE_LABELS[0]

    res_unterm = convolutional_encode(bits, terminate=False)
    assert len(res_unterm["encoded_bits"]) == 2 * length


def test_all_zero_and_all_one_sequences():
    zeros = convolutional_encode([0] * 10, terminate=True)
    assert all(b == 0 for b in zeros["encoded_bits"])

    ones = convolutional_encode([1, 1, 1, 1], terminate=True)
    # 1->(11,10), 1->(01,11), 1->(10,11), 1->(10,11), 0->(01,01), 0->(11,00)
    assert ones["encoded_grouped"] == "11 01 10 10 01 11"
    assert ones["final_state"] == 0


def test_invalid_inputs_rejected():
    with pytest.raises(ValueError):
        convolutional_encode([])
    with pytest.raises(ValueError):
        convolutional_encode([0, 2, 1])
    with pytest.raises(ValueError):
        convolutional_encode("1011")  # type: ignore[arg-type]
    with pytest.raises(ValueError):
        parse_bit_string("")
    with pytest.raises(ValueError):
        parse_bit_string("10a1")
