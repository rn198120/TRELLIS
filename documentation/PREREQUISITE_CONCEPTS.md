# Prerequisite Concepts for Complete Beginners

You do not need prior coding theory knowledge to understand this project. Master these five building blocks first:

## 1. Binary Bits and Modulo-2 Addition (XOR)
Digital messages are sequences of `0` and `1`. Convolutional encoders combine bits using **XOR (`⊕`)**:
- `0 ⊕ 0 = 0`
- `0 ⊕ 1 = 1`
- `1 ⊕ 0 = 1`
- `1 ⊕ 1 = 0` *(Think: count the 1s. Odd number of 1s → `1`; even number of 1s → `0`.)*

## 2. Shift Registers (Memory Elements)
A D-flip-flop stores 1 bit for one clock tick. Our encoder uses **two memory elements** `(m1, m2)`.
- Before a new input bit `u` arrives, the current memory `(m1, m2)` is called the **current state** (`00`, `01`, `10`, or `11`).
- After computing the outputs, `u` slides into `m1`, old `m1` slides into `m2`, and old `m2` exits. So **next state = `(u, m1)`**.

## 3. Hamming Distance
Hamming distance between two equal-length binary pairs is simply **the count of positions where they differ**:
- `Hamming("11", "11") = 0` (exact match)
- `Hamming("11", "10") = 1` (1 bit differs)
- `Hamming("11", "00") = 2` (both bits differ)

## 4. BPSK & Hard-Decision Demodulation
To transmit bits over an analog channel:
- Bit `0` is sent as voltage **`+1.0`**
- Bit `1` is sent as voltage **`-1.0`**
Gaussian noise adds a random fluctuation `n`. The **hard-decision demodulator** simply checks the sign:
- If received voltage `y >= 0`, decide bit `0`.
- If received voltage `y < 0`, decide bit `1`.

## 5. Signal-to-Noise Ratio (`Eb/N0`) and `BER`
- **`Eb/N0` (in dB):** Energy per **information bit** divided by noise spectral density. Larger `Eb/N0` means a cleaner channel.
- **`BER` (Bit Error Rate):** Fraction of information bits decoded incorrectly (`errors / total_info_bits`). Lower BER is better.
