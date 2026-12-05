"""FastAPI Backend Serving the TRELLIS Simulation Engine and Dashboard."""

from __future__ import annotations

import os
import threading
from typing import List, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from .encoder import (
    STATE_LABELS,
    build_state_transition_table,
    convolutional_encode,
    parse_bit_string,
)
from .simulation import (
    PROJECT_ROOT,
    RESULTS_DIR,
    get_demo_scenarios,
    load_saved_ber_results,
    run_ber_monte_carlo,
    run_single_transmission,
)
from .validation import _load_json_if_exists, detect_local_matlab, run_validation_suite
from .viterbi import build_trellis, viterbi_decode

DASHBOARD_DIST = (PROJECT_ROOT / "dashboard" / "dist").resolve()

# Strict CORS policy: local laboratory origins by default, overridable via env var
_DEFAULT_ORIGINS = [
    "http://127.0.0.1:8000",
    "http://localhost:8000",
    "http://127.0.0.1:5173",
    "http://localhost:5173",
]
_ENV_ORIGINS = os.environ.get("TRELLIS_ALLOWED_ORIGINS", "")
ALLOWED_ORIGINS = [
    o.strip() for o in _ENV_ORIGINS.split(",") if o.strip()
] or _DEFAULT_ORIGINS

# Cap concurrent heavy Monte Carlo requests to prevent resource exhaustion
_MONTE_CARLO_SEMAPHORE = threading.Semaphore(2)
MAX_MONTE_CARLO_TOTAL_BITS = 5_000_000
MAX_MONTE_CARLO_POINTS = 21

