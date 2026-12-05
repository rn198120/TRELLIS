import React, { useState } from 'react';
import { BookOpen, CheckCircle2 } from 'lucide-react';

interface Topic {
  num: number;
  module: string;
  title: string;
  summary: string;
  example: string;
}

const TOPICS: Topic[] = [
  {
    num: 1,
    module: 'Module 1 — Foundations',
    title: 'Why Communication Channels Introduce Errors',
    summary:
      'Every real wireless or wired link adds thermal noise, interference, and attenuation. When random voltage spikes push a transmitted +1 V symbol below 0 V, the receiver mistakes a 0 for a 1.',
    example: 'At low Eb/N0 (e.g., 2 dB), roughly 3.8% of raw uncoded BPSK bits flip in transit.',
  },
  {
    num: 2,
    module: 'Module 1 — Foundations',
    title: 'Forward Error Correction (FEC)',
    summary:
      'FEC adds structured redundancy at the transmitter before sending data. Instead of requesting a retransmission, the receiver uses those extra parity relationships to detect and fix bit errors on the fly.',
    example: 'Send 4 info bits + 2 tail bits = 6 input bits, expanded to 12 encoded bits so errors can be repaired.',
  },
  {
    num: 3,
    module: 'Module 1 — Foundations',
    title: 'XOR (Modulo-2 Addition) Operation',
    summary:
      'Exclusive-OR outputs 1 when the inputs contain an odd number of 1s, and 0 when they have an even number of 1s. Modulo-2 addition has no carry bit: 1 ⊕ 1 = 0.',
    example: 'With u=1, m1=0, m2=1: v1 = 1 ⊕ 0 ⊕ 1 = 0, and v2 = 1 ⊕ 1 = 0.',
  },
  {
    num: 4,
    module: 'Module 1 — Foundations',
    title: 'Shift Registers',
    summary:
      'A shift register is a chain of 1-bit flip-flops (m1, m2). On each clock tick, the incoming bit u enters m1, the old m1 shifts into m2, and the old m2 drops off.',
    example: 'From state (m1=1, m2=0), input u=0 shifts to next state (u=0, m1=1) = 01.',
  },
  {
    num: 5,
    module: 'Module 2 — Convolutional Encoder',
    title: 'Coding Rate (R = k/n)',
    summary:
      'Coding rate R = k/n is the ratio of k input bits to n output bits per step. R = 1/2 means 1 input bit produces 2 output bits (100% redundancy). Terminating with 2 tail bits slightly reduces the effective rate to L / (2*(L+2)).',
    example: 'For L = 4 info bits (1011) terminated, 12 coded bits are sent: R_eff = 4/12 = 0.333.',
  },
  {
    num: 6,
    module: 'Module 2 — Convolutional Encoder',
    title: 'Constraint Length (K)',
    summary:
      'Constraint length K is the total number of bit stages influencing each output (1 current input + M memory registers). Here K = 3 because v1 and v2 depend on u, m1, and m2. Number of states is 2^(K-1) = 4.',
    example: 'K = 3 -> M = K - 1 = 2 registers -> 2^2 = 4 states (00, 01, 10, 11).',
  },
  {
    num: 7,
    module: 'Module 2 — Convolutional Encoder',
    title: 'Generator Polynomials (7, 5) Octal',
    summary:
      'Octal digits specify which taps connect to each XOR adder. 7 in octal = 111 in binary (connect u, m1, m2 to v1). 5 in octal = 101 in binary (connect u and m2 to v2, skipping m1).',
    example: 'g1 = (111) -> v1 = u ⊕ m1 ⊕ m2. g2 = (101) -> v2 = u ⊕ m2.',
  },
  {
    num: 8,
    module: 'Module 2 — Convolutional Encoder',
    title: 'State Transition Diagrams',
    summary:
      'A compact 4-node graph showing every legal transition between states 00, 01, 10, 11. Each arrow is labeled u / v1v2 (input bit / 2-bit output pair).',
    example: 'From state 10, input u=1 transitions to 11 while emitting 01.',
  },
  {
    num: 9,
    module: 'Module 3 — Viterbi Decoder',
    title: 'Trellis Diagrams',
    summary:
      'A trellis unrolls the 4-state diagram across time steps t = 0, 1, ..., T. Every valid codeword corresponds to one continuous path through the trellis starting at state 00 and ending at state 00.',
    example: 'Input 1011 (+00 tail) walks 00 → 10 → 01 → 10 → 11 → 01 → 00.',
  },
  {
    num: 10,
    module: 'Module 3 — Viterbi Decoder',
    title: 'Hamming Distance',
    summary:
      'Hamming distance counts how many bit positions differ between two equal-length binary words. It measures how many bit flips would be needed to turn an expected pair into the received pair.',
    example: 'Hamming(11, 10) = 1 (second bit differs). Hamming(11, 00) = 2.',
  },
  {
    num: 11,
    module: 'Module 3 — Viterbi Decoder',
    title: 'Branch Metrics (BM)',
    summary:
      'At time t, each trellis transition predicts an output pair (v1, v2). Its branch metric is the Hamming distance between that expected pair and the actual received pair (r1, r2).',
    example: 'If Rx = 00 and branch expects 10, BM = 1.',
  },
  {
    num: 12,
    module: 'Module 3 — Viterbi Decoder',
    title: 'Path Metrics (PM)',
    summary:
      'Path metric is the running cumulative Hamming distance from time 0 up to a given state at time t. Lower PM means a closer, more probable explanation of the received bits.',
    example: 'At t=0: PM[00] = 0, and unreachable states 01, 10, 11 start at +∞.',
  },
  {
    num: 13,
    module: 'Module 3 — Viterbi Decoder',
    title: 'Add-Compare-Select (ACS)',
    summary:
      'At each state, two branches arrive. Add each incoming BM to its predecessor PM, Compare the two candidate totals, and Select the smaller one (breaking ties deterministically by lower state index).',
    example: 'At state 00: cand from 00 = 2+0 = 2 vs cand from 01 = 1+2 = 3 -> select 00 (PM=2).',
  },
  {
    num: 14,
    module: 'Module 3 — Viterbi Decoder',
    title: 'Survivor Paths',
    summary:
      'By keeping only the single winning predecessor (the survivor) at each of the 4 states at every step, Viterbi keeps memory linear in sequence length instead of growing as 2^L.',
    example: 'Only 4 surviving paths exist at any step t, regardless of whether L = 10 or L = 1000.',
  },
  {
    num: 15,
    module: 'Module 3 — Viterbi Decoder',
    title: 'Traceback & Tail Termination',
    summary:
      'Once all received pairs are processed, the two zero tail bits force the encoder back to state 00. The decoder walks backward from state 00 following stored survivor pointers to recover the exact input bits, then strips the 2 tail bits.',
    example: 'Rx 11 00 00 01 01 11 (1 error) traces back with total PM=1 to recover 1011.',
  },
  {
    num: 16,
    module: 'Module 4 — Modulation & Performance',
    title: 'BPSK Modulation',
    summary:
      'Binary Phase-Shift Keying maps bit 0 to +1 and bit 1 to -1 (180° phase shift). Hard-decision demodulation simply checks the sign of the received voltage sample y against threshold 0.',
    example: 'y = +0.31 -> hard bit 0; y = -0.08 -> hard bit 1.',
  },
  {
    num: 17,
    module: 'Module 4 — Modulation & Performance',
    title: 'AWGN Channel',
    summary:
      'Additive White Gaussian Noise adds zero-mean Gaussian random perturbations n ~ N(0, σ²) independently to every transmitted BPSK symbol, modeling thermal receiver noise.',
    example: 'At higher σ, the +1 and -1 bell curves overlap across 0, causing more bit flips.',
  },
  {
    num: 18,
    module: 'Module 4 — Modulation & Performance',
    title: 'Eb/N0 & Fair Energy Normalization',
    summary:
      'Eb/N0 is energy per information bit divided by noise power spectral density. Because a R=1/2 code sends 2 channel symbols per info bit, each coded symbol gets half the energy (Es = R_eff * Eb), so σ² = 1 / (2 * R_eff * Eb/N0).',
    example: 'Comparing coded and uncoded at equal Eb/N0 ensures we do not cheat by giving the coded link free extra transmit power.',
  },
  {
    num: 19,
    module: 'Module 4 — Modulation & Performance',
    title: 'Bit Error Rate (BER)',
    summary:
      'BER = (number of bit errors) / (total transmitted information bits). Note that the 2 zero termination bits are excluded from BER error counts.',
    example: 'If 163 errors occur in 1,500,000 bits at 7 dB, BER = 1.09 × 10⁻⁴.',
  },
  {
    num: 20,
    module: 'Module 4 — Modulation & Performance',
    title: 'Coding Gain',
    summary:
      'Coding gain is the reduction in required Eb/N0 (in dB) for the coded system to achieve the same target BER as uncoded BPSK. Below the crossover (~3.8 dB), redundancy overhead actually hurts; above it, coding gain grows.',
    example: 'Measured in TRELLIS: +1.06 dB at BER = 10⁻³, +1.35 dB at BER = 10⁻⁴, +1.60 dB at BER = 10⁻⁵.',
  },
];

