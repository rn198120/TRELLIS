"""Generate high-resolution PNG (300 DPI) and vector SVG presentation figures."""

from __future__ import annotations

import json
import math
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.patches as patches
import matplotlib.pyplot as plt
import numpy as np

from .simulation import PROJECT_ROOT, RESULTS_DIR, run_single_transmission

FIGURES_DIR = PROJECT_ROOT / "figures"

plt.rcParams.update(
    {
        "font.family": "DejaVu Sans",
        "axes.edgecolor": "#CBD5E1",
        "axes.linewidth": 1.0,
        "figure.facecolor": "#FFFFFF",
        "axes.facecolor": "#FFFFFF",
    }
)


def _save_both(fig: plt.Figure, stem: str) -> None:
    FIGURES_DIR.mkdir(parents=True, exist_ok=True)
    fig.savefig(FIGURES_DIR / f"{stem}.png", dpi=300, bbox_inches="tight", facecolor="white")
    fig.savefig(FIGURES_DIR / f"{stem}.svg", bbox_inches="tight", facecolor="white")
    plt.close(fig)


def generate_ber_performance_plot(ber_data: dict) -> None:
    pts = ber_data["points"]
    eb = np.array([p["eb_n0_db"] for p in pts])
    theo = np.array([p["theoretical_uncoded_ber"] for p in pts])
    unc = np.array([p["uncoded_ber"] for p in pts])
    cod = np.array([p["coded_ber"] for p in pts])
    zero_mask = np.array([p["coded_zero_errors"] for p in pts])
    ub95 = np.array([p["coded_upper_bound_95"] for p in pts])

    fig, ax = plt.subplots(figsize=(9.5, 5.8))
    ax.semilogy(eb, theo, linestyle="--", color="#475569", linewidth=1.8, label="Theoretical Uncoded BPSK")

    unc_nz = unc > 0
    ax.semilogy(
        eb[unc_nz],
        unc[unc_nz],
        marker="o",
        color="#F59E0B",
        linewidth=2.2,
        markersize=6,
        label="Simulated Uncoded BPSK",
    )

    cod_nz = ~zero_mask & (cod > 0)
    ax.semilogy(
        eb[cod_nz],
        cod[cod_nz],
        marker="s",
        color="#0284C7",
        linewidth=2.5,
        markersize=6.5,
        label="Simulated Coded BPSK (R=1/2, K=3, Viterbi Hard)",
    )

    if np.any(zero_mask):
        ax.semilogy(
            eb[zero_mask],
            ub95[zero_mask],
            marker="v",
            linestyle="None",
            color="#059669",
            markersize=9,
            label="Coded: 0 Observed Errors (Approx. 95% Poisson Est. 3/N)",
        )
        for x_val, y_val, n_bits in zip(
            eb[zero_mask], ub95[zero_mask], np.array([p["num_info_bits"] for p in pts])[zero_mask]
        ):
            ax.annotate(
                f"0 err / {n_bits:,} bits\n(Approx. UB <= {y_val:.1e})",
                xy=(x_val, y_val),
                xytext=(x_val - 1.5, y_val * 2.2),
                fontsize=8.5,
                color="#065F46",
                arrowprops=dict(arrowstyle="->", color="#059669", lw=1.1),
                bbox=dict(boxstyle="round,pad=0.3", fc="#ECFDF5", ec="#A7F3D0"),
            )

    # Annotate supported coding gain at BER = 1e-3 or 1e-4
    for cg in ber_data.get("coding_gains", []):
        if abs(cg["target_ber"] - 1e-4) < 1e-7:
            ax.annotate(
                "",
                xy=(cg["coded_eb_n0_db"], 1e-4),
                xytext=(cg["uncoded_eb_n0_db"], 1e-4),
                arrowprops=dict(arrowstyle="<->", color="#059669", lw=2.0),
            )
            mid_x = 0.5 * (cg["coded_eb_n0_db"] + cg["uncoded_eb_n0_db"])
            ax.text(
                mid_x,
                1.45e-4,
                f"Coding Gain @ 1e-4:\n{cg['coding_gain_db']:.2f} dB",
                ha="center",
                va="bottom",
                fontsize=9,
                fontweight="bold",
                color="#065F46",
                bbox=dict(boxstyle="round,pad=0.3", fc="#ECFDF5", ec="#6EE7B7"),
            )

    ax.set_title(
        "BER Performance: Rate 1/2, K=3 (7,5) Convolutional Code + Hard-Decision Viterbi vs Uncoded BPSK",
        fontsize=12,
        fontweight="bold",
        pad=12,
        color="#0F172A",
    )
    ax.set_xlabel("Eb/N0 (dB)", fontsize=11, fontweight="bold", color="#1E293B")
    ax.set_ylabel("Bit Error Rate (BER)", fontsize=11, fontweight="bold", color="#1E293B")
    ax.set_ylim(5e-7, 1.0)
    ax.set_xlim(eb.min() - 0.3, eb.max() + 0.4)
    ax.grid(True, which="both", linestyle=":", linewidth=0.7, color="#CBD5E1")
    ax.legend(loc="lower left", frameon=True, facecolor="white", edgecolor="#CBD5E1", fontsize=9.2)
    _save_both(fig, "ber_performance_comparison")