app = FastAPI(
    title="TRELLIS — Digital Communication Laboratory API",
    description="Rate 1/2, K=3, (7,5)_8 Convolutional Encoder & Hard-Decision Viterbi Decoder Engine",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


class EncodeRequest(BaseModel):
    bits: str = Field(
        default="1011",
        min_length=1,
        max_length=2048,
        description="Binary input sequence (e.g. '1011')",
    )
    terminate: bool = Field(default=True, description="Append two 0 tail bits")


class DecodeRequest(BaseModel):
    received_bits: str = Field(
        ...,
        min_length=2,
        max_length=4096,
        description="Even-length binary received sequence",
    )
    terminated: bool = Field(default=True, description="Terminated at state 00")


class SimulateRequest(BaseModel):
    bits: Optional[str] = Field(
        default=None,
        max_length=512,
        description="Optional binary input string; if omitted generates random bits",
    )
    num_bits: int = Field(default=8, ge=1, le=256)
    eb_n0_db: float = Field(default=4.0, ge=-5.0, le=20.0)
    noise_mode: str = Field(default="awgn", pattern="^(awgn|manual|none)$")
    manual_error_indices: List[int] = Field(default_factory=list, max_length=512)
    seed: int = Field(default=42, ge=0, le=2_147_483_647)
    terminate: bool = Field(default=True)


class BerSimulateRequest(BaseModel):
    eb_n0_min: float = Field(default=0.0, ge=-2.0, le=10.0)
    eb_n0_max: float = Field(default=8.0, ge=0.0, le=14.0)
    step: float = Field(default=1.0, ge=0.5, le=2.0)
    bits_per_frame: int = Field(default=1000, ge=100, le=2000)
    min_bits: int = Field(default=50_000, ge=10_000, le=500_000)
    max_bits: int = Field(default=300_000, ge=20_000, le=1_000_000)
    target_errors: int = Field(default=100, ge=20, le=500)
    seed: int = Field(default=2026, ge=0, le=2_147_483_647)


@app.get("/api/health")
def health_check() -> dict:
    local_matlab = detect_local_matlab()
    matlab_val = _load_json_if_exists(RESULTS_DIR / "matlab_validation_results.json")
    saved_comm = bool(matlab_val and matlab_val.get("comm_toolbox_installed", False))
    saved_passed = bool(
        matlab_val and matlab_val.get("summary", {}).get("failed", 1) == 0
    )
    return {
        "status": "ok",
        "engine": "TRELLIS Python + MATLAB Dual-Validated Engine",
        "local_matlab_detected": local_matlab["local_matlab_detected"],
        "local_matlab_count": local_matlab["local_matlab_count"],
        "saved_matlab_evidence_verified": bool(matlab_val and saved_passed),
        "saved_matlab_version": matlab_val.get("matlab_version") if matlab_val else None,
        "saved_matlab_generated_at": matlab_val.get("generated_at") if matlab_val else None,
        "matlab_available": local_matlab["local_matlab_detected"],
        "matlab_comm_toolbox_installed": saved_comm,
        "matlab_reason": (
            f"Saved MATLAB evidence ({matlab_val.get('generated_at', '')}): "
            f"{matlab_val.get('matlab_version', '')} + Communications Toolbox cross-validated."
            if (matlab_val and saved_comm)
            else "No saved Communications Toolbox validation evidence found."
        ),
    }


@app.get("/api/system-info")
def system_info() -> dict:
    return {
        "product_name": "TRELLIS",
        "product_subtitle": "Digital Communication Laboratory — Convolutional Coding & Viterbi Analysis",
        "project_title": "Study and Implementation of Rate 1/2 Convolutional Encoder and Viterbi Hard-Decision Decoder",
        "institution": "RV College of Engineering, Bengaluru",
        "department": "Electronics and Communication Engineering",
        "section": "ECE-C",
        "team_members": [
            {"name": "Rohan J Cherian", "usn": "1RV24EC169"},
            {"name": "Nesara", "usn": "1RV24EC133"},
            {"name": "Saketh", "usn": "1RV24EC181"},
        ],
        "specifications": {
            "coding_rate": "R = 1/2",
            "constraint_length": "K = 3",
            "generators_octal": "(7, 5)",
            "generators_binary": "(111, 101)",
            "memory_elements": 2,
            "num_states": 4,
            "state_labels": list(STATE_LABELS),
            "initial_state": "00",
            "termination": "2 zero tail bits (returns to state 00)",
            "modulation": "BPSK (0 -> +1, 1 -> -1)",
            "channel": "AWGN (rate-normalized Eb/N0)",
            "decoder": "Hard-decision Viterbi (Hamming distance, ACS, traceback)",
        },
        "transition_table": build_state_transition_table(),
        "trellis": build_trellis(),
    }


@app.post("/api/encode")
def encode_endpoint(req: EncodeRequest) -> dict:
    try:
        bits = parse_bit_string(req.bits)
        return convolutional_encode(bits, terminate=req.terminate)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/decode")
def decode_endpoint(req: DecodeRequest) -> dict:
    try:
        rx_bits = parse_bit_string(req.received_bits)
        return viterbi_decode(rx_bits, terminated=req.terminated)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/simulate")
def simulate_endpoint(req: SimulateRequest) -> dict:
    try:
        return run_single_transmission(
            bits=req.bits,
            num_bits=req.num_bits,
            eb_n0_db=req.eb_n0_db,
            noise_mode=req.noise_mode,
            manual_error_indices=req.manual_error_indices,
            seed=req.seed,
            terminate=req.terminate,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.get("/api/ber-results")
def get_ber_results() -> dict:
    saved = load_saved_ber_results()
    if saved is not None:
        return saved
    return run_ber_monte_carlo(
        eb_n0_db_list=[0, 1, 2, 3, 4, 5, 6, 7, 8],
        bits_per_frame=1000,
        min_bits=100_000,
        max_bits=500_000,
        target_errors=150,
        seed=2026,
    )


@app.post("/api/ber-simulate")
def run_ber_endpoint(req: BerSimulateRequest) -> dict:
    if req.eb_n0_max < req.eb_n0_min:
        raise HTTPException(status_code=400, detail="eb_n0_max must be >= eb_n0_min.")
    if req.max_bits < req.min_bits:
        raise HTTPException(status_code=400, detail="max_bits must be >= min_bits.")
    eb_list: list[float] = []
    curr = req.eb_n0_min
    while curr <= req.eb_n0_max + 1e-9:
        eb_list.append(round(curr, 2))
        curr += req.step

    if len(eb_list) > MAX_MONTE_CARLO_POINTS:
        raise HTTPException(
            status_code=400,
            detail=f"At most {MAX_MONTE_CARLO_POINTS} Eb/N0 points may be simulated per request.",
        )
    if len(eb_list) * req.max_bits > MAX_MONTE_CARLO_TOTAL_BITS:
        raise HTTPException(
            status_code=400,
            detail=(
                f"Total requested bit budget ({len(eb_list) * req.max_bits:,}) exceeds the "
                f"{MAX_MONTE_CARLO_TOTAL_BITS:,}-bit server limit."
            ),
        )

    acquired = _MONTE_CARLO_SEMAPHORE.acquire(blocking=False)
    if not acquired:
        raise HTTPException(
            status_code=429,
            detail="Another Monte Carlo simulation is already running; please retry shortly.",
        )
    try:
        return run_ber_monte_carlo(
            eb_n0_db_list=eb_list,
            bits_per_frame=req.bits_per_frame,
            min_bits=req.min_bits,
            max_bits=req.max_bits,
            target_errors=req.target_errors,
            seed=req.seed,
        )
    finally:
        _MONTE_CARLO_SEMAPHORE.release()


@app.get("/api/matlab-ber-results")
def get_matlab_ber_results() -> dict:
    saved = _load_json_if_exists(RESULTS_DIR / "matlab_ber_results.json")
    if saved is None:
        raise HTTPException(status_code=404, detail="MATLAB BER results not generated yet.")
    return saved


@app.get("/api/scenarios")
def scenarios_endpoint() -> dict:
    return {"scenarios": get_demo_scenarios()}


@app.get("/api/validation")
def validation_endpoint() -> dict:
    return run_validation_suite()


if DASHBOARD_DIST.exists():
    assets_dir = DASHBOARD_DIST / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        if full_path.startswith("api/") or full_path == "api":
            raise HTTPException(status_code=404, detail="API endpoint not found.")
        candidate = (DASHBOARD_DIST / full_path).resolve()
        if (
            full_path
            and candidate.is_relative_to(DASHBOARD_DIST)
            and candidate.is_file()
        ):
            return FileResponse(str(candidate))
        return FileResponse(str(DASHBOARD_DIST / "index.html"))