export const TabLearn: React.FC = () => {
  const [selectedNum, setSelectedNum] = useState<number>(1);
  const [quizChoice, setQuizChoice] = useState<number | null>(null);

  const activeTopic = TOPICS.find((t) => t.num === selectedNum) ?? TOPICS[0];

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
      {/* Topic Index */}
      <div className="lab-panel max-h-[78vh] overflow-y-auto p-3 xl:col-span-4">
        <div className="mb-2 flex items-center gap-2 px-1 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
          <BookOpen className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
          <span>20 Core Engineering Concepts</span>
        </div>
        <div className="space-y-1">
          {TOPICS.map((t) => {
            const active = t.num === selectedNum;
            return (
              <button
                key={t.num}
                type="button"
                onClick={() => {
                  setSelectedNum(t.num);
                  setQuizChoice(null);
                }}
                className={`flex w-full items-center gap-2.5 rounded px-2.5 py-2 text-left text-xs transition-colors ${
                  active
                    ? 'bg-[rgba(56,189,248,0.14)] text-[var(--accent-primary)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="font-mono-tech inline-flex h-5 w-6 shrink-0 items-center justify-center rounded border border-[var(--border-subtle)] text-[10px]">
                  {t.num.toString().padStart(2, '0')}
                </span>
                <span className="truncate">{t.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Topic Reader + Interactive Concept Check */}
      <div className="space-y-4 xl:col-span-8">
        <div className="lab-panel space-y-4 p-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-secondary)]">
              {activeTopic.module}
            </span>
            <span className="font-mono-tech text-xs text-[var(--text-muted)]">
              Concept {activeTopic.num} / 20
            </span>
          </div>

          <h2 className="text-xl font-semibold text-[var(--text-primary)]">
            {activeTopic.num}. {activeTopic.title}
          </h2>

          <p className="text-sm leading-relaxed text-[var(--text-primary)]">
            {activeTopic.summary}
          </p>

          <div className="lab-surface p-4">
            <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
              Worked Example (Matches TRELLIS Engine)
            </div>
            <p className="font-mono-tech text-xs leading-relaxed text-[var(--text-primary)]">
              {activeTopic.example}
            </p>
          </div>

          {/* Inline SVG visual diagram for key architectural intuition */}
          <div className="lab-surface p-4">
            <div className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">
              Quick Reference: Rate 1/2, K=3 (7,5)₈ Data Flow
            </div>
            <svg viewBox="0 0 640 85" className="w-full">
              {[
                { x: 10, t: 'u (info)', s: '1011 + 00' },
                { x: 140, t: 'Encoder', s: 'v1=u⊕m1⊕m2' },
                { x: 270, t: 'BPSK+AWGN', s: '0→+1, 1→-1' },
                { x: 400, t: 'Hard Demod', s: 'y≥0 → 0' },
                { x: 525, t: 'Viterbi ACS', s: 'Min Hamming' },
              ].map((b, i) => (
                <g key={b.t}>
                  <rect
                    x={b.x}
                    y={12}
                    width={108}
                    height={56}
                    rx={6}
                    fill="var(--bg-secondary)"
                    stroke="var(--border-strong)"
                  />
                  <text
                    x={b.x + 54}
                    y={34}
                    textAnchor="middle"
                    fill="var(--text-primary)"
                    fontSize="11"
                    fontWeight="600"
                  >
                    {b.t}
                  </text>
                  <text
                    x={b.x + 54}
                    y={53}
                    textAnchor="middle"
                    fill="var(--accent-primary)"
                    fontSize="10"
                    className="font-mono-tech"
                  >
                    {b.s}
                  </text>
                  {i < 4 && (
                    <line
                      x1={b.x + 108}
                      y1={40}
                      x2={b.x + 130}
                      y2={40}
                      stroke="var(--text-muted)"
                      strokeWidth="1.8"
                    />
                  )}
                </g>
              ))}
            </svg>
          </div>

          <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
            <button
              type="button"
              disabled={selectedNum <= 1}
              onClick={() => {
                setSelectedNum((n) => Math.max(1, n - 1));
                setQuizChoice(null);
              }}
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs disabled:opacity-40"
            >
              ← Previous Concept
            </button>
            <button
              type="button"
              disabled={selectedNum >= 20}
              onClick={() => {
                setSelectedNum((n) => Math.min(20, n + 1));
                setQuizChoice(null);
              }}
              className="rounded bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-[#09090B] disabled:opacity-40"
            >
              Next Concept →
            </button>
          </div>
        </div>

        {/* Interactive Self-Check */}
        <div className="lab-panel p-4">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Viva Readiness Check
          </h3>
          <p className="mb-3 text-xs text-[var(--text-primary)]">
            If the encoder is in state <code className="font-mono-tech">11</code> (m1=1, m2=1) and receives a tail bit <code className="font-mono-tech">u=0</code>, what are <code className="font-mono-tech">(v1, v2)</code> and the next state?
          </p>
          <div className="flex flex-wrap gap-2">
            {[
              { label: 'v1v2 = 01, next state = 01', correct: true },
              { label: 'v1v2 = 11, next state = 00', correct: false },
              { label: 'v1v2 = 10, next state = 10', correct: false },
            ].map((opt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setQuizChoice(idx)}
                className={`font-mono-tech rounded border px-3 py-1.5 text-xs ${
                  quizChoice === idx
                    ? opt.correct
                      ? 'border-[var(--success)] bg-[rgba(52,211,153,0.14)] text-[var(--success)]'
                      : 'border-[var(--error)] bg-[rgba(248,113,113,0.14)] text-[var(--error)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          {quizChoice !== null && (
            <div className="mt-2 flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--success)]" />
              <span>
                v1 = 0⊕1⊕1 = 0, v2 = 0⊕1 = 1 → output 01; next state = (u, m1) = (0, 1) = 01.
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
