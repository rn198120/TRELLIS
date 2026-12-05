function results = run_ber_simulation()
%RUN_BER_SIMULATION Genuine Monte Carlo BER vs Eb/N0 in MATLAB R2026b.
%   Uses custom_conv_encoder, bpsk_awgn_channel, and custom_viterbi_decoder.
%   Saves results/matlab_ber_results.{csv,json,mat}.

    scriptDir  = fileparts(mfilename('fullpath'));
    rootDir    = fileparts(scriptDir);
    resultsDir = fullfile(rootDir, 'results');
    if ~exist(resultsDir, 'dir'); mkdir(resultsDir); end
    addpath(scriptDir);

    rng(2026, 'twister');

    ebN0dBList    = 0:1:10;
    bitsPerFrame  = 1000;
    minBits       = 150000;
    maxBits       = 1000000;
    targetErrors  = 200;
    effectiveRate = bitsPerFrame / (2 * (bitsPerFrame + 2));

    numPts = numel(ebN0dBList);
    numFramesArr  = zeros(numPts, 1);
    infoBitsArr   = zeros(numPts, 1);
    codedErrArr   = zeros(numPts, 1);
    codedBERArr   = zeros(numPts, 1);
    codedZeroArr  = false(numPts, 1);
    codedUB95Arr  = zeros(numPts, 1);
    uncErrArr     = zeros(numPts, 1);
    uncBERArr     = zeros(numPts, 1);
    theoBERArr    = 0.5 * erfc(sqrt(10.^(ebN0dBList(:) / 10)));
    chanErrArr    = zeros(numPts, 1);
    chanBERArr    = zeros(numPts, 1);

    fprintf('=== MATLAB R2026b Monte Carlo BER Simulation ===\n');
    fprintf('L=%d info bits/frame, R_eff=%.5f, Seed=2026 (twister), minBits=%d, maxBits=%d\n\n', ...
        bitsPerFrame, effectiveRate, minBits, maxBits);

    tStart = tic;
    for idx = 1:numPts
        eb = ebN0dBList(idx);
        totalInfo  = 0;
        totalCoded = 0;
        totalFrames = 0;
        codErr = 0;
        uncErr = 0;
        chErr  = 0;

        while totalInfo < maxBits
            if totalInfo >= minBits && codErr >= targetErrors
                break;
            end
            infoBits = randi([0, 1], 1, bitsPerFrame);
            [codedBits, ~] = custom_conv_encoder(infoBits, true);

            [rxCodedBits, ~, ~, ~] = bpsk_awgn_channel(codedBits, eb, effectiveRate, []);
            chErr = chErr + sum(rxCodedBits ~= codedBits);

            [decodedInfo, ~] = custom_viterbi_decoder(rxCodedBits, true);
            codErr = codErr + sum(decodedInfo ~= infoBits);

            [rxUncBits, ~, ~, ~] = bpsk_awgn_channel(infoBits, eb, 1.0, []);
            uncErr = uncErr + sum(rxUncBits ~= infoBits);

            totalFrames = totalFrames + 1;
            totalInfo   = totalInfo + bitsPerFrame;
            totalCoded  = totalCoded + numel(codedBits);
        end

        numFramesArr(idx) = totalFrames;
        infoBitsArr(idx)  = totalInfo;
        codedErrArr(idx)  = codErr;
        codedBERArr(idx)  = codErr / totalInfo;
        codedZeroArr(idx) = (codErr == 0);
        codedUB95Arr(idx) = 3.0 / totalInfo;
        uncErrArr(idx)    = uncErr;
        uncBERArr(idx)    = uncErr / totalInfo;
        chanErrArr(idx)   = chErr;
        chanBERArr(idx)   = chErr / totalCoded;

        if codErr == 0
            fprintf('Eb/N0=%2d dB | InfoBits=%7d | Uncoded=%.4e (%5d err) | Coded=0 err (95%% UB <= %.2e)\n', ...
                eb, totalInfo, uncBERArr(idx), uncErr, codedUB95Arr(idx));
        else
            fprintf('Eb/N0=%2d dB | InfoBits=%7d | Uncoded=%.4e (%5d err) | Coded=%.4e (%5d err)\n', ...
                eb, totalInfo, uncBERArr(idx), uncErr, codedBERArr(idx), codErr);
        end
    end
    elapsedSec = toc(tStart);
    fprintf('\nSimulation completed in %.2f seconds.\n', elapsedSec);

    % Compute coding gains ONLY where both curves have nonzero simulated points bracketing target BER
    targets = [1e-2, 1e-3, 1e-4, 1e-5];
    codingGains = struct('target_ber', {}, 'uncoded_eb_n0_db', {}, 'coded_eb_n0_db', {}, 'coding_gain_db', {});
    for tg = targets
        uDb = interpLogBer(ebN0dBList(:), uncBERArr, tg);
        cDb = interpLogBer(ebN0dBList(:), codedBERArr, tg);
        if ~isnan(uDb) && ~isnan(cDb)
            codingGains(end + 1) = struct( ... %#ok<AGROW>
                'target_ber', tg, ...
                'uncoded_eb_n0_db', round(uDb, 3), ...
                'coded_eb_n0_db', round(cDb, 3), ...
                'coding_gain_db', round(uDb - cDb, 3));
        end
    end

    outTable = table(ebN0dBList(:), numFramesArr, infoBitsArr, codedErrArr, codedBERArr, ...
        double(codedZeroArr), codedUB95Arr, uncErrArr, uncBERArr, theoBERArr, chanErrArr, chanBERArr, ...
        'VariableNames', {'EbN0_dB', 'NumFrames', 'InfoBits', 'CodedErrors', 'CodedBER', ...
        'CodedZeroErrors', 'CodedUpperBound95', 'UncodedErrors', 'UncodedBER', ...
        'TheoreticalUncodedBER', 'ChannelErrors', 'ChannelBER'});
    writetable(outTable, fullfile(resultsDir, 'matlab_ber_results.csv'));

    points = struct('eb_n0_db', {}, 'num_frames', {}, 'num_info_bits', {}, ...
        'coded_bit_errors', {}, 'coded_ber', {}, 'coded_zero_errors', {}, 'coded_upper_bound_95', {}, ...
        'uncoded_bit_errors', {}, 'uncoded_ber', {}, 'theoretical_uncoded_ber', {}, ...
        'channel_bit_errors', {}, 'channel_ber', {});
    for i = 1:numPts
        points(i) = struct( ...
            'eb_n0_db', ebN0dBList(i), ...
            'num_frames', numFramesArr(i), ...
            'num_info_bits', infoBitsArr(i), ...
            'coded_bit_errors', codedErrArr(i), ...
            'coded_ber', codedBERArr(i), ...
            'coded_zero_errors', codedZeroArr(i), ...
            'coded_upper_bound_95', codedUB95Arr(i), ...
            'uncoded_bit_errors', uncErrArr(i), ...
            'uncoded_ber', uncBERArr(i), ...
            'theoretical_uncoded_ber', theoBERArr(i), ...
            'channel_bit_errors', chanErrArr(i), ...
            'channel_ber', chanBERArr(i));
    end

    results = struct();
    results.metadata = struct( ...
        'engine', sprintf('MATLAB %s', version), ...
        'code', 'Rate 1/2, K=3, Generator (7, 5) Octal', ...
        'decoder', 'Custom Hard-Decision Viterbi (Hamming Distance, Terminated)', ...
        'bits_per_frame', bitsPerFrame, ...
        'effective_rate', effectiveRate, ...
        'min_bits_per_point', minBits, ...
        'max_bits_per_point', maxBits, ...
        'target_errors_per_point', targetErrors, ...
        'seed', 2026, ...
        'elapsed_seconds', round(elapsedSec, 2));
    results.points = points;
    results.coding_gains = codingGains;

    jsonText = jsonencode(results, 'PrettyPrint', true);
    fid = fopen(fullfile(resultsDir, 'matlab_ber_results.json'), 'w');
    fwrite(fid, jsonText, 'char');
    fclose(fid);

    save(fullfile(resultsDir, 'matlab_ber_results.mat'), 'results', 'outTable');
    fprintf('Saved results/matlab_ber_results.{csv,json,mat}\n');
end

function ebVal = interpLogBer(ebArr, berArr, target)
    ebVal = NaN;
    validIdx = find(berArr > 0);
    for k = 1:(numel(validIdx) - 1)
        i1 = validIdx(k);
        i2 = validIdx(k + 1);
        b1 = berArr(i1);
        b2 = berArr(i2);
        if (b1 >= target && b2 <= target) || (b2 >= target && b1 <= target)
            if b1 == b2
                ebVal = ebArr(i1);
            else
                frac = (log10(target) - log10(b1)) / (log10(b2) - log10(b1));
                ebVal = ebArr(i1) + frac * (ebArr(i2) - ebArr(i1));
            end
            return;
        end
    end
end
