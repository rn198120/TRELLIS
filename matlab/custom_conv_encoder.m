function [encodedBits, trace] = custom_conv_encoder(infoBits, terminate)
%CUSTOM_CONV_ENCODER Custom Rate 1/2, K=3, Generator (7,5) octal convolutional encoder.
%   [encodedBits, trace] = custom_conv_encoder(infoBits, terminate)
%
%   Implements the shift-register + XOR encoder entirely from scratch:
%     - Initial state: (m1, m2) = (0, 0) -> state 0 ("00")
%     - Output 1 (g1 = 111_2 = 7_8): v1 = xor(xor(u, m1), m2)
%     - Output 2 (g2 = 101_2 = 5_8): v2 = xor(u, m2)
%     - Next state: (u, m1)
%
%   Mandatory verification vector:
%     infoBits = [1 0 1 1], terminate = false -> [1 1  1 0  0 0  0 1]
%     infoBits = [1 0 1 1], terminate = true  -> [1 1  1 0  0 0  0 1  0 1  1 1]

    if nargin < 2
        terminate = true;
    end

    validateattributes(infoBits, {'numeric', 'logical'}, {'vector', 'nonempty'});
    infoBits = double(infoBits(:)');
    if any(infoBits ~= 0 & infoBits ~= 1)
        error('custom_conv_encoder:InvalidInput', 'Input sequence must contain only binary 0 and 1.');
    end

    if terminate
        paddedBits = [infoBits, 0, 0];
    else
        paddedBits = infoBits;
    end

    numSteps = numel(paddedBits);
    encodedBits = zeros(1, 2 * numSteps);

    m1 = 0;
    m2 = 0;
    stateLabels = {'00', '01', '10', '11'};

    steps = repmat(struct( ...
        'stepIndex', 0, 'isTail', false, 'u', 0, ...
        'm1', 0, 'm2', 0, 'prevState', 0, 'prevStateLabel', '00', ...
        'v1', 0, 'v2', 0, 'nextState', 0, 'nextStateLabel', '00'), numSteps, 1);

    for k = 1:numSteps
        u = paddedBits(k);
        prevState = 2 * m1 + m2;

        v1 = mod(u + m1 + m2, 2);
        v2 = mod(u + m2, 2);

        encodedBits(2*k - 1) = v1;
        encodedBits(2*k)     = v2;

        nextM1 = u;
        nextM2 = m1;
        nextState = 2 * nextM1 + nextM2;

        steps(k).stepIndex = k;
        steps(k).isTail = (k > numel(infoBits));
        steps(k).u = u;
        steps(k).m1 = m1;
        steps(k).m2 = m2;
        steps(k).prevState = prevState;
        steps(k).prevStateLabel = stateLabels{prevState + 1};
        steps(k).v1 = v1;
        steps(k).v2 = v2;
        steps(k).nextState = nextState;
        steps(k).nextStateLabel = stateLabels{nextState + 1};

        m1 = nextM1;
        m2 = nextM2;
    end

    trace.infoBits = infoBits;
    trace.paddedBits = paddedBits;
    trace.encodedBits = encodedBits;
    trace.terminated = terminate;
    trace.finalState = 2 * m1 + m2;
    trace.finalStateLabel = stateLabels{trace.finalState + 1};
    trace.effectiveRate = numel(infoBits) / numel(encodedBits);
    trace.steps = steps;
end
