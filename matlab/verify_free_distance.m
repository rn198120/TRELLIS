function [dFree, minPathStates, minPathOutputs, minWeight] = verify_free_distance()
%VERIFY_FREE_DISTANCE Independently prove d_free = 5 for Rate 1/2, K=3 (7,5) code.
%   Uses Dijkstra / shortest-path search over the 4-state trellis graph from state 00
%   (taking the non-zero departure branch u=1 -> state 10) back to state 00.
%   Because a linear convolutional code is shift-invariant, the minimum Hamming
%   weight of any nonzero detour from 00 back to 00 equals d_free.

    stateLabels = {'00', '01', '10', '11'};

    % Build adjacency list from encoder shift-register equations
    adjNext = zeros(4, 2);
    adjWeight = zeros(4, 2);
    adjPair = cell(4, 2);

    for sPrev = 0:3
        m1 = bitshift(sPrev, -1);
        m2 = bitand(sPrev, 1);
        for u = 0:1
            v1 = mod(u + m1 + m2, 2);
            v2 = mod(u + m2, 2);
            sNext = 2 * u + m1;
            adjNext(sPrev + 1, u + 1) = sNext;
            adjWeight(sPrev + 1, u + 1) = v1 + v2;
            adjPair{sPrev + 1, u + 1} = sprintf('%d%d', v1, v2);
        end
    end

    % Initial departure from 00 with u=1 (enters state 10 with weight 2)
    dist = [Inf, Inf, Inf, Inf];
    parentState = -ones(1, 4);
    parentInput = -ones(1, 4);
    visited = false(1, 4);

    startState = adjNext(1, 2);  % 10 (index 2)
    dist(startState + 1) = adjWeight(1, 2);
    parentState(startState + 1) = 0;
    parentInput(startState + 1) = 1;

    % Dijkstra on remaining states until state 00 is settled
    for iter = 1:4
        bestD = Inf;
        uState = -1;
        for s = 0:3
            if ~visited(s + 1) && dist(s + 1) < bestD
                bestD = dist(s + 1);
                uState = s;
            end
        end
        if uState < 0 || isinf(bestD)
            break;
        end
        visited(uState + 1) = true;
        if uState == 0
            break;  % Returned to 00
        end

        for u = 0:1
            vState = adjNext(uState + 1, u + 1);
            w = adjWeight(uState + 1, u + 1);
            cand = dist(uState + 1) + w;
            if cand < dist(vState + 1)
                dist(vState + 1) = cand;
                parentState(vState + 1) = uState;
                parentInput(vState + 1) = u;
            end
        end
    end

    dFree = dist(1);
    minWeight = dFree;

    % Reconstruct shortest detour path 00 -> ... -> 00
    revStates = 0;
    revOutputs = {};
    curr = 0;
    while true
        p = parentState(curr + 1);
        inp = parentInput(curr + 1);
        revOutputs{end + 1} = adjPair{p + 1, inp + 1}; %#ok<AGROW>
        revStates(end + 1) = p; %#ok<AGROW>
        if p == 0
            break;
        end
        curr = p;
    end

    minPathStates = stateLabels(fliplr(revStates) + 1);
    minPathOutputs = fliplr(revOutputs);
end
