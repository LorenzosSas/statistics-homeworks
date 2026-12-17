export function mulberry32(seed) {
    return function () {
        seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export const normalSample = rng => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng());

const lf = [0, 0];
function logFactorial(n) {
    while (lf.length <= n) lf.push(lf[lf.length - 1] + Math.log(lf.length));
    return lf[n];
}

function erf(x) {
    const sign = x < 0 ? -1 : 1;
    x = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * x);
    const poly = ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t;
    return sign * (1 - poly * Math.exp(-x * x));
}

export const normalCDF = x => 0.5 * (1 + erf(x / Math.SQRT2));

export function poissonPMF(j, mu) {
    if (j < 0) return 0;
    if (mu === 0) return j === 0 ? 1 : 0;
    return Math.exp(-mu + j * Math.log(mu) - logFactorial(j));
}

export function binomialPMF(j, n, p) {
    if (j < 0 || j > n) return 0;
    if (p === 0) return j === 0 ? 1 : 0;
    if (p === 1) return j === n ? 1 : 0;
    return Math.exp(logFactorial(n) - logFactorial(j) - logFactorial(n - j) + j * Math.log(p) + (n - j) * Math.log1p(-p));
}

export function multinomialPMF2(x1, x2, n, p1, p2) {
    const x3 = n - x1 - x2;
    if (x1 < 0 || x2 < 0 || x3 < 0) return 0;
    const p3 = 1 - p1 - p2;
    if (x3 > 0 && p3 <= 0) return 0;
    let lp = logFactorial(n) - logFactorial(x1) - logFactorial(x2) - logFactorial(x3);
    lp += x1 * Math.log(p1) + x2 * Math.log(p2);
    if (x3 > 0) lp += x3 * Math.log(p3);
    return Math.exp(lp);
}

export function binomialSample(n, p, rng) {
    if (p <= 0 || n <= 0) return 0;
    if (p >= 1) return n;
    const u = rng();
    const ratio = p / (1 - p);
    let k = 0;
    let pk = Math.pow(1 - p, n);
    let cum = pk;
    while (u > cum && k < n) {
        k++;
        pk *= ratio * (n - k + 1) / k;
        cum += pk;
    }
    return k;
}

export function multinomialSample(n, probs, rng) {
    const out = new Array(probs.length).fill(0);
    let remaining = n, restProb = 1;
    for (let i = 0; i < probs.length - 1; i++) {
        const q = restProb > 0 ? Math.min(1, probs[i] / restProb) : 0;
        out[i] = binomialSample(remaining, q, rng);
        remaining -= out[i];
        restProb -= probs[i];
    }
    out[probs.length - 1] = remaining;
    return out;
}

export function poissonSample(mu, rng) {
    const u = rng();
    let k = 0, p = Math.exp(-mu), cum = p;
    while (u > cum && k < 1000) {
        k++;
        p *= mu / k;
        cum += p;
    }
    return k;
}

const cutoff = lambda => Math.ceil(lambda + 12 * Math.sqrt(lambda) + 20);

export function tvBinomialPoisson(n, lambda) {
    const p = lambda / n;
    const J = cutoff(lambda);
    let sumDiff = 0, sumB = 0, sumQ = 0;
    for (let j = 0; j <= J; j++) {
        const b = binomialPMF(j, n, p);
        const q = poissonPMF(j, lambda);
        sumDiff += Math.abs(b - q);
        sumB += b;
        sumQ += q;
    }
    return 0.5 * (sumDiff + Math.max(0, 1 - sumB) + Math.max(0, 1 - sumQ));
}

export function tvMultinomialPoisson2(n, l1, l2) {
    const p1 = l1 / n, p2 = l2 / n;
    const J1 = cutoff(l1), J2 = cutoff(l2);
    const q1 = Array.from({ length: J1 + 1 }, (_, a) => poissonPMF(a, l1));
    const q2 = Array.from({ length: J2 + 1 }, (_, b) => poissonPMF(b, l2));
    let sumDiff = 0, sumP = 0, sumQ = 0;
    for (let a = 0; a <= J1; a++) {
        for (let b = 0; b <= J2; b++) {
            const q = q1[a] * q2[b];
            const pm = multinomialPMF2(a, b, n, p1, p2);
            sumDiff += Math.abs(pm - q);
            sumP += pm;
            sumQ += q;
        }
    }
    return 0.5 * (sumDiff + Math.max(0, 1 - sumP) + Math.max(0, 1 - sumQ));
}

export const leCamBound = (n, lambda) => Math.min(1, lambda * lambda / n);

export const multinomialCorrelation = (n, l1, l2) => -Math.sqrt((l1 * l2) / ((n - l1) * (n - l2)));

export function mean(a) {
    let s = 0;
    for (const v of a) s += v;
    return s / a.length;
}

export function variance(a) {
    const m = mean(a);
    let s = 0;
    for (const v of a) s += (v - m) ** 2;
    return s / (a.length - 1);
}