def generate_error_reduction_plot(ber_data: dict) -> None:
    pts = ber_data["points"]
    eb = np.array([p["eb_n0_db"] for p in pts])
    ch_ber = np.array([p["channel_ber"] for p in pts])
    cod_ber = np.array([p["coded_ber"] for p in pts])
    red_pct = np.array([p["error_reduction_pct"] for p in pts])

    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(12, 4.8))

    w = 0.36
    x = np.arange(len(eb))
    ax1.bar(x - w / 2, np.maximum(ch_ber, 1e-7), width=w, color="#F87171", label="Pre-Viterbi Channel BER")
    ax1.bar(x + w / 2, np.maximum(cod_ber, 1e-7), width=w, color="#10B981", label="Post-Viterbi Decoded BER")
    ax1.set_yscale("log")
    ax1.set_ylim(5e-7, 0.5)
    ax1.set_xticks(x)
    ax1.set_xticklabels([f"{v:.0f}" for v in eb])
    ax1.set_xlabel("Eb/N0 (dB)", fontweight="bold")
    ax1.set_ylabel("Bit Error Rate (log scale)", fontweight="bold")
    ax1.set_title("Channel Errors vs Post-Viterbi Decoded BER", fontweight="bold")
    ax1.grid(True, which="both", axis="y", linestyle=":", color="#CBD5E1")
    ax1.legend(fontsize=8.5)

    colors = ["#EF4444" if v < 0 else "#0284C7" for v in red_pct]
    ax2.bar(x, red_pct, color=colors, width=0.55)
    ax2.axhline(0, color="#334155", linewidth=1.0)
    ax2.set_xticks(x)
    ax2.set_xticklabels([f"{v:.0f}" for v in eb])
    ax2.set_xlabel("Eb/N0 (dB)", fontweight="bold")
    ax2.set_ylabel("BER Reduction vs Raw Channel (%)", fontweight="bold")
    ax2.set_title("Viterbi Error-Correction Effectiveness", fontweight="bold")
    ax2.set_ylim(min(-30, float(red_pct.min()) - 10), 108)
    ax2.grid(True, axis="y", linestyle=":", color="#CBD5E1")
    for xi, val in zip(x, red_pct):
        ax2.text(xi, val + (2 if val >= 0 else -6), f"{val:.1f}%", ha="center", fontsize=8)

    fig.tight_layout()
    _save_both(fig, "error_reduction_analysis")


def generate_bpsk_constellation_plot(ber_data: dict) -> None:
    dists = ber_data["sample_distributions"]
    fig, axes = plt.subplots(1, 2, figsize=(11.5, 4.6), sharey=True)

    for ax, key, title in [
        (axes[0], "low_snr_2db", "Low Eb/N0 = 2.0 dB (High Noise Overlap)"),
        (axes[1], "high_snr_6db", "High Eb/N0 = 6.0 dB (Clean Separation)"),
    ]:
        d = dists[key]
        b0 = np.array(d["bit0_samples"])
        b1 = np.array(d["bit1_samples"])
        bins = np.linspace(-3.5, 3.5, 45)
        ax.hist(b0, bins=bins, alpha=0.65, color="#0284C7", label="Tx Bit 0 (+1)", density=True)
        ax.hist(b1, bins=bins, alpha=0.65, color="#F59E0B", label="Tx Bit 1 (-1)", density=True)
        ax.axvline(0.0, color="#DC2626", linestyle="--", linewidth=1.8, label="Hard-Decision Threshold (y = 0)")
        ax.set_title(f"{title}\n(sigma = {d['noise_std']:.3f})", fontweight="bold", fontsize=10.5)
        ax.set_xlabel("Received Sample Amplitude y", fontweight="bold")
        ax.grid(True, linestyle=":", color="#CBD5E1")
        ax.legend(fontsize=8.2, loc="upper right")

    axes[0].set_ylabel("Probability Density", fontweight="bold")
    fig.suptitle("Received BPSK Sample Distributions Under Rate-Normalized AWGN", fontweight="bold", fontsize=12)
    fig.tight_layout()
    _save_both(fig, "bpsk_constellation_awgn")


