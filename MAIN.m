%% MAIN.m — Single-Click MATLAB Demonstration Entry Point
%  Project : Study and Implementation of Rate 1/2 Convolutional Encoder and
%            Viterbi Hard-Decision Decoder ("TRELLIS")
%  Team    : Rohan J Cherian (1RV24EC169), Nesara (1RV24EC133), Saketh (1RV24EC181)
%  College : RV College of Engineering, Bengaluru — Dept. of ECE (ECE-C)
%
%  Usage   : Open MATLAB R2026b, navigate to DCS_Convolutional_Viterbi_PBL,
%            and run:  >> MAIN

clear; clc; close all;

projectRoot = fileparts(mfilename('fullpath'));
if isempty(projectRoot), projectRoot = pwd; end
addpath(fullfile(projectRoot, 'matlab'));

% Set to true to re-run the full Monte Carlo BER sweep live (~10-20s),
% or false to load pre-computed genuine MATLAB simulation results immediately.
RUN_FRESH_MONTE_CARLO = false;

fprintf('========================================================================\n');
fprintf('  TRELLIS — Rate 1/2, K=3 (7,5) Convolutional Encoder & Viterbi Decoder\n');
fprintf('  RV College of Engineering, Bengaluru | ECE-C | MATLAB %s\n', version);
fprintf('========================================================================\n\n');

%% 1. STATE TRANSITION TABLE (ALL 8 TRANSITIONS)
fprintf('1. COMPLETE 8-ROW STATE TRANSITION TABLE (Generators: g1=111, g2=101)\n');
fprintf('   State   m1 m2 | Input u | v1=u^m1^m2  v2=u^m2 | Output | Next State\n');
fprintf('   -------------------------------------------------------------------\n');
stateLabels = {'00', '01', '10', '11'};
for sPrev = 0:3
    m1 = bitshift(sPrev, -1);
    m2 = bitand(sPrev, 1);
    for u = 0:1
        v1 = mod(u + m1 + m2, 2);
        v2 = mod(u + m2, 2);
        sNext = 2 * u + m1;
        fprintf('    %s      %d  %d  |    %d    |     %d           %d     |   %d%d   |     %s\n', ...
            stateLabels{sPrev+1}, m1, m2, u, v1, v2, v1, v2, stateLabels{sNext+1});
    end
end
fprintf('\n');

%% 2. INDEPENDENT FREE DISTANCE VERIFICATION
[dFree, pathSt, pathOut, ~] = verify_free_distance();
fprintf('2. FREE DISTANCE PROOF: d_free = %d\n', dFree);
fprintf('   Minimum-weight nonzero detour: %s (outputs: %s)\n', strjoin(pathSt, ' -> '), strjoin(pathOut, ' '));
fprintf('   Guaranteed error-correction capability per trellis span: t = floor((%d-1)/2) = %d bits\n\n', ...
    dFree, floor((dFree - 1)/2));

%% 3. ENCODER & SINGLE-BIT ERROR RECOVERY WALKTHROUGH (INPUT = 1011)
uMand = [1 0 1 1];
[cUnterm, ~]     = custom_conv_encoder(uMand, false);
[cTerm, trTerm]  = custom_conv_encoder(uMand, true);

fprintf('3. MANDATORY EXAMPLE WALKTHROUGH (Input = %s)\n', sprintf('%d', uMand));
fprintf('   Encoded (unterminated, 8 bits) : %s\n', strtrim(sprintf('%d%d ', cUnterm)));
fprintf('   Encoded (terminated +00, 12 b) : %s  (final state = %s)\n', ...
    strtrim(sprintf('%d%d ', cTerm)), trTerm.finalStateLabel);

% Inject 1 bit error at bit position 3 (1-based) -> flips pair 2 from 10 to 00
rx1Err = cTerm;
rx1Err(3) = xor(rx1Err(3), 1);
[dec1Err, vt1Err] = custom_viterbi_decoder(rx1Err, true);

