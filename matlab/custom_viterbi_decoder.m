function [decodedInfoBits, trace] = custom_viterbi_decoder(rxBits, terminated)
%CUSTOM_VITERBI_DECODER Hard-decision Viterbi decoder for Rate 1/2, K=3, (7,5) octal.
%   [decodedInfoBits, trace] = custom_viterbi_decoder(rxBits, terminated)
%
%   Implements from scratch:
%     - Trellis derived directly from (7,5)_8 shift-register transitions
%     - Initial metrics: PM(00)=0, PM(01)=PM(10)=PM(11)=Inf
%     - Hamming distance branch metrics
%     - Add-Compare-Select (ACS) with deterministic tie-breaking (smaller prevState wins)
%     - Terminated traceback from state 00 (or min final PM if unterminated)

    if nargin < 2
        terminated = true;
    end

    validateattributes(rxBits, {'numeric', 'logical'}, {'vector', 'nonempty'});
    rxBits = double(rxBits(:)');
    if any(rxBits ~= 0 & rxBits ~= 1)
        error('custom_viterbi_decoder:InvalidInput', 'Received bits must be binary 0 or 1.');
    end
    if mod(numel(rxBits), 2) ~= 0
        error('custom_viterbi_decoder:OddLength', 'Received bit length must be even for Rate 1/2.');
    end

    numSteps = numel(rxBits) / 2;
    if terminated && numSteps < 2
        error('custom_viterbi_decoder:TooShort', 'Terminated decoding requires at least 4 received bits.');
    end

    % Persistent trellis tables derived directly from encoder shift-register logic
    persistent predStates predInput predExpCode hammingLUT
    if isempty(predStates)
        predStates  = zeros(4, 2);
        predInput   = zeros(4, 2);
        predExpCode = zeros(4, 2);
        fillCount   = zeros(4, 1);

        for sPrev = 0:3
            m1 = bitshift(sPrev, -1);
            m2 = bitand(sPrev, 1);
            for u = 0:1
                v1 = mod(u + m1 + m2, 2);
                v2 = mod(u + m2, 2);
                sNext = 2 * u + m1;
                fillCount(sNext + 1) = fillCount(sNext + 1) + 1;
                k = fillCount(sNext + 1);
                predStates(sNext + 1, k)  = sPrev;
                predInput(sNext + 1, k)   = u;
                predExpCode(sNext + 1, k) = 2 * v1 + v2;
            end
        end

        hammingLUT = zeros(4, 4);
        for r = 0:3
            for e = 0:3
                d = bitxor(r, e);
                hammingLUT(r + 1, e + 1) = bitshift(d, -1) + bitand(d, 1);
            end
        end
    end

    rxPairs = 2 * rxBits(1:2:end) + rxBits(2:2:end);  % values in 0..3

    prevPM = [0, Inf, Inf, Inf];
    survivorPrev  = -ones(numSteps, 4);
    survivorInput = -ones(numSteps, 4);
    pmHistory = zeros(numSteps + 1, 4);
    pmHistory(1, :) = prevPM;

    for t = 1:numSteps
        rIdx = rxPairs(t) + 1;
        newPM = [Inf, Inf, Inf, Inf];

        for sNext = 1:4
            p1 = predStates(sNext, 1);
            p2 = predStates(sNext, 2);

            bm1 = hammingLUT(rIdx, predExpCode(sNext, 1) + 1);
            bm2 = hammingLUT(rIdx, predExpCode(sNext, 2) + 1);

            c1 = prevPM(p1 + 1) + bm1;
            c2 = prevPM(p2 + 1) + bm2;

            % Strict '<=' breaks ties deterministically in favor of smaller prevState (p1 < p2)
            if c1 <= c2
                if ~isinf(c1)
                    newPM(sNext) = c1;
                    survivorPrev(t, sNext)  = p1;
                    survivorInput(t, sNext) = predInput(sNext, 1);
                end
            else
                newPM(sNext) = c2;
                survivorPrev(t, sNext)  = p2;
                survivorInput(t, sNext) = predInput(sNext, 2);
            end
        end

        prevPM = newPM;
        pmHistory(t + 1, :) = prevPM;
    end

    if terminated
        finalState = 0;
    else
        [~, idxMin] = min(prevPM);
        finalState = idxMin - 1;
    end

    finalPathMetric = prevPM(finalState + 1);
    if isinf(finalPathMetric)
        error('custom_viterbi_decoder:UnreachableFinalState', 'Final state is unreachable.');
    end

    tracebackStates = zeros(1, numSteps + 1);
    tracebackStates(numSteps + 1) = finalState;
    decodedAll = zeros(1, numSteps);

    currState = finalState;
    for t = numSteps:-1:1
        prevS = survivorPrev(t, currState + 1);
        u     = survivorInput(t, currState + 1);
        decodedAll(t) = u;
        tracebackStates(t) = prevS;
        currState = prevS;
    end

    if terminated
        decodedInfoBits = decodedAll(1:end-2);
    else
        decodedInfoBits = decodedAll;
    end

    trace.decodedAllBits = decodedAll;
    trace.decodedInfoBits = decodedInfoBits;
    trace.finalState = finalState;
    trace.finalPathMetric = finalPathMetric;
    trace.tracebackStates = tracebackStates;
    trace.pathMetricHistory = pmHistory;
    trace.survivorPrev = survivorPrev;
end