def _draw_box(ax, x, y, w, h, title, subtitle="", fc="#F8FAFC", ec="#334155", title_color="#0F172A"):
    box = patches.FancyBboxPatch(
        (x, y), w, h, boxstyle="round,pad=0.04,rounding_size=0.08", facecolor=fc, edgecolor=ec, linewidth=1.6
    )
    ax.add_patch(box)
    if subtitle:
        ax.text(x + w / 2, y + h * 0.63, title, ha="center", va="center", fontsize=9.5, fontweight="bold", color=title_color)
        ax.text(x + w / 2, y + h * 0.30, subtitle, ha="center", va="center", fontsize=8.0, color="#475569")
    else:
        ax.text(x + w / 2, y + h / 2, title, ha="center", va="center", fontsize=9.5, fontweight="bold", color=title_color)


def _draw_arrow(ax, x1, y1, x2, y2, label=""):
    ax.annotate("", xy=(x2, y2), xytext=(x1, y1), arrowprops=dict(arrowstyle="-|>", color="#334155", lw=1.6))
    if label:
        ax.text((x1 + x2) / 2, (y1 + y2) / 2 + 0.14, label, ha="center", va="bottom", fontsize=8, color="#334155")


def generate_block_diagram() -> None:
    fig, ax = plt.subplots(figsize=(13, 4.6))
    ax.set_xlim(0, 14)
    ax.set_ylim(0, 5.2)
    ax.axis("off")

    ax.text(7.0, 4.85, "End-to-End Coded & Uncoded BPSK Communication System Architecture", ha="center", fontsize=12.5, fontweight="bold", color="#0F172A")

    # Top Coded Chain
    y_top = 3.0
    blocks_top = [
        (0.3, "Random / User\nBits u[n]", "L info bits", "#EFF6FF", "#2563EB"),
        (2.3, "Conv. Encoder\nR=1/2, K=3 (7,5)", "2(L+2) bits", "#ECFEFF", "#0891B2"),
        (4.4, "BPSK\nModulator", "0->+1, 1->-1", "#F8FAFC", "#475569"),
        (6.4, "AWGN\nChannel", "sigma^2 = 1/(2 R_eff Eb/N0)", "#FEF2F2", "#DC2626"),
        (8.5, "Hard-Decision\nDemodulator", "y >= 0 -> 0", "#F8FAFC", "#475569"),
        (10.5, "Viterbi\nDecoder", "Hamming + ACS", "#ECFDF5", "#059669"),
        (12.5, "BER\nEvaluation", "Coded BER", "#F5F3FF", "#7C3AED"),
    ]
    for x, t, s, fc, ec in blocks_top:
        _draw_box(ax, x, y_top, 1.55, 1.05, t, s, fc=fc, ec=ec)
    for i in range(len(blocks_top) - 1):
        x1 = blocks_top[i][0] + 1.55
        x2 = blocks_top[i + 1][0]
        _draw_arrow(ax, x1, y_top + 0.52, x2, y_top + 0.52)

    # Parallel Uncoded Comparison Chain
    y_bot = 0.7
    blocks_bot = [
        (4.4, "Uncoded BPSK\nModulator", "R = 1.0", "#FFFBEB", "#D97706"),
        (6.4, "AWGN Channel\n(Same Eb/N0)", "sigma^2 = 1/(2 Eb/N0)", "#FEF2F2", "#DC2626"),
        (8.5, "Hard-Decision\nDemodulator", "y >= 0 -> 0", "#FFFBEB", "#D97706"),
        (12.5, "Uncoded BER\nComparison", "Ref vs Theory", "#F5F3FF", "#7C3AED"),
    ]
    for x, t, s, fc, ec in blocks_bot:
        _draw_box(ax, x, y_bot, 1.65, 1.0, t, s, fc=fc, ec=ec)

    # Branch from bits to uncoded BPSK
    ax.plot([1.07, 1.07, 4.4], [3.0, 1.2, 1.2], color="#D97706", lw=1.5, linestyle="--")
    ax.annotate("", xy=(4.4, 1.2), xytext=(4.1, 1.2), arrowprops=dict(arrowstyle="-|>", color="#D97706", lw=1.5))
    _draw_arrow(ax, 6.05, 1.2, 6.4, 1.2)
    _draw_arrow(ax, 8.05, 1.2, 8.5, 1.2)
    _draw_arrow(ax, 10.15, 1.2, 12.5, 1.2, "Direct Info Bits")
    _save_both(fig, "block_diagram")


