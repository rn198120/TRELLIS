function summary = validate_against_toolbox()
%VALIDATE_AGAINST_TOOLBOX Exhaustive cross-validation of TRELLIS custom algorithms
%   against MATLAB Communications Toolbox (poly2trellis, convenc, vitdec).

    scriptDir = fileparts(mfilename('fullpath'));
    addpath(scriptDir);

    hasComm = (exist('poly2trellis', 'file') > 0) && ...
              (exist('convenc', 'file') > 0) && ...
              (exist('vitdec', 'file') > 0);
    hasLic  = logical(license('test', 'Communication_Toolbox'));

    summary = struct( ...
        'available', hasComm && hasLic, ...
        'comm_toolbox_installed', hasComm, ...
        'comm_toolbox_licensed', hasLic, ...
        'trellis_match', false, ...
        'all_8_transitions_match', false, ...
        'mandatory_1011_match', false, ...
        'random_enc_match', false, ...
        'long_seq_match', false, ...
        'error_free_dec_match', false, ...
        'single_error_12_of_12_match', false, ...
        'two_error_66_of_66_match', false, ...
        'noisy_frames_optimal_ml_match', false, ...
        'exact_dec_matches', 0, ...
        'equal_metric_tie_diffs', 0, ...
        'non_tie_discrepancies', 0, ...
        'total_noisy_trials', 0, ...
        'passed', false);

    if ~(hasComm && hasLic)
        fprintf('SKIPPED: Communications Toolbox unavailable (installed=%d, licensed=%d).\n', hasComm, hasLic);
        return;
    end

    fprintf('=== Cross-Validation Against MATLAB Communications Toolbox ===\n');
    trellis = poly2trellis(3, [7 5]);

    % 1. Trellis structure & all 8 state/input transitions
    tOk = (trellis.numInputSymbols == 2) && (trellis.numOutputSymbols == 4) && (trellis.numStates == 4);
    transOk = true;
    for sPrev = 0:3
        m1 = bitshift(sPrev, -1);
        m2 = bitand(sPrev, 1);
        for u = 0:1
            v1 = mod(u + m1 + m2, 2);
            v2 = mod(u + m2, 2);
            expNext = 2 * u + m1;
            expOutDec = 2 * v1 + v2;
            tbNext = trellis.nextStates(sPrev + 1, u + 1);
            tbOut  = base2dec(sprintf('%d', trellis.outputs(sPrev + 1, u + 1)), 8);
            if tbNext ~= expNext || tbOut ~= expOutDec
                transOk = false;
            end
        end
    end
    summary.trellis_match = tOk;
    summary.all_8_transitions_match = transOk;
    fprintf('[%s] Trellis structure & all 8 transitions match poly2trellis(3, [7 5]).\n', ternaryStr(tOk && transOk));

    % 2. Mandatory 1011 vector (unterminated & terminated)
    uMand = [1 0 1 1];
    [cUnterm, ~] = custom_conv_encoder(uMand, false);
    cMatUnterm   = convenc(uMand, trellis);
    [cTerm, ~]   = custom_conv_encoder(uMand, true);
    cMatTerm     = convenc([uMand, 0, 0], trellis);
    mandOk = isequal(cUnterm, cMatUnterm) && isequal(cTerm, cMatTerm);
    summary.mandatory_1011_match = mandOk;
    fprintf('[%s] Mandatory 1011 encoder (unterminated & terminated) matches convenc.\n', ternaryStr(mandOk));

    % 3. 50 random encoder frames & long sequence L = 1000
    rng(2026, 'twister');
    randEncOk = true;
    for k = 1:50
        L = randi([4, 64]);
        u = randi([0, 1], 1, L);
        [cCust, ~] = custom_conv_encoder(u, true);
        cMat = convenc([u, 0, 0], trellis);
        if ~isequal(cCust, cMat)
            randEncOk = false;
            break;
        end
    end
    uLong = randi([0, 1], 1, 1000);
    [cLongCust, ~] = custom_conv_encoder(uLong, true);
    cLongMat = convenc([uLong, 0, 0], trellis);
    longEncOk = isequal(cLongCust, cLongMat);
    [dLongCust, ~] = custom_viterbi_decoder(cLongCust, true);
    dLongMatFull = vitdec(cLongMat, trellis, 1002, 'term', 'hard');
    longDecOk = isequal(dLongCust, uLong) && isequal(dLongMatFull(1:1000), uLong);
    summary.random_enc_match = randEncOk;
    summary.long_seq_match = longEncOk && longDecOk;
    fprintf('[%s] 50 random frames + L=1000 long frame match convenc & vitdec.\n', ternaryStr(randEncOk && longEncOk && longDecOk));

    % 4. Error-free, 12/12 single-bit, and 66/66 two-bit error correction vs vitdec
    [dEfCust, ~] = custom_viterbi_decoder(cTerm, true);
    dEfMat = vitdec(cTerm, trellis, 6, 'term', 'hard');
    efOk = isequal(dEfCust, uMand) && isequal(dEfMat(1:4), uMand);
    summary.error_free_dec_match = efOk;

    ok1Bit = true;
    for i = 1:numel(cTerm)
        rx = cTerm; rx(i) = xor(rx(i), 1);
        [dc, ~] = custom_viterbi_decoder(rx, true);
        dm = vitdec(rx, trellis, 6, 'term', 'hard');
        if ~isequal(dc, uMand) || ~isequal(dm(1:4), uMand)
            ok1Bit = false;
        end
    end
    summary.single_error_12_of_12_match = ok1Bit;

    ok2Bit = true;
    for i = 1:numel(cTerm)
        for j = (i+1):numel(cTerm)
            rx = cTerm; rx([i j]) = xor(rx([i j]), 1);
            [dc, ~] = custom_viterbi_decoder(rx, true);
            dm = vitdec(rx, trellis, 6, 'term', 'hard');
            if ~isequal(dc, uMand) || ~isequal(dm(1:4), uMand)
                ok2Bit = false;
            end
        end
    end
    summary.two_error_66_of_66_match = ok2Bit;
    fprintf('[%s] Error-free, 12/12 1-bit & 66/66 2-bit error correction match vitdec.\n', ternaryStr(efOk && ok1Bit && ok2Bit));

    % 5. 50 noisy AWGN frames (low-noise 6-8 dB and high-noise 0-2 dB) with tie-breaking check
    snrs = [0, 1, 2, 6, 7, 8];
    exactMatches = 0;
    tieDiffs = 0;
    nonTieErrs = 0;
    totalTrials = 50;

    for k = 1:totalTrials
        L = randi([8, 48]);
        u = randi([0, 1], 1, L);
        [cCust, trCust] = custom_conv_encoder(u, true);
        eb = snrs(mod(k - 1, numel(snrs)) + 1);
        [rxBits, ~, ~, ~] = bpsk_awgn_channel(cCust, eb, trCust.effectiveRate, []);

        [dCust, ~] = custom_viterbi_decoder(rxBits, true);
        dMatFull = vitdec(rxBits, trellis, L + 2, 'term', 'hard');
        dMat = dMatFull(1:L);

        if isequal(dCust, dMat)
            exactMatches = exactMatches + 1;
        else
            % Verify whether both achieved identical minimum Hamming distance (equal-metric tie)
            [reCust, ~] = custom_conv_encoder(dCust, true);
            [reMat, ~]  = custom_conv_encoder(dMat, true);
            distCust = sum(reCust ~= rxBits);
            distMat  = sum(reMat ~= rxBits);
            if distCust == distMat
                tieDiffs = tieDiffs + 1;
            else
                nonTieErrs = nonTieErrs + 1;
                fprintf('[FAIL] Trial %d non-tie discrepancy: distCust=%d vs distMat=%d\n', k, distCust, distMat);
            end
        end
    end

    summary.exact_dec_matches = exactMatches;
    summary.equal_metric_tie_diffs = tieDiffs;
    summary.non_tie_discrepancies = nonTieErrs;
    summary.total_noisy_trials = totalTrials;
    summary.noisy_frames_optimal_ml_match = (nonTieErrs == 0);

    summary.passed = summary.trellis_match && summary.all_8_transitions_match && ...
                     summary.mandatory_1011_match && summary.random_enc_match && ...
                     summary.long_seq_match && summary.error_free_dec_match && ...
                     summary.single_error_12_of_12_match && summary.two_error_66_of_66_match && ...
                     summary.noisy_frames_optimal_ml_match;

    fprintf('[%s] 50 noisy AWGN frames vs vitdec: exact=%d, equal-metric ties=%d, discrepancies=%d.\n', ...
        ternaryStr(nonTieErrs == 0), exactMatches, tieDiffs, nonTieErrs);
end

function s = ternaryStr(cond)
    if cond
        s = 'PASS';
    else
        s = 'FAIL';
    end
end
