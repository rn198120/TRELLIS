"""API integration and security tests using FastAPI TestClient."""

import json

from fastapi.testclient import TestClient

from src.api import app

client = TestClient(app)


def test_health_and_system_info():
    r1 = client.get("/api/health")
    assert r1.status_code == 200
    h = r1.json()
    assert h["status"] == "ok"
    assert "local_matlab_detected" in h
    assert "saved_matlab_evidence_verified" in h

    r2 = client.get("/api/system-info")
    assert r2.status_code == 200
    body = r2.json()
    assert body["section"] == "ECE-C"
    assert len(body["team_members"]) == 3
    assert len(body["transition_table"]) == 8


def test_encode_and_decode_endpoints():
    enc = client.post("/api/encode", json={"bits": "1011", "terminate": True})
    assert enc.status_code == 200
    enc_json = enc.json()
    assert enc_json["encoded_grouped"] == "11 10 00 01 01 11"

    dec = client.post(
        "/api/decode",
        json={"received_bits": "11 00 00 01 01 11", "terminated": True},
    )
    assert dec.status_code == 200
    dec_json = dec.json()
    json.loads(dec.text)
    assert dec_json["decoded_info_string"] == "1011"


def test_simulate_scenarios_and_validation_endpoints():
    sim = client.post(
        "/api/simulate",
        json={"bits": "1011", "eb_n0_db": 4.0, "noise_mode": "awgn", "seed": 42},
    )
    assert sim.status_code == 200
    sjson = sim.json()
    assert sjson["sequences"]["original_string"] == "1011"
    assert "errors_corrected" not in sjson["metrics"]
    assert "channel_ber" in sjson["metrics"]
    assert "coded_ber" in sjson["metrics"]

    scen = client.get("/api/scenarios")
    assert scen.status_code == 200
    assert len(scen.json()["scenarios"]) == 5

    val = client.get("/api/validation")
    assert val.status_code == 200
    vjson = val.json()
    assert vjson["summary"]["failed"] == 0
    assert vjson["summary"]["skipped"] == 0
    assert "local_matlab_detected" in vjson["environment"]
    assert "saved_matlab_evidence_present" in vjson["environment"]


def test_security_cors_limits_and_path_traversal():
    # 1. Untrusted CORS origin must not be reflected
    cors_bad = client.get("/api/health", headers={"Origin": "https://evil.example"})
    assert "access-control-allow-origin" not in cors_bad.headers

    cors_ok = client.get("/api/health", headers={"Origin": "http://127.0.0.1:8000"})
    assert cors_ok.headers.get("access-control-allow-origin") == "http://127.0.0.1:8000"

    # 2. Oversized payload / Monte Carlo budget rejected
    too_long_enc = client.post("/api/encode", json={"bits": "1" * 3000, "terminate": True})
    assert too_long_enc.status_code == 422

    too_big_ber = client.post(
        "/api/ber-simulate",
        json={
            "eb_n0_min": 0.0,
            "eb_n0_max": 10.0,
            "step": 0.5,
            "bits_per_frame": 1000,
            "min_bits": 100_000,
            "max_bits": 1_000_000,
            "target_errors": 100,
            "seed": 2026,
        },
    )
    assert too_big_ber.status_code == 400

    # 3. Path traversal never reads outside dashboard/dist
    trav1 = client.get("/../requirements.txt")
    assert "numpy>=" not in trav1.text
    trav2 = client.get("/%2e%2e/README.md")
    assert "RV College of Engineering" not in trav2.text
    api_miss = client.get("/api/nonexistent")
    assert api_miss.status_code == 404