def generate_encoder_circuit() -> None:
    fig, ax = plt.subplots(figsize=(11, 5.2))
    ax.set_xlim(0, 11)
    ax.set_ylim(0, 5.4)
    ax.axis("off")

    ax.text(5.5, 5.0, "Custom Rate 1/2, K=3 Convolutional Encoder — Generators (7, 5) Octal = (111, 101)", ha="center", fontsize=12, fontweight="bold", color="#0F172A")

    # Input u
    ax.text(0.5, 2.7, "Input u", ha="center", va="center", fontsize=11, fontweight="bold", color="#0284C7")
    ax.plot([1.0, 2.5], [2.7, 2.7], color="#0F172A", lw=2)
    ax.scatter([1.6, 2.2], [2.7, 2.7], color="#0F172A", s=35, zorder=5)

    # Registers m1, m2
    _draw_box(ax, 2.5, 2.2, 1.4, 1.0, "m1", "Delay D1", fc="#EFF6FF", ec="#2563EB")
    ax.plot([3.9, 5.2], [2.7, 2.7], color="#0F172A", lw=2)
    ax.scatter([4.5], [2.7], color="#0F172A", s=35, zorder=5)
    _draw_box(ax, 5.2, 2.2, 1.4, 1.0, "m2", "Delay D2", fc="#EFF6FF", ec="#2563EB")
    ax.plot([6.6, 7.6], [2.7, 2.7], color="#0F172A", lw=2)
    ax.scatter([7.1], [2.7], color="#0F172A", s=35, zorder=5)

    # Top XOR (v1 = u XOR m1 XOR m2)
    xor1 = patches.Circle((8.5, 4.05), 0.35, facecolor="#ECFEFF", edgecolor="#0891B2", linewidth=2)
    ax.add_patch(xor1)
    ax.text(8.5, 4.05, "+", ha="center", va="center", fontsize=16, fontweight="bold", color="#0891B2")
    ax.plot([1.6, 1.6, 8.15], [2.7, 4.2, 4.2], color="#0284C7", lw=1.7)
    ax.plot([4.5, 4.5, 8.15], [2.7, 4.05, 4.05], color="#0284C7", lw=1.7)
    ax.plot([7.1, 7.1, 8.15], [2.7, 3.9, 3.9], color="#0284C7", lw=1.7)
    _draw_arrow(ax, 8.85, 4.05, 9.8, 4.05)
    ax.text(10.35, 4.05, "v1 = u ^ m1 ^ m2\n(g1 = 111)", ha="center", va="center", fontsize=9.5, fontweight="bold", color="#0891B2")

    # Bottom XOR (v2 = u XOR m2)
    xor2 = patches.Circle((8.5, 1.35), 0.35, facecolor="#F5F3FF", edgecolor="#7C3AED", linewidth=2)
    ax.add_patch(xor2)
    ax.text(8.5, 1.35, "+", ha="center", va="center", fontsize=16, fontweight="bold", color="#7C3AED")
    ax.plot([2.2, 2.2, 8.15], [2.7, 1.25, 1.25], color="#7C3AED", lw=1.7)
    ax.plot([7.1, 7.1, 8.15], [2.7, 1.45, 1.45], color="#7C3AED", lw=1.7)
    _draw_arrow(ax, 8.85, 1.35, 9.8, 1.35)
    ax.text(10.35, 1.35, "v2 = u ^ m2\n(g2 = 101)", ha="center", va="center", fontsize=9.5, fontweight="bold", color="#7C3AED")

    ax.text(5.5, 0.35, "State = (m1, m2)   |   Next State = (u, m1)   |   Initial State = 00   |   Termination = two 0 tail bits", ha="center", fontsize=9.5, color="#334155")
    _save_both(fig, "encoder_circuit")


