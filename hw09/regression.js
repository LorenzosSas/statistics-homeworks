export function mean(values) {
    return values.reduce((a, b) => a + b, 0) / values.length;
}

export function variance(values) {
    const m = mean(values);
    return values.reduce((acc, x) => acc + Math.pow(x - m, 2), 0) / values.length;
}

export function stdDev(values) {
    return Math.sqrt(variance(values));
}

export function covariance(xs, ys) {
    const mx = mean(xs);
    const my = mean(ys);
    return xs.reduce((acc, x, i) => acc + (x - mx) * (ys[i] - my), 0) / xs.length;
}

export function pearsonR(xs, ys) {
    const cov = covariance(xs, ys);
    const sx = stdDev(xs);
    const sy = stdDev(ys);
    if (sx === 0 || sy === 0) return 0;
    return cov / (sx * sy);
}

export function regressionYonX(xs, ys) {
    const cov = covariance(xs, ys);
    const varX = variance(xs);
    if (varX === 0) throw new Error('Variance of X is 0 - regression undefined');
    const b = cov / varX;
    const a = mean(ys) - b * mean(xs);
    return {a, b, predict: x => a + b * x};
}

export function regressionXonY(xs, ys) {
    const cov = covariance(xs, ys);
    const varY = variance(ys);
    if (varY === 0) throw new Error('Variance of Y is 0 - regression undefined');
    const d = cov / varY;
    const c = mean(xs) - d * mean(ys);
    return {
        c, d,
        predictX: y => c + d * y,
        predictY: x => d !== 0 ? (x - c) / d : null
    };
}

export function verifyGeometricMean(xs, ys) {
    const r = pearsonR(xs, ys);
    const {b} = regressionYonX(xs, ys);
    const {d} = regressionXonY(xs, ys);

    const geometricMean = Math.sign(b) * Math.sqrt(Math.abs(b * d));

    return {
        r,
        b,
        d,
        geometricMean,
        error: Math.abs(r - geometricMean),
        verified: Math.abs(r - geometricMean) < 1e-10
    };
}

export function rSquared(xs, ys) {
    const r = pearsonR(xs, ys);
    return r * r;
}

export function residuals(xs, ys) {
    const {predict} = regressionYonX(xs, ys);
    return ys.map((y, i) => y - predict(xs[i]));
}

export function fullRegressionStats(xs, ys) {
    const mx = mean(xs);
    const my = mean(ys);
    const sx = stdDev(xs);
    const sy = stdDev(ys);
    const cov = covariance(xs, ys);
    const r = pearsonR(xs, ys);
    const r2 = rSquared(xs, ys);
    const regYX = regressionYonX(xs, ys);
    const regXY = regressionXonY(xs, ys);
    const verify = verifyGeometricMean(xs, ys);
    const res = residuals(xs, ys);
    const ssRes = res.reduce((acc, r) => acc + r * r, 0);
    const ssTot = ys.reduce((acc, y) => acc + Math.pow(y - my, 2), 0);

    return {
        n: xs.length,
        meanX: mx, meanY: my,
        stdX: sx, stdY: sy,
        covariance: cov,
        r, r2,
        regressionYonX: regYX,
        regressionXonY: regXY,
        verify,
        ssResiduals: ssRes,
        ssTotal: ssTot
    };
}