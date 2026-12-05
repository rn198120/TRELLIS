# Validation Summary

- **MATLAB R2026b + Communications Toolbox Validation (`results/matlab_validation_results.json`):** **9 PASSED, 0 FAILED, 0 SKIPPED** (`poly2trellis`, `convenc`, `vitdec` matched custom encoder/decoder across `1011`, all 8 transitions, 12/12 1-bit errors, 66/66 2-bit errors, `L=1000`, and 50/50 noisy AWGN frames).
- **Python Automated Test Suite (`results/pytest_output.txt`):** **27 / 27 PASSED**.
- **Unified Validation Ledger (`results/validation_results.json`):** **11 / 11 PASSED, 0 FAILED, 0 SKIPPED**.
- **Cross-Engine Agreement:** MATLAB R2026b (`1,000,000` bits/pt) and Python 3.13 (`1,500,000` bits/pt) BER curves match within `0.077` $\log_{10}(\text{BER})$ decades across `0–7 dB`, and both independently verify $d_{\text{free}} = 5$.
- **UI Visual & Interactive Audit (`evidence/ui_audit_report.json`):** 0 console errors, 0 page errors, 0 horizontal overflows across `1920x1080` and `1366x768`.
