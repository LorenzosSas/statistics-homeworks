export function mean(a) {
    return a.reduce((s, v) => s + v, 0) / a.length;
}

export function pearson(xs, ys) {
    const mx = mean(xs), my = mean(ys);
    let sxy = 0, sxx = 0, syy = 0;
    for (let i = 0; i < xs.length; i++) {
        sxy += (xs[i] - mx) * (ys[i] - my);
        sxx += (xs[i] - mx) ** 2;
        syy += (ys[i] - my) ** 2;
    }
    if (sxx === 0 || syy === 0) return NaN;
    return sxy / Math.sqrt(sxx * syy);
}

export function solveLinearSystem(A, b) {
    const n = b.length;
    const M = A.map((row, i) => [...row, b[i]]);
    for (let c = 0; c < n; c++) {
        let p = c;
        for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
        if (Math.abs(M[p][c]) < 1e-12) throw new Error('Singular system');
        [M[c], M[p]] = [M[p], M[c]];
        for (let r = c + 1; r < n; r++) {
            const f = M[r][c] / M[c][c];
            for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
        }
    }
    const x = new Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) {
        let s = M[i][n];
        for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j];
        x[i] = s / M[i][i];
    }
    return x;
}

function composeAffine(c, m, s) {
    let out = [c[c.length - 1]];
    for (let j = c.length - 2; j >= 0; j--) {
        const next = new Array(out.length + 1).fill(0);
        for (let i = 0; i < out.length; i++) {
            next[i + 1] += out[i] / s;
            next[i] -= (m * out[i]) / s;
        }
        next[0] += c[j];
        out = next;
    }
    return out;
}

export function polyFit(xs, ys, degree) {
    const n = xs.length;
    if (n <= degree) throw new Error(`Need at least ${degree + 1} points`);
    const m = mean(xs);
    const s = Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / n);
    if (s === 0) throw new Error('X has zero variance');

    const u = xs.map(x => (x - m) / s);
    const d = degree + 1;
    const powerSums = Array.from({ length: 2 * degree + 1 }, (_, k) => u.reduce((a, ui) => a + Math.pow(ui, k), 0));
    const A = Array.from({ length: d }, (_, i) => Array.from({ length: d }, (_, j) => powerSums[i + j]));
    const b = Array.from({ length: d }, (_, i) => u.reduce((a, ui, t) => a + ys[t] * Math.pow(ui, i), 0));

    const c = solveLinearSystem(A, b);
    const coeffs = composeAffine(c, m, s);
    const predict = x => {
        const ux = (x - m) / s;
        return c.reduceRight((acc, ck) => acc * ux + ck, 0);
    };

    const fitted = xs.map(predict);
    const residuals = ys.map((y, i) => y - fitted[i]);
    const my = mean(ys);
    const ssRes = residuals.reduce((a, e) => a + e * e, 0);
    const ssTot = ys.reduce((a, y) => a + (y - my) ** 2, 0);
    const r2 = ssTot === 0 ? NaN : 1 - ssRes / ssTot;
    const adjR2 = n - degree - 1 > 0 ? 1 - (1 - r2) * (n - 1) / (n - degree - 1) : NaN;

    return { degree, coeffs, predict, fitted, residuals, ssRes, ssTot, ssReg: ssTot - ssRes, r2, adjR2, n };
}

export function analyze(xs, ys) {
    const r = pearson(xs, ys);
    const lin = polyFit(xs, ys, 1);
    const quad = polyFit(xs, ys, 2);
    const zPerpSS = polyFit(xs, xs.map(x => x * x), 1).ssRes;
    return {
        r,
        rSquared: r * r,
        lin,
        quad,
        gain: quad.r2 - r * r,
        gainFormula: (quad.coeffs[2] ** 2) * zPerpSS / quad.ssTot,
        zPerpSS
    };
}

function randn() {
    return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
}

export function parabolaSample(n, center, sigma) {
    const xs = Array.from({ length: n }, () => center + (Math.random() * 2 - 1) * 10);
    const ys = xs.map(x => x * x + sigma * randn());
    return { xs, ys };
}

export function sweep(values, sampler, m = 200) {
    return values.map(value => {
        let sumR2 = 0, sumLin = 0, sumQuad = 0, maxDiff = 0;
        for (let i = 0; i < m; i++) {
            const { xs, ys } = sampler(value);
            const r = pearson(xs, ys);
            const lin = polyFit(xs, ys, 1);
            const quad = polyFit(xs, ys, 2);
            sumR2 += r * r;
            sumLin += lin.r2;
            sumQuad += quad.r2;
            maxDiff = Math.max(maxDiff, Math.abs(lin.r2 - r * r));
        }
        return { value, r2: sumR2 / m, r2Lin: sumLin / m, r2Quad: sumQuad / m, maxDiff };
    });
}