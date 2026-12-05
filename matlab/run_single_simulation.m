%RUN_SINGLE_SIMULATION Demonstration of Rate 1/2, K=3 (7,5) Convolutional Coding + Viterbi
%   Executes Scenarios 1-4 from the command line using the custom MATLAB implementation.

clear; clc;
rng(42);

fprintf('=== TRELLIS MATLAB Reference: Single-Frame Scenarios ===\n\n');

% Scenario 1: Mandatory test vector 1011, noiseless
u1 = [1 0 1 1];
[c1, tr1] = custom_conv_encoder(u1, true);
[d1, vt1] = custom_viterbi_decoder(c1, true);
fprintf('Scenario 1 (Noiseless 1011):\n');
fprintf('  Encoded : %s\n', sprintf('%d', c1));
fprintf('  Decoded : %s (Errors: %d, Final PM: %d)\n\n', ...
    sprintf('%d', d1), sum(d1 ~= u1), vt1.finalPathMetric);

% Scenario 2: Single encoded bit error (index 3 in 1-based MATLAB = index 2 in 0-based)
rx2 = c1; rx2(3) = xor(rx2(3), 1);
[d2, vt2] = custom_viterbi_decoder(rx2, true);
fprintf('Scenario 2 (Single Error at bit 3 of 12):\n');
fprintf('  Channel errors : %d | Decoded errors : %d | Final PM : %d\n\n', ...
    sum(rx2 ~= c1), sum(d2 ~= u1), vt2.finalPathMetric);

% Scenario 3: 3 distributed errors in an 8-bit frame (20 coded bits)
u3 = [1 0 1 1 0 1 0 0];
[c3, ~] = custom_conv_encoder(u3, true);
rx3 = c3;
rx3([2, 11, 18]) = xor(rx3([2, 11, 18]), 1);
[d3, vt3] = custom_viterbi_decoder(rx3, true);
fprintf('Scenario 3 (3 Distributed Errors on 10110100):\n');
fprintf('  Channel errors : %d | Decoded errors : %d | Final PM : %d\n\n', ...
    sum(rx3 ~= c3), sum(d3 ~= u3), vt3.finalPathMetric);

% Scenario 4: Excessive 6-bit burst error [1..6]
rx4 = c3;
rx4(1:6) = xor(rx4(1:6), 1);
[d4, vt4] = custom_viterbi_decoder(rx4, true);
fprintf('Scenario 4 (Dense 6-Bit Burst [1..6] on 10110100):\n');
fprintf('  Channel errors : %d | Decoded errors : %d | Final PM : %d\n', ...
    sum(rx4 ~= c3), sum(d4 ~= u3), vt4.finalPathMetric);
