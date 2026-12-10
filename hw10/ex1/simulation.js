export function exponential(lambda) {
    return -Math.log(1 - Math.random()) / lambda;
}

export function simulateProcess(lambda, T, k = 0) {
    const arrivals = [];
    const interarrivals = [];
    let t = 0;
    while (true) {
        const w = exponential(lambda);
        t += w;
        if (t > T && arrivals.length >= k) break;
        arrivals.push(t);
        interarrivals.push(w);
    }
    return { arrivals, interarrivals };
}

export function countUntil(arrivals, T) {
    let c = 0;
    while (c < arrivals.length && arrivals[c] <= T) c++;
    return c;
}

export function empiricalStudy(lambda, T, k, m) {
    const interarrivals = [];
    const kthArrivals = [];
    const counts = [];
    for (let i = 0; i < m; i++) {
        const { arrivals, interarrivals: w } = simulateProcess(lambda, T, k);
        for (let j = 0; j < k; j++) interarrivals.push(w[j]);
        kthArrivals.push(arrivals[k - 1]);
        counts.push(countUntil(arrivals, T));
    }
    return {interarrivals, kthArrivals, counts};
}

function logFactorial(n) {
    let s = 0;
    for (let i = 2; i <= n; i++) s += Math.log(i);
    return s;
}

export function expPDF(x, lambda) {
    return x < 0 ? 0 : lambda * Math.exp(-lambda * x);
}

export function expCDF(x, lambda) {
    return x < 0 ? 0 : 1 - Math.exp(-lambda * x);
}

export function gammaPDF(x, k, lambda) {
    if (x < 0) return 0;
    if (x === 0) return k === 1 ? lambda : 0;
    return Math.exp(k * Math.log(lambda) + (k - 1) * Math.log(x) - lambda * x - logFactorial(k - 1));
}

export function poissonPMF(j, mu) {
    if (mu === 0) return j === 0 ? 1 : 0;
    return Math.exp(-mu + j * Math.log(mu) - logFactorial(j));
}

export function erlangCDF(x, k, lambda) {
    if (x <= 0) return 0;
    let sum = 0;
    for (let j = 0; j < k; j++) sum += poissonPMF(j, lambda * x);
    return 1 - sum;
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

export function ksCritical(n) {
    return 1.36 / Math.sqrt(n);
}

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

export function dot(x, y) {
    return x.reduce((s, xi, i) => s + xi * y[i], 0);
}

export function norm(x) {
    return Math.sqrt(dot(x, x));
}

export function pNorm(x, p) {
    return Math.pow(x.reduce((s, xi) => s + Math.pow(Math.abs(xi), p), 0), 1 / p);
}

export function cauchySchwarz(x, y) {
    const d = dot(x, y);
    const nx = norm(x);
    const ny = norm(y);
    const rhs = nx * ny;
    return {
        dot: d,
        normX: nx,
        normY: ny,
        lhs: Math.abs(d),
        rhs,
        cosine: rhs === 0 ? 0 : d / rhs,
        holds: Math.abs(d) <= rhs * (1 + 1e-12) + 1e-15
    };
}

export function holder(x, y, p) {
    const q = p / (p - 1);
    const lhs = x.reduce((s, xi, i) => s + Math.abs(xi * y[i]), 0);
    const rhs = pNorm(x, p) * pNorm(y, q);
    return {p, q, lhs, rhs, holds: lhs <= rhs * (1 + 1e-12) + 1e-15};
}

export function randomVector(n) {
    return Array.from({ length: n }, () => Math.random() * 2 - 1);
}