def generate_state_diagram() -> None:
    fig, ax = plt.subplots(figsize=(8.2, 6.2))
    ax.set_xlim(-3.2, 3.2)
    ax.set_ylim(-2.8, 3.0)
    ax.axis("off")

    ax.text(0, 2.75, "4-State Transition Diagram (Labels: input u / output v1v2)", ha="center", fontsize=12, fontweight="bold", color="#0F172A")

    pos = {"00": (-1.7, 1.1), "10": (1.7, 1.1), "01": (-1.7, -1.2), "11": (1.7, -1.2)}
    for lbl, (x, y) in pos.items():
        c = patches.Circle((x, y), 0.45, facecolor="#EFF6FF", edgecolor="#1D4ED8", linewidth=2.2, zorder=4)
        ax.add_patch(c)
        ax.text(x, y, lbl, ha="center", va="center", fontsize=12, fontweight="bold", color="#1E3A8A", zorder=5)

    def curved_arrow(s1, s2, rad, label, lx, ly, color):
        x1, y1 = pos[s1]
        x2, y2 = pos[s2]
        ax.annotate(
            "",
            xy=(x2, y2),
            xytext=(x1, y1),
            arrowprops=dict(arrowstyle="-|>", color=color, lw=1.8, connectionstyle=f"arc3,rad={rad}", shrinkA=26, shrinkB=26),
            zorder=2,
        )
        ax.text(lx, ly, label, ha="center", va="center", fontsize=9, fontweight="bold", color=color, bbox=dict(boxstyle="round,pad=0.18", fc="white", ec=color, lw=0.8), zorder=6)

    # Self loops 00->00 and 11->11 (explicit arc outside circle radius 0.45)
    ax.annotate("", xy=(-2.10, 1.32), xytext=(-2.10, 0.88), arrowprops=dict(arrowstyle="-|>", color="#0284C7", lw=1.8, connectionstyle="arc3,rad=-2.2"))
    ax.text(-2.78, 1.1, "0 / 00", fontsize=9, fontweight="bold", color="#0284C7", ha="center", va="center", bbox=dict(boxstyle="round,pad=0.18", fc="white", ec="#0284C7", lw=0.8))
    ax.annotate("", xy=(2.10, -0.98), xytext=(2.10, -1.42), arrowprops=dict(arrowstyle="-|>", color="#7C3AED", lw=1.8, connectionstyle="arc3,rad=2.2"))
    ax.text(2.78, -1.2, "1 / 10", fontsize=9, fontweight="bold", color="#7C3AED", ha="center", va="center", bbox=dict(boxstyle="round,pad=0.18", fc="white", ec="#7C3AED", lw=0.8))

    curved_arrow("00", "10", -0.18, "1 / 11", 0.0, 1.52, "#7C3AED")
    curved_arrow("10", "01", 0.16, "0 / 10", 0.15, 0.28, "#0284C7")
    curved_arrow("01", "10", 0.16, "1 / 00", -0.15, -0.38, "#7C3AED")
    curved_arrow("01", "00", 0.0, "0 / 11", -2.25, -0.05, "#0284C7")
    curved_arrow("10", "11", 0.0, "1 / 01", 2.25, -0.05, "#7C3AED")
    curved_arrow("11", "01", -0.18, "0 / 01", 0.0, -1.62, "#0284C7")

    ax.text(0, -2.55, "Blue solid = input u = 0   |   Purple = input u = 1", ha="center", fontsize=9.5, color="#475569")
    _save_both(fig, "state_transition_diagram")