fprintf('   Injected 1 channel error @ bit 3: %s\n', strtrim(sprintf('%d%d ', rx1Err)));
fprintf('   Viterbi Path Metrics (t=0..6, columns = states 00, 01, 10, 11):\n');
for t = 0:6
    fprintf('     t=%d : [%4g  %4g  %4g  %4g]\n', t, vt1Err.pathMetricHistory(t+1, :));
end
fprintf('   Traceback States : %s\n', strjoin(stateLabels(vt1Err.tracebackStates + 1), ' -> '));
fprintf('   Recovered Info   : %s  (Bit Errors = %d, Final PM = %d) -> SUCCESS!\n\n', ...
    sprintf('%d', dec1Err), sum(dec1Err ~= uMand), vt1Err.finalPathMetric);

%% 4. MULTI-ERROR RECOVERY & BURST LIMIT DEMONSTRATION (INPUT = 10110100)
u8 = [1 0 1 1 0 1 0 0];
[c8, ~] = custom_conv_encoder(u8, true);

% 3 distributed errors at indices 2, 11, 18 (1-based)
rx3Err = c8; rx3Err([2 11 18]) = xor(rx3Err([2 11 18]), 1);
[dec3Err, vt3Err] = custom_viterbi_decoder(rx3Err, true);
fprintf('4. MULTI-ERROR RECOVERY & DECODER LIMIT (Input = %s, 20 coded bits)\n', sprintf('%d', u8));
fprintf('   3 distributed errors [2, 11, 18] -> Recovered: %s (Info Errors = %d, PM = %d)\n', ...
    sprintf('%d', dec3Err), sum(dec3Err ~= u8), vt3Err.finalPathMetric);

% Dense 6-bit burst [1..6] exceeding d_free = 5
rxBurst = c8; rxBurst(1:6) = xor(rxBurst(1:6), 1);
[decBurst, vtBurst] = custom_viterbi_decoder(rxBurst, true);
fprintf('   Dense 6-bit burst [1..6]         -> Recovered: %s (Info Errors = %d, PM = %d) [Exceeds capacity]\n\n', ...
    sprintf('%d', decBurst), sum(decBurst ~= u8), vtBurst.finalPathMetric);

%% 5. BER PERFORMANCE COMPARISON (CODED vs UNCODED BPSK OVER AWGN)
matPath = fullfile(projectRoot, 'results', 'matlab_ber_results.mat');
if RUN_FRESH_MONTE_CARLO || ~exist(matPath, 'file')
    berRes = run_ber_simulation();
else
    loaded = load(matPath, 'results');
    berRes = loaded.results;
end

fprintf('5. GENUINE MATLAB MONTE CARLO BER PERFORMANCE SUMMARY\n');
fprintf('   Eb/N0(dB) |  Info Bits  | Uncoded BER | Coded BER   | Coded Err | Note\n');
fprintf('   ----------------------------------------------------------------------------\n');
for k = 1:numel(berRes.points)
    p = berRes.points(k);
    if p.coded_zero_errors
        fprintf('     %4.1f    |  %9d  |  %.3e  |  0.000e+00  |   %5d   | Approx. 3/N <= %.2e\n', ...
            p.eb_n0_db, p.num_info_bits, p.uncoded_ber, p.coded_bit_errors, p.coded_upper_bound_95);
    else
        fprintf('     %4.1f    |  %9d  |  %.3e  |  %.3e  |   %5d   |\n', ...
            p.eb_n0_db, p.num_info_bits, p.uncoded_ber, p.coded_ber, p.coded_bit_errors);
    end
end
fprintf('\n   Measured Coding Gains (interpolated strictly between nonzero points):\n');
for k = 1:numel(berRes.coding_gains)
    cg = berRes.coding_gains(k);
    fprintf('     @ BER = %.0e : +%.2f dB  (Uncoded %.2f dB -> Coded %.2f dB)\n', ...
        cg.target_ber, cg.coding_gain_db, cg.uncoded_eb_n0_db, cg.coded_eb_n0_db);
end

%% 6. GENERATE / DISPLAY FIGURES
generate_matlab_figures();
fprintf('\nAll MATLAB figures saved under figures/matlab/ (.png and .svg).\n');
fprintf('Validation suite status:\n');
validate_matlab_suite();
