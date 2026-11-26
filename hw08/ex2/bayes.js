export function bayesUpdate(prior, likelihood, likelihoodNeg) {
    const marginal = likelihood * prior + likelihoodNeg * (1 - prior);
    if (marginal === 0) throw new Error('Marginal probability P(E) is 0');

    const posterior = (likelihood * prior) / marginal;

    return {
        prior,
        likelihood,
        likelihoodNeg,
        marginal,
        posterior,
        posteriorNeg: 1 - posterior,
        bayesFactor: likelihood / likelihoodNeg
    };
}

export function sequentialUpdate(initialPrior, evidences) {
    let prior = initialPrior;
    const steps = [{ step: 0, prior, posterior: prior, evidence: 'Initial prior' }];

    evidences.forEach(({ likelihood, likelihoodNeg, label }, i) => {
        const result = bayesUpdate(prior, likelihood, likelihoodNeg);
        steps.push({
            step: i + 1,
            prior: result.prior,
            posterior: result.posterior,
            marginal: result.marginal,
            bayesFactor: result.bayesFactor,
            evidence: label
        });
        prior = result.posterior;
    });

    return steps;
}

export function priorSensitivity(priorValues, likelihood, likelihoodNeg) {
    return priorValues.map(prior => {
        const result = bayesUpdate(prior, likelihood, likelihoodNeg);
        return {
            prior,
            posterior: result.posterior,
            bayesFactor: result.bayesFactor
        };
    });
}

export function bayesOdds(prior, likelihood, likelihoodNeg) {
    const priorOdds = prior / (1 - prior);
    const bayesFactor = likelihood / likelihoodNeg;
    const posteriorOdds = bayesFactor * priorOdds;
    const posterior = posteriorOdds / (1 + posteriorOdds);

    return {
        priorOdds,
        bayesFactor,
        posteriorOdds,
        posterior,
        logBayesFactor: Math.log10(bayesFactor)
    };
}

export function betaPosterior(alpha0, beta0, k, n) {
    const alphaN = alpha0 + k;
    const betaN = beta0 + n - k;
    const mean = alphaN / (alphaN + betaN);
    const variance = (alphaN * betaN) / (Math.pow(alphaN + betaN, 2) * (alphaN + betaN + 1));
    const mode = alphaN > 1 && betaN > 1
        ? (alphaN - 1) / (alphaN + betaN - 2)
        : null;

    return {
        alpha: alphaN,
        beta: betaN,
        mean,
        variance,
        stdDev: Math.sqrt(variance),
        mode
    };
}

export function interpretBayesFactor(bf) {
    if (bf < 1) return 'Evidence against H';
    if (bf < 3) return 'Weak evidence for H';
    if (bf < 10) return 'Moderate evidence for H';
    if (bf < 30) return 'Strong evidence for H';
    if (bf < 100) return 'Very strong evidence for H';
    return 'Decisive evidence for H';
}