def generate_solved_trellis_diagram() -> None:
    # Real Viterbi execution on mandatory 1011 with 1 bit flipped at encoded index 2
    sim = run_single_transmission(bits="1011", noise_mode="manual", manual_error_indices=[2], terminate=True)
    dec = sim["decoder"]
    steps = dec["steps"]
    tb_states = dec["traceback_states"]
    num_steps = dec["num_steps"]

    fig, ax = plt.subplots(figsize=(13.5, 6.2))
    ax.set_xlim(-0.7, num_steps + 0.6)
    ax.set_ylim(-0.6, 3.8)
    ax.axis("off")

    state_y = {0: 3.0, 1: 2.0, 2: 1.0, 3: 0.0}
    state_labels = ["00", "01", "10", "11"]

    ax.text(
        num_steps / 2,
        3.62,
        f"Solved Viterbi Trellis — Input: 1011 | Rx: {dec['received_grouped']} (1 error at bit index 2) | Decoded: {dec['decoded_info_string']}",
        ha="center",
        fontsize=11.5,
        fontweight="bold",
        color="#0F172A",
    )

    tb_set = {(tr["step_index"], tr["from_state"], tr["to_state"]) for tr in dec["traceback_transitions"]}

    # Draw edges per step from real ACS trace
    for st in steps:
        t = st["step_index"]
        ax.text(t + 0.5, 3.35, f"t={t+1}\nRx: {st['received_pair']}", ha="center", va="center", fontsize=8.8, fontweight="bold", color="#1E293B")
        for s_det in st["states"]:
            to_s = s_det["state"]
            for cand in s_det["candidates"]:
                if not cand["reachable"]:
                    continue
                from_s = cand["prev_state"]
                is_tb = (t, from_s, to_s) in tb_set
                is_surv = cand["selected"]
                if is_tb:
                    color, lw, ls, alpha, z = "#059669", 3.0, "-", 1.0, 4
                elif is_surv:
                    color, lw, ls, alpha, z = "#0284C7", 1.8, "-", 0.85, 3
                else:
                    color, lw, ls, alpha, z = "#94A3B8", 1.1, "--", 0.55, 2

                ax.plot([t, t + 1], [state_y[from_s], state_y[to_s]], color=color, linewidth=lw, linestyle=ls, alpha=alpha, zorder=z)
                if is_tb or is_surv:
                    frac = 0.58 if from_s < to_s else 0.42
                    mx = t + frac
                    my = state_y[from_s] + (state_y[to_s] - state_y[from_s]) * frac + (0.08 if from_s == to_s else 0.0)
                    ax.text(
                        mx,
                        my,
                        f"{cand['expected_pair']} (BM={cand['branch_metric']})",
                        fontsize=7.0,
                        color=color,
                        fontweight="bold" if is_tb else "normal",
                        ha="center",
                        va="center",
                        bbox=dict(boxstyle="round,pad=0.14", fc="white", ec=color, lw=0.6, alpha=0.95),
                        zorder=5,
                    )

    # Draw nodes and path metrics
    for t in range(num_steps + 1):
        pms = steps[0]["prev_path_metrics"] if t == 0 else steps[t - 1]["new_path_metrics"]
        for s in range(4):
            y = state_y[s]
            is_tb_node = tb_states[t] == s
            pm_val = pms[s]
            pm_str = "inf" if pm_val is None else str(pm_val)
            fc = "#ECFDF5" if is_tb_node else ("#F1F5F9" if pm_val is None else "#EFF6FF")
            ec = "#059669" if is_tb_node else ("#CBD5E1" if pm_val is None else "#0284C7")
            circ = patches.Circle((t, y), 0.21, facecolor=fc, edgecolor=ec, linewidth=2.2 if is_tb_node else 1.4, zorder=6)
            ax.add_patch(circ)
            ax.text(t, y, f"{state_labels[s]}\nPM={pm_str}", ha="center", va="center", fontsize=7.2, fontweight="bold", color="#0F172A", zorder=7)

    ax.text(
        num_steps / 2,
        -0.45,
        "Green bold = Final Traceback Path (PM=1)   |   Blue solid = Selected Survivors   |   Gray dashed = Pruned Branches",
        ha="center",
        fontsize=9.2,
        color="#334155",
    )
    _save_both(fig, "trellis_diagram")