export function sampleCorrelation(xs, ys) {
    const mx = mean(xs), my = mean(ys);
    let sxy = 0, sxx = 0, syy = 0;
    for (let i = 0; i < xs.length; i++) {
        sxy += (xs[i] - mx) * (ys[i] - my);
        sxx += (xs[i] - mx) ** 2;
        syy += (ys[i] - my) ** 2;
    }
    return sxy / Math.sqrt(sxx * syy);
}

export const markovBound = (mean, a) => Math.min(1, mean / a);
export const chebyshevBound = k => Math.min(1, 1 / (k * k));
export const cantelliBound = k => 1 / (1 + k * k);

function poissonLE(x, mu) {
    if (x < 0) return 0;
    let s = 0;
    for (let j = 0; j <= Math.floor(x); j++) s += poissonPMF(j, mu);
    return Math.min(1, s);
}

export const DISTRIBUTIONS = {
    exponential: {
        name: 'Exponential(1)',
        mean: 1,
        sd: 1,
        sample: rng => -Math.log(1 - rng()),
        ge: x => (x <= 0 ? 1 : Math.exp(-x)),
        le: x => (x < 0 ? 0 : 1 - Math.exp(-x)),
        markov: { label: 'X', mean: 1, ge: x => (x <= 0 ? 1 : Math.exp(-x)) }
    },
    uniform: {
        name: 'Uniform(0, 1)',
        mean: 0.5,
        sd: Math.sqrt(1 / 12),
        sample: rng => rng(),
        ge: x => (x <= 0 ? 1 : x > 1 ? 0 : 1 - x),
        le: x => (x < 0 ? 0 : x >= 1 ? 1 : x),
        markov: { label: 'X', mean: 0.5, ge: x => (x <= 0 ? 1 : x > 1 ? 0 : 1 - x) }
    },
    normal: {
        name: 'Normal(0, 1)',
        mean: 0,
        sd: 1,
        sample: normalSample,
        ge: x => normalCDF(-x),
        le: x => normalCDF(x),
        markov: { label: '|X|', mean: Math.sqrt(2 / Math.PI), ge: x => (x <= 0 ? 1 : 2 * normalCDF(-x)) }
    },
    poisson: {
        name: 'Poisson(4)',
        mean: 4,
        sd: 2,
        sample: rng => poissonSample(4, rng),
        ge: x => (x <= 0 ? 1 : Math.max(0, 1 - poissonLE(Math.ceil(x) - 1, 4))),
        le: x => poissonLE(x, 4),
        markov: { label: 'X', mean: 4, ge: x => (x <= 0 ? 1 : Math.max(0, 1 - poissonLE(Math.ceil(x) - 1, 4))) }
    },
    pareto: {
        name: 'Pareto(α = 3, x_m = 1)',
        mean: 1.5,
        sd: Math.sqrt(0.75),
        sample: rng => Math.pow(1 - rng(), -1 / 3),
        ge: x => (x <= 1 ? 1 : Math.pow(x, -3)),
        le: x => (x < 1 ? 0 : 1 - Math.pow(x, -3)),
        markov: { label: 'X', mean: 1.5, ge: x => (x <= 1 ? 1 : Math.pow(x, -3)) }
    }
};

export const chebyshevTail = (d, k) => Math.min(1, d.ge(d.mean + k * d.sd) + d.le(d.mean - k * d.sd));

export const sortedCopy = a => Float64Array.from(a).sort();

function lowerBound(sorted, x) {
    let lo = 0, hi = sorted.length;
    while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (sorted[mid] < x) lo = mid + 1; else hi = mid;
    }
    return lo;
}

function upperBound(sorted, x) {
    let lo = 0, hi = sorted.length;
    while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (sorted[mid] <= x) lo = mid + 1; else hi = mid;
    }
    return lo;
}

export const empiricalGE = (sorted, x) => (sorted.length - lowerBound(sorted, x)) / sorted.length;
export const empiricalLE = (sorted, x) => upperBound(sorted, x) / sorted.length;
export const empiricalChebyshevTail = (sorted, mu, sd, k) =>
    Math.min(1, empiricalGE(sorted, mu + k * sd) + empiricalLE(sorted, mu - k * sd));

export function twoPointLaw(a, p) {
    return {values: [0, a], probs: [1 - p, p]};
}

export function threePointLaw(mu, sigma, k) {
    const q = 1 / (2 * k * k);
    return {values: [mu - k * sigma, mu, mu + k * sigma], probs: [q, 1 - 2 * q, q]};
}

export const lawMean = l => l.values.reduce((s, v, i) => s + v * l.probs[i], 0);
export const lawVariance = l => {
    const m = lawMean(l);
    return l.values.reduce((s, v, i) => s + (v - m) ** 2 * l.probs[i], 0);
};
export const lawProb = (l, pred) => l.values.reduce((s, v, i) => s + (pred(v) ? l.probs[i] : 0), 0);