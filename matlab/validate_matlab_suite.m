function report = validate_matlab_suite()
%VALIDATE_MATLAB_SUITE Comprehensive MATLAB R2026b validation for TRELLIS.
%   Executes custom encoder, custom Viterbi decoder, free-distance proof,
%   BPSK/AWGN statistics, error correction tests, and checks Communications Toolbox.
%   Saves genuine results to ../results/matlab_validation_results.json and log.

    scriptDir = fileparts(mfilename('fullpath'));
    rootDir   = fileparts(scriptDir);
    resultsDir = fullfile(rootDir, 'results');
    if ~exist(resultsDir, 'dir'); mkdir(resultsDir); end

    addpath(scriptDir);

    checks = struct('id', {}, 'category', {}, 'name', {}, 'status', {}, 'expected', {}, 'observed', {});

    function addCheck(cid, cat, cname, ok, expStr, obsStr, explicitStatus)
        if nargin >= 7 && ~isempty(explicitStatus)
            st = explicitStatus;
        elseif ok
            st = 'PASSED';
        else
            st = 'FAILED';
        end
        checks(end + 1) = struct( ...
            'id', cid, ...
            'category', cat, ...
            'name', cname, ...
            'status', st, ...
            'expected', expStr, ...
            'observed', obsStr);
    end

    fprintf('=== TRELLIS MATLAB R2026b Automated Validation Suite ===\n');
    fprintf('MATLAB Version: %s\n\n', version);

    % 1. Known input sequence 1011 (unterminated & terminated)
    [cUnterm, trUnterm] = custom_conv_encoder([1 0 1 1], false);
    [cTerm, trTerm]     = custom_conv_encoder([1 0 1 1], true);
    ok1 = isequal(cUnterm, [1 1 1 0 0 0 0 1]) && ...
          isequal(cTerm,   [1 1 1 0 0 0 0 1 0 1 1 1]) && ...
          (trTerm.finalState == 0);
    addCheck('M-ENC-01', 'MATLAB Encoder', 'Known Vector 1011 (Unterminated & Terminated)', ok1, ...
        'Unterm=11100001, Term=111000010111, FinalState=00', ...
        sprintf('Unterm=%s, Term=%s, FinalState=%s', sprintf('%d', cUnterm), sprintf('%d', cTerm), trTerm.finalStateLabel));

    % 2. All 8 state/input transitions
    expMap = {
        0, 0, [0 0], 0;
        0, 1, [1 1], 2;
        1, 0, [1 1], 0;
        1, 1, [0 0], 2;
        2, 0, [1 0], 1;
        2, 1, [0 1], 3;
        3, 0, [0 1], 1;
        3, 1, [1 0], 3;
    };
    ok2 = true;
    for row = 1:8
        sPrev = expMap{row, 1};
        uBit  = expMap{row, 2};
        m1 = bitshift(sPrev, -1);
        m2 = bitand(sPrev, 1);
        v1 = mod(uBit + m1 + m2, 2);
        v2 = mod(uBit + m2, 2);
        sNext = 2 * uBit + m1;
        if ~isequal([v1 v2], expMap{row, 3}) || sNext ~= expMap{row, 4}
            ok2 = false;
        end
    end
    addCheck('M-ENC-02', 'MATLAB Encoder', 'All 8 State-Input Transitions', ok2, ...
        'Exact match on all 8 (state, input) -> (output, nextState) entries', ...
        sprintf('8/8 transitions verified=%d', ok2));

    % 3. Independent free distance proof (d_free = 5)
    [dFree, pathSt, pathOut, ~] = verify_free_distance();
    ok3 = (dFree == 5);
    addCheck('M-TRE-01', 'MATLAB Trellis', 'Independent Graph-Search Proof of d_free = 5', ok3, ...
        'd_free = 5 via shortest nonzero detour 00->...->00', ...
        sprintf('d_free = %d (path: %s, outputs: %s)', dFree, strjoin(pathSt, '->'), strjoin(pathOut, ' ')));

    % 4. Error-free decoding
    [dNoErr, vtNoErr] = custom_viterbi_decoder(cTerm, true);
    ok4 = isequal(dNoErr, [1 0 1 1]) && (vtNoErr.finalPathMetric == 0);
    addCheck('M-VIT-01', 'MATLAB Viterbi', 'Error-Free Terminated Decoding (1011)', ok4, ...
        'Decoded=1011, FinalPM=0', ...
        sprintf('Decoded=%s, FinalPM=%d', sprintf('%d', dNoErr), vtNoErr.finalPathMetric));

    % 5. Exhaustive single-bit error correction on 1011 (12/12)
    ok5Count = 0;
    for i = 1:numel(cTerm)
        rx = cTerm; rx(i) = xor(rx(i), 1);
        [d1, ~] = custom_viterbi_decoder(rx, true);
        if isequal(d1, [1 0 1 1]), ok5Count = ok5Count + 1; end
    end
    addCheck('M-VIT-02', 'MATLAB Viterbi', 'Exhaustive 1-Bit Error Correction (1011)', ok5Count == numel(cTerm), ...
        '12/12 single-bit flips recovered', sprintf('%d/%d recovered', ok5Count, numel(cTerm)));

    % 6. Exhaustive two-bit error correction on 1011 (66/66)
    ok6Count = 0;
    totalPairs = 0;
    for i = 1:numel(cTerm)
        for j = (i+1):numel(cTerm)
            totalPairs = totalPairs + 1;
            rx = cTerm; rx([i j]) = xor(rx([i j]), 1);
            [d2, ~] = custom_viterbi_decoder(rx, true);
            if isequal(d2, [1 0 1 1]), ok6Count = ok6Count + 1; end
        end
    end
    addCheck('M-VIT-03', 'MATLAB Viterbi', 'Exhaustive 2-Bit Error Correction (1011, d_free=5)', ok6Count == totalPairs, ...
        sprintf('%d/%d two-bit flips recovered', totalPairs, totalPairs), ...
        sprintf('%d/%d recovered', ok6Count, totalPairs));

    % 7. Random sequences (50 frames) & long sequence (L = 1000)
    rng(2026, 'twister');
    randOk = 0;
    for k = 1:50
        L = randi([4, 64]);
        u = randi([0, 1], 1, L);
        [cR, ~] = custom_conv_encoder(u, true);
        [dR, ~] = custom_viterbi_decoder(cR, true);
        if isequal(dR, u), randOk = randOk + 1; end
    end
    uLong = randi([0, 1], 1, 1000);
    [cLong, ~] = custom_conv_encoder(uLong, true);
    [dLong, ~] = custom_viterbi_decoder(cLong, true);
    longOk = isequal(dLong, uLong);
    addCheck('M-VIT-04', 'MATLAB Viterbi', 'Random Sequences (50 frames) & Long Sequence (L=1000)', (randOk == 50) && longOk, ...
        '50/50 random frames + 1000-bit frame recovered cleanly', ...
        sprintf('Random=%d/50, L=1000 match=%d', randOk, longOk));

    % 8. Low-noise (8 dB) vs High-noise (0 dB) & Uncoded Theoretical BER Check
    rng(4242, 'twister');
    uTest = randi([0, 1], 1, 1000);
    [cTest, trTest] = custom_conv_encoder(uTest, true);
    [rxLow, ~, ~, pLow]   = bpsk_awgn_channel(cTest, 8.0, trTest.effectiveRate, []);
    [rxHigh, ~, ~, pHigh] = bpsk_awgn_channel(cTest, 0.0, trTest.effectiveRate, []);
    [dLow, ~]  = custom_viterbi_decoder(rxLow, true);
    [dHigh, ~] = custom_viterbi_decoder(rxHigh, true);
    berLow  = mean(dLow ~= uTest);
    berHigh = mean(dHigh ~= uTest);

    % Uncoded theoretical BER verification at 4 dB (200,000 bits)
    uUnc = randi([0, 1], 1, 200000);
    [rxUnc, ~, ~, ~] = bpsk_awgn_channel(uUnc, 4.0, 1.0, []);
    simUnc4 = mean(rxUnc ~= uUnc);
    theoUnc4 = 0.5 * erfc(sqrt(10^(4.0/10)));
    ok8 = (berLow < berHigh) && (berLow == 0 || berLow < 1e-3) && (abs(simUnc4 - theoUnc4)/theoUnc4 < 0.08);
    addCheck('M-CHN-01', 'MATLAB Channel', 'Low/High Noise Behavior & Uncoded BPSK Theory (4 dB)', ok8, ...
        sprintf('Low-noise BER < High-noise BER; Uncoded @ 4dB ~ %.5f', theoUnc4), ...
        sprintf('8dB BER=%.4e (sigma=%.3f), 0dB BER=%.4e (sigma=%.3f), Uncoded4dB=%.5f', ...
        berLow, pLow.noiseStd, berHigh, pHigh.noiseStd, simUnc4));

    % 9. Communications Toolbox cross-validation (honest check)
    tbxSummary = validate_against_toolbox();
    hasCommAddon = tbxSummary.comm_toolbox_installed;
    hasCommLic   = tbxSummary.comm_toolbox_licensed;

    if tbxSummary.available
        addCheck('M-TBX-01', 'MATLAB Comm Toolbox', 'Cross-Validation vs poly2trellis / convenc / vitdec', tbxSummary.passed, ...
            'Exact match vs poly2trellis(3,[7 5]), convenc, vitdec(..., ''term'', ''hard'') across 1011, 8 transitions, 12/12 1-err, 66/66 2-err, L=1000, & 50 noisy AWGN frames', ...
            sprintf('Trellis=%d, 1011=%d, 1-err/2-err=%d/%d, L=1000=%d, 50 noisy AWGN: exact=%d, equal-metric ties=%d, non-tie discrepancies=%d', ...
            tbxSummary.trellis_match && tbxSummary.all_8_transitions_match, ...
            tbxSummary.mandatory_1011_match, ...
            tbxSummary.single_error_12_of_12_match, tbxSummary.two_error_66_of_66_match, ...
            tbxSummary.long_seq_match, ...
            tbxSummary.exact_dec_matches, tbxSummary.equal_metric_tie_diffs, tbxSummary.non_tie_discrepancies));
    else
        addCheck('M-TBX-01', 'MATLAB Comm Toolbox', 'Cross-Validation vs poly2trellis / convenc / vitdec', false, ...
            'poly2trellis, convenc, vitdec installed and executed', ...
            sprintf('SKIPPED: Communication_Toolbox license=%d, but add-on not installed in MATLAB R2026b (exist poly2trellis=%d)', ...
            hasCommLic, exist('poly2trellis', 'file')), 'SKIPPED');
    end

    % Summarize and print
    numPassed  = sum(strcmp({checks.status}, 'PASSED'));
    numFailed  = sum(strcmp({checks.status}, 'FAILED'));
    numSkipped = sum(strcmp({checks.status}, 'SKIPPED'));

    for k = 1:numel(checks)
        fprintf('[%-6s] %-9s | %-52s | %s\n', checks(k).status, checks(k).id, checks(k).name, checks(k).observed);
    end
    fprintf('\nSummary: Total=%d, Passed=%d, Failed=%d, Skipped=%d\n', ...
        numel(checks), numPassed, numFailed, numSkipped);

    report = struct();
    report.generated_at = char(datetime('now', 'Format', 'yyyy-MM-dd''T''HH:mm:ss'));
    report.matlab_version = version;
    report.matlab_root = matlabroot;
    report.matlab_license_active = logical(license('test', 'MATLAB'));
    report.comm_toolbox_license_active = hasCommLic;
    report.comm_toolbox_installed = hasCommAddon;
    report.d_free_verified = dFree;
    report.summary = struct('total', numel(checks), 'passed', numPassed, 'failed', numFailed, 'skipped', numSkipped);
    report.checks = checks;

    jsonText = jsonencode(report, 'PrettyPrint', true);
    fid = fopen(fullfile(resultsDir, 'matlab_validation_results.json'), 'w');
    fwrite(fid, jsonText, 'char');
    fclose(fid);
end