def generate_viterbi_flowchart() -> None:
    fig, ax = plt.subplots(figsize=(7.6, 8.2))
    ax.set_xlim(0, 8)
    ax.set_ylim(0, 9.2)
    ax.axis("off")

    ax.text(4, 8.9, "Viterbi Hard-Decision Decoding Algorithm Flowchart", ha="center", fontsize=12, fontweight="bold", color="#0F172A")
    boxes = [
        (1.6, 7.6, 4.8, 0.85, "1. Initialize Path Metrics", "PM[00] = 0;  PM[01] = PM[10] = PM[11] = +inf", "#EFF6FF", "#2563EB"),
        (1.6, 6.2, 4.8, 0.85, "2. Read Next Received Bit Pair (r1, r2)", "At trellis step t = 1 .. (L + 2)", "#F8FAFC", "#475569"),
        (1.6, 4.8, 4.8, 0.85, "3. Compute Hamming Branch Metrics", "BM = Hamming((r1,r2), expected(v1,v2))", "#ECFEFF", "#0891B2"),
        (1.6, 3.4, 4.8, 0.85, "4. Add-Compare-Select (ACS) per State", "Pick smaller PM_prev + BM (lower index on tie)", "#FEF3C7", "#D97706"),
        (1.6, 2.0, 4.8, 0.85, "5. Store Survivor Predecessor & Bit", "Save winning prev_state[t][s] and input u", "#F5F3FF", "#7C3AED"),
        (1.6, 0.5, 4.8, 0.95, "6. Terminated Traceback from State 00", "Walk backward t = T..1, strip 2 zero tail bits", "#ECFDF5", "#059669"),
    ]
    for x, y, w, h, t, s, fc, ec in boxes:
        _draw_box(ax, x, y, w, h, t, s, fc=fc, ec=ec)
    for i in range(len(boxes) - 1):
        _draw_arrow(ax, 4.0, boxes[i][1], 4.0, boxes[i + 1][1] + boxes[i + 1][3])

    # Loop arrow from step 5 back to step 2
    ax.plot([6.4, 7.2, 7.2, 6.4], [2.42, 2.42, 6.62, 6.62], color="#334155", lw=1.6)
    ax.annotate("", xy=(6.4, 6.62), xytext=(6.6, 6.62), arrowprops=dict(arrowstyle="-|>", color="#334155", lw=1.6))
    ax.text(7.3, 4.5, "Next t\nuntil end", fontsize=8.5, color="#334155", ha="left")
    _save_both(fig, "viterbi_flowchart")


def generate_technical_architecture() -> None:
    fig, ax = plt.subplots(figsize=(11, 5.2))
    ax.set_xlim(0, 11)
    ax.set_ylim(0, 5.4)
    ax.axis("off")
    ax.text(5.5, 5.0, "TRELLIS Technical Software Architecture", ha="center", fontsize=12.5, fontweight="bold", color="#0F172A")

    _draw_box(ax, 0.5, 3.0, 3.0, 1.35, "Presentation Layer", "React + TypeScript + Vite\nTailwind CSS + SVG + Plotly", "#EFF6FF", "#2563EB")
    _draw_box(ax, 4.0, 3.0, 3.0, 1.35, "API Gateway", "FastAPI + Uvicorn (REST JSON)\n/simulate, /encode, /decode, /ber", "#ECFEFF", "#0891B2")
    _draw_box(ax, 7.5, 3.0, 3.0, 1.35, "Python Simulation Core", "encoder.py | viterbi.py (scalar & NumPy)\nchannel.py | simulation.py | validation.py", "#ECFDF5", "#059669")
    _draw_box(ax, 4.0, 0.7, 3.0, 1.35, "Verification & Assets", "27 Pytest Checks | Results JSON/CSV\nMatplotlib 300 DPI PNG + SVG", "#F5F3FF", "#7C3AED")
    _draw_box(ax, 7.5, 0.7, 3.0, 1.35, "MATLAB Reference Suite", "custom_conv_encoder.m | custom_viterbi_decoder.m\nvalidate_against_toolbox.m (unlicensed here)", "#FFFBEB", "#D97706")

    _draw_arrow(ax, 3.5, 3.67, 4.0, 3.67, "HTTP")
    _draw_arrow(ax, 7.0, 3.67, 7.5, 3.67, "Calls")
    _draw_arrow(ax, 8.9, 3.0, 5.5, 2.05)
    _draw_arrow(ax, 9.0, 3.0, 9.0, 2.05, "Mirrors")
    _save_both(fig, "technical_architecture")


def main() -> None:
    with (RESULTS_DIR / "ber_simulation_results.json").open("r", encoding="utf-8") as fh:
        ber_data = json.load(fh)

    generate_ber_performance_plot(ber_data)
    generate_error_reduction_plot(ber_data)
    generate_bpsk_constellation_plot(ber_data)
    generate_block_diagram()
    generate_encoder_circuit()
    generate_state_diagram()
    generate_solved_trellis_diagram()
    generate_viterbi_flowchart()
    generate_technical_architecture()
    print(f"Generated all 9 PNG + SVG presentation assets in {FIGURES_DIR}")


if __name__ == "__main__":
    main()
