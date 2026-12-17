export function mulberry32(seed) {
    return function () {
        seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export function gaussianFrom(rng) {
    return () => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng());
}

export function poissonArrivals(lambda, T, rng = Math.random) {
    const arrivals = [];
    let t = -Math.log(1 - rng()) / lambda;
    while (t <= T) {
        arrivals.push(t);
        t += -Math.log(1 - rng()) / lambda;
    }
    return arrivals;
}

export function scaledPoisson(lambda, T, steps, rng = Math.random) {
    const arrivals = poissonArrivals(lambda, T, rng);
    const w = new Float64Array(steps + 1);
    let c = 0;
    for (let j = 0; j <= steps; j++) {
        const t = (T * j) / steps;
        while (c < arrivals.length && arrivals[c] <= t) c++;
        w[j] = (c - lambda * t) / Math.sqrt(lambda);
    }
    return w;
}

export function makeShocks(m, n, randn) {
    return Array.from({length: m}, () => Float64Array.from({length: n}, () => randn()));
}

export function gbmPath(S0, mu, sigma, dt, Z, scheme = 'exact') {
    const n = Z.length;
    const S = new Float64Array(n + 1);
    S[0] = S0;
    const sq = Math.sqrt(dt);
    for (let k = 0; k < n; k++) {
        S[k + 1] = scheme === 'exact'
            ? S[k] * Math.exp((mu - 0.5 * sigma * sigma) * dt + sigma * sq * Z[k])
            : S[k] * (1 + mu * dt + sigma * sq * Z[k]);
    }
    return S;
}

export function ouPath(X0, m, theta, sigma, dt, Z, scheme = 'exact') {
    const n = Z.length;
    const X = new Float64Array(n + 1);
    X[0] = X0;
    const e = Math.exp(-theta * dt);
    const sd = sigma * Math.sqrt((1 - e * e) / (2 * theta));
    const sq = Math.sqrt(dt);
    for (let k = 0; k < n; k++) {
        X[k + 1] = scheme === 'exact'
            ? m + (X[k] - m) * e + sd * Z[k]
            : X[k] + theta * (m - X[k]) * dt + sigma * sq * Z[k];
    }
    return X;
}

export const gbmMean = (S0, mu, t) => S0 * Math.exp(mu * t);
export const gbmVar = (S0, mu, sigma, t) => S0 * S0 * Math.exp(2 * mu * t) * (Math.exp(sigma * sigma * t) - 1);
export const gbmMedian = (S0, mu, sigma, t) => S0 * Math.exp((mu - 0.5 * sigma * sigma) * t);
export const gbmLogParams = (S0, mu, sigma, t) => ({
    mean: Math.log(S0) + (mu - 0.5 * sigma * sigma) * t,
    sd: sigma * Math.sqrt(t)
});

export const ouMean = (X0, m, theta, t) => m + (X0 - m) * Math.exp(-theta * t);
export const ouVar = (sigma, theta, t) => sigma * sigma * (1 - Math.exp(-2 * theta * t)) / (2 * theta);
export const ouStationaryVar = (sigma, theta) => sigma * sigma / (2 * theta);
export const ouHalfLife = theta => Math.LN2 / theta;

function erf(x) {
    const sign = x < 0 ? -1 : 1;
    x = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * x);
    const poly = ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t;
    return sign * (1 - poly * Math.exp(-x * x));
}

export function normalPDF(x, mean = 0, sd = 1) {
    return Math.exp(-0.5 * ((x - mean) / sd) ** 2) / (sd * Math.sqrt(2 * Math.PI));
}

export function normalCDF(x, mean = 0, sd = 1) {
    return 0.5 * (1 + erf((x - mean) / (sd * Math.SQRT2)));
}

export function lognormalPDF(x, mu, sd) {
    if (x <= 0) return 0;
    return Math.exp(-0.5 * ((Math.log(x) - mu) / sd) ** 2) / (x * sd * Math.sqrt(2 * Math.PI));
}

export function lognormalCDF(x, mu, sd) {
    return x <= 0 ? 0 : normalCDF(Math.log(x), mu, sd);
}

export function ksStatistic(samples, cdf) {
    const xs = Float64Array.from(samples).sort();
    const n = xs.length;
    let d = 0;
    for (let i = 0; i < n; i++) {
        const F = cdf(xs[i]);
        d = Math.max(d, (i + 1) / n - F, F - i / n);
    }
    return d;
}

export const ksCritical = n => 1.36 / Math.sqrt(n);

export function welford(values) {
    let n = 0, mean = 0, ss = 0;
    for (const x of values) {
        n++;
        const d = x - mean;
        mean += d / n;
        ss += d * (x - mean);
    }
    return {n, mean, variance: n > 1 ? ss / (n - 1) : NaN};
}

export function median(a) {
    const s = Float64Array.from(a).sort();
    const n = s.length;
    return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
}

export const terminal = paths => paths.map(p => p[p.length - 1]);

export function ensembleStats(paths) {
    const m = paths.length;
    const len = paths[0].length;
    const mean = new Float64Array(len);
    const variance = new Float64Array(len);
    for (let k = 0; k < len; k++) {
        let s = 0;
        for (let i = 0; i < m; i++) s += paths[i][k];
        const mu = s / m;
        let ss = 0;
        for (let i = 0; i < m; i++) ss += (paths[i][k] - mu) ** 2;
        mean[k] = mu;
        variance[k] = ss / (m - 1);
    }
    return {mean, variance};
}

export function linearRegression(xs, ys) {
    const n = xs.length;
    let mx = 0, my = 0;
    for (let i = 0; i < n; i++) { mx += xs[i]; my += ys[i]; }
    mx /= n; my /= n;
    let sxx = 0, sxy = 0;
    for (let i = 0; i < n; i++) {
        sxx += (xs[i] - mx) ** 2;
        sxy += (xs[i] - mx) * (ys[i] - my);
    }
    const slope = sxy / sxx;
    const intercept = my - slope * mx;
    let ssRes = 0;
    for (let i = 0; i < n; i++) ssRes += (ys[i] - intercept - slope * xs[i]) ** 2;
    return {slope, intercept, residualVariance: ssRes / (n - 2)};
}

export function calibrateGBM(S, dt) {
    const r = new Float64Array(S.length - 1);
    for (let k = 0; k < r.length; k++) {
        if (!(S[k] > 0 && S[k + 1] > 0)) return null;
        r[k] = Math.log(S[k + 1] / S[k]);
    }
    const {mean, variance} = welford(r);
    const sigma2 = variance / dt;
    return {mu: mean / dt + 0.5 * sigma2, sigma: Math.sqrt(sigma2)};
}

export function calibrateOU(X, dt) {
    const {slope: b, intercept: a, residualVariance} = linearRegression(X.subarray(0, -1), X.subarray(1));
    if (!(b > 0 && b < 1)) return null;
    const theta = -Math.log(b) / dt;
    return {
        theta,
        m: a / (1 - b),
        sigma: Math.sqrt(residualVariance * 2 * theta / (1 - b * b))
    };
}
