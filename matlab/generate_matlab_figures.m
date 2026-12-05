function generate_matlab_figures()
%GENERATE_MATLAB_FIGURES Render publication-grade PNG (300 DPI) & SVG figures in MATLAB R2026b.
%   Explicitly forces light figure theme/colors so axes, ticks, and legends are
%   crisp regardless of MATLAB Desktop dark-mode settings.

    scriptDir  = fileparts(mfilename('fullpath'));
    rootDir    = fileparts(scriptDir);
    resultsDir = fullfile(rootDir, 'results');
    figDir     = fullfile(rootDir, 'figures', 'matlab');
    if ~exist(figDir, 'dir'); mkdir(figDir); end
    addpath(scriptDir);

    matPath = fullfile(resultsDir, 'matlab_ber_results.mat');
    if ~exist(matPath, 'file')
        error('Run run_ber_simulation.m first to generate matlab_ber_results.mat.');
    end
    loaded = load(matPath);
    res = loaded.results;
    pts = res.points;

    eb     = [pts.eb_n0_db];
    theo   = [pts.theoretical_uncoded_ber];
    unc    = [pts.uncoded_ber];
    cod    = [pts.coded_ber];
    isZero = [pts.coded_zero_errors];
    ub95   = [pts.coded_upper_bound_95];

    function f = makeLightFigure(pos)
        try
            f = figure('Visible', 'off', 'Theme', 'light', 'Color', 'w', 'Position', pos);
        catch
            f = figure('Visible', 'off', 'Color', 'w', 'Position', pos);
        end
    end

    function styleLightAxes(ax)
        set(ax, 'Color', 'w', 'XColor', [0.1 0.12 0.16], 'YColor', [0.1 0.12 0.16], ...
            'GridColor', [0.75 0.78 0.84], 'MinorGridColor', [0.88 0.90 0.94], 'Box', 'on');
    end

    % --- Figure 1: MATLAB BER vs Eb/N0 Comparison ---
    f1 = makeLightFigure([100 100 960 580]);
    semilogy(eb, theo, 'k--', 'LineWidth', 1.7, 'DisplayName', 'Theoretical Uncoded BPSK'); hold on;
    uncNZ = unc > 0;
    semilogy(eb(uncNZ), unc(uncNZ), 'o-', 'Color', [0.85 0.50 0.05], 'LineWidth', 2.0, ...
        'MarkerSize', 6, 'DisplayName', 'MATLAB Simulated Uncoded BPSK');
    codNZ = ~isZero & (cod > 0);
    semilogy(eb(codNZ), cod(codNZ), 's-', 'Color', [0.02 0.45 0.78], 'LineWidth', 2.4, ...
        'MarkerSize', 7, 'DisplayName', 'MATLAB Coded BPSK (R=1/2, K=3, Viterbi Hard)');
    if any(isZero)
        semilogy(eb(isZero), ub95(isZero), 'v', 'Color', [0.02 0.58 0.40], 'MarkerFaceColor', [0.02 0.58 0.40], ...
            'MarkerSize', 8, 'LineStyle', 'none', 'DisplayName', 'Coded: 0 Errors (Approx. 95% Poisson Est. 3/N)');
        zIdx = find(isZero);
        lastZi = zIdx(end);
        text(eb(lastZi) - 0.5, ub95(lastZi) * 2.1, ...
            sprintf('0 err / 1,000,000 bits at %s dB\n(Approx. Poisson Est. <= %.1e)', ...
            strjoin(arrayfun(@(x) sprintf('%g', x), eb(zIdx), 'UniformOutput', false), ' & '), ub95(lastZi)), ...
            'HorizontalAlignment', 'center', 'FontSize', 8.8, 'Color', [0.02 0.42 0.28], ...
            'BackgroundColor', [0.93 0.99 0.96], 'EdgeColor', [0.55 0.85 0.72]);
    end

    for k = 1:numel(res.coding_gains)
        cg = res.coding_gains(k);
        if abs(cg.target_ber - 1e-4) < 1e-7
            plot([cg.coded_eb_n0_db, cg.uncoded_eb_n0_db], [1e-4, 1e-4], '-', 'Color', [0.02 0.58 0.40], 'LineWidth', 2.2, 'HandleVisibility', 'off');
            text((cg.coded_eb_n0_db + cg.uncoded_eb_n0_db)/2, 1.55e-4, ...
                sprintf('Coding Gain @ 1e-4: +%.2f dB', cg.coding_gain_db), ...
                'HorizontalAlignment', 'center', 'FontSize', 9, 'FontWeight', 'bold', 'Color', [0.02 0.42 0.28], ...
                'BackgroundColor', [0.93 0.99 0.96], 'EdgeColor', [0.55 0.85 0.72]);
        end
    end

    grid on; styleLightAxes(gca);
    xlabel('E_b/N_0 (dB)', 'FontSize', 11, 'FontWeight', 'bold', 'Color', [0.08 0.1 0.14]);
    ylabel('Bit Error Rate (BER)', 'FontSize', 11, 'FontWeight', 'bold', 'Color', [0.08 0.1 0.14]);
    title('MATLAB R2026b BER Performance: Rate 1/2, K=3 (7,5) Viterbi vs Uncoded BPSK', 'FontSize', 12.5, 'FontWeight', 'bold', 'Color', [0.06 0.08 0.12]);
    lg = legend('Location', 'southwest', 'FontSize', 9.2);
    set(lg, 'Color', 'w', 'TextColor', [0.1 0.1 0.1], 'EdgeColor', [0.75 0.78 0.84]);
    ylim([5e-7, 1]);
    xlim([-0.3, max(eb) + 0.4]);
    exportgraphics(f1, fullfile(figDir, 'matlab_ber_comparison.png'), 'Resolution', 300);
    saveas(f1, fullfile(figDir, 'matlab_ber_comparison.svg'));
    close(f1);

    % --- Figure 2: Transmitted & Noisy Received BPSK Signal (2 dB vs 6 dB) ---
    rng(101, 'twister');
    uSig = [1 0 1 1 0 1 0 0];
    [cSig, trSig] = custom_conv_encoder(uSig, true);
    [rxBits2, rxSig2, txSym, ~] = bpsk_awgn_channel(cSig, 2.0, trSig.effectiveRate, []);
    [rxBits6, rxSig6, ~, ~]     = bpsk_awgn_channel(cSig, 6.0, trSig.effectiveRate, []);
    kIdx = 0:(numel(cSig) - 1);

    f2 = makeLightFigure([100 100 1020 580]);
    subplot(2, 1, 1);
    stairs(kIdx, txSym, 'b-', 'LineWidth', 1.6, 'DisplayName', 'Tx BPSK (+1 / -1)'); hold on;
    plot(kIdx, rxSig2, 'Color', [0.45 0.48 0.55], 'LineWidth', 1.0, 'DisplayName', 'Rx Sample');
    err2 = (rxBits2 ~= cSig);
    plot(kIdx(~err2), rxSig2(~err2), 'go', 'MarkerFaceColor', [0.05 0.65 0.40], 'MarkerSize', 5, 'DisplayName', 'Correct Demod');
    if any(err2)
        plot(kIdx(err2), rxSig2(err2), 'rx', 'LineWidth', 2, 'MarkerSize', 9, 'DisplayName', 'Bit Error (Crossed 0)');
    end
    yline(0, 'r--', 'LineWidth', 1.2, 'DisplayName', 'Threshold y = 0');
    grid on; styleLightAxes(gca); ylim([-2.8, 2.8]);
    title(sprintf('MATLAB BPSK + AWGN at Low SNR (E_b/N_0 = 2.0 dB, Channel Errors = %d/%d)', sum(err2), numel(cSig)), 'FontWeight', 'bold', 'Color', [0.06 0.08 0.12]);
    ylabel('Amplitude', 'Color', [0.1 0.1 0.1]);
    lg2a = legend('Location', 'northeastoutside', 'FontSize', 8.5);
    set(lg2a, 'Color', 'w', 'TextColor', [0.1 0.1 0.1]);

    subplot(2, 1, 2);
    stairs(kIdx, txSym, 'b-', 'LineWidth', 1.6, 'DisplayName', 'Tx BPSK (+1 / -1)'); hold on;
    plot(kIdx, rxSig6, 'Color', [0.45 0.48 0.55], 'LineWidth', 1.0, 'DisplayName', 'Rx Sample');
    err6 = (rxBits6 ~= cSig);
    plot(kIdx(~err6), rxSig6(~err6), 'go', 'MarkerFaceColor', [0.05 0.65 0.40], 'MarkerSize', 5, 'DisplayName', 'Correct Demod');
    if any(err6)
        plot(kIdx(err6), rxSig6(err6), 'rx', 'LineWidth', 2, 'MarkerSize', 9, 'DisplayName', 'Bit Error (Crossed 0)');
    end
    yline(0, 'r--', 'LineWidth', 1.2, 'DisplayName', 'Threshold y = 0');
    grid on; styleLightAxes(gca); ylim([-2.8, 2.8]);
    title(sprintf('MATLAB BPSK + AWGN at High SNR (E_b/N_0 = 6.0 dB, Channel Errors = %d/%d)', sum(err6), numel(cSig)), 'FontWeight', 'bold', 'Color', [0.06 0.08 0.12]);
    xlabel('Encoded Bit Index k', 'Color', [0.1 0.1 0.1]); ylabel('Amplitude', 'Color', [0.1 0.1 0.1]);
    lg2b = legend('Location', 'northeastoutside', 'FontSize', 8.5);
    set(lg2b, 'Color', 'w', 'TextColor', [0.1 0.1 0.1]);
    exportgraphics(f2, fullfile(figDir, 'matlab_bpsk_signals.png'), 'Resolution', 300);
    saveas(f2, fullfile(figDir, 'matlab_bpsk_signals.svg'));
    close(f2);

    % --- Figure 3: Viterbi Path Metric Evolution & Traceback for 1011 (1-bit error) ---
    [cMand, ~] = custom_conv_encoder([1 0 1 1], true);
    rxMand = cMand; rxMand(3) = xor(rxMand(3), 1);
    [~, vtMand] = custom_viterbi_decoder(rxMand, true);
    pmH = vtMand.pathMetricHistory;
    tAxis = 0:6;

    f3 = makeLightFigure([100 100 940 500]);
    pmPlot = pmH; pmPlot(isinf(pmPlot)) = NaN;
    plot(tAxis, pmPlot(:, 1), 'o-', 'LineWidth', 2.0, 'DisplayName', 'State 00'); hold on;
    plot(tAxis, pmPlot(:, 2), 's-', 'LineWidth', 1.8, 'DisplayName', 'State 01');
    plot(tAxis, pmPlot(:, 3), '^-', 'LineWidth', 1.8, 'DisplayName', 'State 10');
    plot(tAxis, pmPlot(:, 4), 'd-', 'LineWidth', 1.8, 'DisplayName', 'State 11');
    tbPM = arrayfun(@(k) pmH(k, vtMand.tracebackStates(k) + 1), 1:7);
    plot(tAxis, tbPM, 'k--', 'LineWidth', 2.4, 'DisplayName', 'Winning Traceback State PM');
    grid on; styleLightAxes(gca);
    xticks(0:6);
    xlabel('Trellis Time Step t', 'FontWeight', 'bold', 'Color', [0.1 0.1 0.1]);
    ylabel('Accumulated Path Metric (Hamming Distance)', 'FontWeight', 'bold', 'Color', [0.1 0.1 0.1]);
    title('MATLAB Custom Viterbi Path Metrics — Input 1011 with 1 Channel Bit Error', 'FontWeight', 'bold', 'Color', [0.06 0.08 0.12]);
    lg3 = legend('Location', 'northwest');
    set(lg3, 'Color', 'w', 'TextColor', [0.1 0.1 0.1], 'EdgeColor', [0.75 0.78 0.84]);
    exportgraphics(f3, fullfile(figDir, 'matlab_viterbi_trellis_pm.png'), 'Resolution', 300);
    saveas(f3, fullfile(figDir, 'matlab_viterbi_trellis_pm.svg'));
    close(f3);

    % --- Figure 4: MATLAB vs Python Genuine BER Comparison Overlay ---
    pyCsvPath = fullfile(resultsDir, 'ber_simulation_results.csv');
    if exist(pyCsvPath, 'file')
        pyT = readtable(pyCsvPath);
        f4 = makeLightFigure([100 100 960 560]);
        semilogy(eb, theo, 'k--', 'LineWidth', 1.6, 'DisplayName', 'Theoretical Uncoded BPSK'); hold on;

        pyUncNZ = pyT.uncoded_ber > 0;
        pyCodNZ = (pyT.coded_bit_errors > 0) & (pyT.coded_ber > 0);
        semilogy(pyT.eb_n0_db(pyUncNZ), pyT.uncoded_ber(pyUncNZ), 'o--', 'Color', [0.95 0.60 0.10], ...
            'LineWidth', 1.6, 'MarkerSize', 6, 'DisplayName', 'Python Uncoded BPSK');
        semilogy(eb(uncNZ), unc(uncNZ), 'o-', 'Color', [0.70 0.35 0.00], ...
            'LineWidth', 1.8, 'MarkerSize', 4, 'DisplayName', 'MATLAB Uncoded BPSK');

        semilogy(pyT.eb_n0_db(pyCodNZ), pyT.coded_ber(pyCodNZ), 's--', 'Color', [0.10 0.65 0.90], ...
            'LineWidth', 2.0, 'MarkerSize', 7, 'DisplayName', 'Python Coded Viterbi (1.5M bits)');
        semilogy(eb(codNZ), cod(codNZ), 'd-', 'Color', [0.02 0.30 0.68], ...
            'LineWidth', 2.2, 'MarkerSize', 6, 'DisplayName', 'MATLAB Coded Viterbi (1.0M bits)');

        grid on; styleLightAxes(gca);
        xlabel('E_b/N_0 (dB)', 'FontWeight', 'bold', 'FontSize', 11, 'Color', [0.1 0.1 0.1]);
        ylabel('Bit Error Rate (BER)', 'FontWeight', 'bold', 'FontSize', 11, 'Color', [0.1 0.1 0.1]);
        title('Cross-Engine Verification: MATLAB R2026b vs Python Reference BER Curves', 'FontWeight', 'bold', 'FontSize', 12, 'Color', [0.06 0.08 0.12]);
        lg4 = legend('Location', 'southwest', 'FontSize', 9.2);
        set(lg4, 'Color', 'w', 'TextColor', [0.1 0.1 0.1], 'EdgeColor', [0.75 0.78 0.84]);
        ylim([5e-7, 1]);
        xlim([-0.3, max(eb) + 0.4]);
        exportgraphics(f4, fullfile(figDir, 'matlab_vs_python_ber.png'), 'Resolution', 300);
        saveas(f4, fullfile(figDir, 'matlab_vs_python_ber.svg'));
        close(f4);
    end

    fprintf('Generated MATLAB figures in %s\n', figDir);
end
