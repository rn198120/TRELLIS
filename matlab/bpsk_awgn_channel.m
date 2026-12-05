function [rxBits, rxSignal, txSymbols, params] = bpsk_awgn_channel(bits, ebN0dB, effectiveRate, manualErrorIdx)
%BPSK_AWGN_CHANNEL BPSK modulation (0 -> +1, 1 -> -1), AWGN, and hard-decision demod.
%   [rxBits, rxSignal, txSymbols, params] = bpsk_awgn_channel(bits, ebN0dB, effectiveRate, manualErrorIdx)
%
%   Energy normalization:
%     Es = 1.0, Eb = Es / effectiveRate, N0 = 1 / (effectiveRate * 10^(EbN0dB/10))
%     Real baseband AWGN variance: sigma^2 = N0 / 2.

    if nargin < 3 || isempty(effectiveRate)
        effectiveRate = 1.0;
    end
    if nargin < 4
        manualErrorIdx = [];
    end

    validateattributes(bits, {'numeric', 'logical'}, {'vector', 'nonempty'});
    bits = double(bits(:)');
    if any(bits ~= 0 & bits ~= 1)
        error('bpsk_awgn_channel:InvalidBits', 'Input bits must be binary 0 or 1.');
    end

    txSymbols = 1 - 2 * bits;  % 0 -> +1, 1 -> -1
    ebN0Linear = 10^(ebN0dB / 10);
    n0 = 1 / (effectiveRate * ebN0Linear);
    noiseVar = n0 / 2;
    noiseStd = sqrt(noiseVar);

    if isinf(ebN0dB)
        noise = zeros(size(txSymbols));
    else
        noise = noiseStd * randn(size(txSymbols));
    end

    rxSignal = txSymbols + noise;
    rxBits = double(rxSignal < 0);  % y >= 0 -> 0, y < 0 -> 1

    if ~isempty(manualErrorIdx)
        for idx = manualErrorIdx(:)'
            rxBits(idx) = xor(rxBits(idx), 1);
        end
    end

    params.ebN0dB = ebN0dB;
    params.ebN0Linear = ebN0Linear;
    params.effectiveRate = effectiveRate;
    params.n0 = n0;
    params.noiseVariance = noiseVar;
    params.noiseStd = noiseStd;
end
