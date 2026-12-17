import { mulberry32, gaussianFrom, poissonArrivals, scaledPoisson, makeShocks, gbmPath, ouPath, gbmMean, gbmVar, gbmMedian, gbmLogParams, ouMean, ouVar, ouStationaryVar, ouHalfLife, normalPDF, normalCDF, lognormalPDF, lognormalCDF, ksStatistic, ksCritical, welford, median, terminal, ensembleStats, linearRegression, calibrateGBM, calibrateOU } from "../simulation.js";

const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
const variance = a => { const m = mean(a); return a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1); };

function integrate(f, a, b, n = 40000) {
    const h = (b - a) / n;
    let s = 0.5 * (f(a) + f(b));
    for (let i = 1; i < n; i++) s += f(a + i * h);
    return s * h;
}

function testsRandom() {
    console.log("Tests for mulberry32() and gaussianFrom()");

    const a = mulberry32(7), b = mulberry32(7);
    const seqA = Array.from({ length: 5 }, a), seqB = Array.from({ length: 5 }, b);
    console.assert(seqA.every((v, i) => v === seqB[i]), "Error: same seed should give the same sequence");
    console.assert(seqA.every(v => v >= 0 && v < 1), "Error: values should be in [0, 1)");

    const randn = gaussianFrom(mulberry32(1));
    const z = Array.from({ length: 20000 }, randn);
    console.assert(Math.abs(mean(z)) < 0.03, `Error: Gaussian mean should be ~0, got ${mean(z)}`);
    console.assert(Math.abs(variance(z) - 1) < 0.05, `Error: Gaussian variance should be ~1, got ${variance(z)}`);

    console.log("\nrandom number tests passed.\n");
}

function testsBridge() {
    console.log("Tests for the Poisson → Brownian bridge");

    const rng = mulberry32(2);
    const arrivals = poissonArrivals(5, 10, rng);
    console.assert(arrivals.every((t, i) => t <= 10 && (i === 0 || t > arrivals[i - 1])), "Error: arrivals should be increasing and <= T");

    const w = scaledPoisson(50, 1, 200, rng);
    console.assert(w.length === 201 && w[0] === 0, "Error: W_λ should start at 0 and have steps+1 points");

    const finals = (lambda, reps) => Array.from({ length: reps }, () => scaledPoisson(lambda, 1, 10, rng)[10]);
    const f50 = finals(50, 4000);
    console.assert(Math.abs(mean(f50)) < 0.08, `Error: E[W_λ(1)] should be ~0, got ${mean(f50)}`);
    console.assert(Math.abs(variance(f50) - 1) < 0.1, `Error: Var(W_λ(1)) should be ~1 for any λ, got ${variance(f50)}`);

    const skew = a => { const m = mean(a), s = Math.sqrt(variance(a)); return mean(a.map(v => ((v - m) / s) ** 3)); };
    const sSmall = skew(finals(2, 4000)), sLarge = skew(finals(200, 4000));
    console.assert(sSmall > sLarge + 0.3, `Error: skewness should vanish as λ grows (${sSmall} vs ${sLarge})`);

    console.log("\nbridge tests passed.\n");
}

function testsGBM() {
    console.log("Tests for gbmPath()");

    const Z0 = new Float64Array(100);
    const flat = gbmPath(100, 0.1, 0, 0.01, Z0);
    console.assert(Math.abs(flat[100] - 100 * Math.exp(0.1)) < 1e-9, "Error: with σ=0 GBM is the deterministic exponential");

    const randn = gaussianFrom(mulberry32(3));
    const Z = makeShocks(20000, 10, randn);
    const paths = Z.map(z => gbmPath(1, 0.1, 0.3, 0.1, z));
    console.assert(paths.every(p => p.every(v => v > 0)), "Error: exact GBM should stay positive");

    const sT = terminal(paths);
    console.assert(Math.abs(mean(sT) - gbmMean(1, 0.1, 1)) < 0.015, `Error: E[S_T] should be S0 e^{μT}, got ${mean(sT)}`);
    console.assert(Math.abs(variance(sT) - gbmVar(1, 0.1, 0.3, 1)) < 0.02, `Error: Var(S_T) mismatch, got ${variance(sT)}`);
    console.assert(Math.abs(median(sT) - gbmMedian(1, 0.1, 0.3, 1)) < 0.015, `Error: median should be S0 e^{(μ−σ²/2)T}, got ${median(sT)}`);
    console.assert(mean(sT) > median(sT), "Error: mean should exceed median for a log-normal");

    const ln = gbmLogParams(1, 0.1, 0.3, 1);
    const logs = sT.map(Math.log);
    console.assert(Math.abs(mean(logs) - ln.mean) < 0.01 && Math.abs(Math.sqrt(variance(logs)) - ln.sd) < 0.01, "Error: log S_T should be normal with the theoretical parameters");

    const fine = 1024, reps = 500;
    let errCoarse = 0, errFine = 0;
    for (let r = 0; r < reps; r++) {
        const zf = Float64Array.from({ length: fine }, () => randn());
        const dtF = 1 / fine;
        const exact = gbmPath(1, 0.1, 0.3, dtF, zf, 'exact')[fine];
        const block = fine / 16;
        const zc = new Float64Array(16);
        for (let j = 0; j < 16; j++) {
            let s = 0;
            for (let k = 0; k < block; k++) s += zf[j * block + k];
            zc[j] = s / Math.sqrt(block);
        }
        errCoarse += Math.abs(gbmPath(1, 0.1, 0.3, 1 / 16, zc, 'euler')[16] - exact);
        errFine += Math.abs(gbmPath(1, 0.1, 0.3, dtF, zf, 'euler')[fine] - exact);
    }
    console.assert(errFine < errCoarse, `Error: Euler error should shrink with the step (${errFine} vs ${errCoarse})`);

    console.log("\ngbmPath() tests passed.\n");
}

function testsOU() {
    console.log("Tests for ouPath()");

    const det = ouPath(2, 0, 1.5, 0, 0.01, new Float64Array(200));
    console.assert(Math.abs(det[200] - ouMean(2, 0, 1.5, 2)) < 1e-12, "Error: with σ=0 OU should relax exponentially to m");

    const randn = gaussianFrom(mulberry32(4));
    const Z = makeShocks(20000, 20, randn);
    const paths = Z.map(z => ouPath(2, 0, 1.5, 0.8, 0.1, z));
    const xT = terminal(paths);
    console.assert(Math.abs(mean(xT) - ouMean(2, 0, 1.5, 2)) < 0.02, `Error: E[X_T] mismatch, got ${mean(xT)}`);
    console.assert(Math.abs(variance(xT) - ouVar(0.8, 1.5, 2)) < 0.015, `Error: Var(X_T) mismatch, got ${variance(xT)}`);

    const sd = Math.sqrt(ouVar(0.8, 1.5, 2));
    const d = ksStatistic(xT.slice(0, 5000), x => normalCDF(x, ouMean(2, 0, 1.5, 2), sd));
    console.assert(d < 1.5 * ksCritical(5000), `Error: X_T should be normal, KS D = ${d}`);

    console.assert(Math.abs(ouVar(0.8, 1.5, 100) - ouStationaryVar(0.8, 1.5)) < 1e-12, "Error: variance should converge to σ²/(2θ)");
    console.assert(Math.abs(ouStationaryVar(0.8, 1.5) - 0.64 / 3) < 1e-12, "Error: stationary variance = σ²/(2θ)");
    console.assert(Math.abs(ouHalfLife(Math.LN2) - 1) < 1e-12, "Error: half-life = ln2/θ");
    console.assert(ouVar(0.8, 1.5, 0) === 0, "Error: Var(X_0) should be 0");

    const diff = n => {
        let s = 0;
        for (let r = 0; r < 300; r++) {
            const z = Float64Array.from({ length: n }, () => randn());
            s += Math.abs(ouPath(2, 0, 1.5, 0.8, 2 / n, z, 'exact')[n] - ouPath(2, 0, 1.5, 0.8, 2 / n, z, 'euler')[n]);
        }
        return s / 300;
    };
    console.assert(diff(1024) < diff(16), "Error: Euler should approach the exact scheme as the step shrinks");

    console.log("\nouPath() tests passed.\n");
}

function testsDistributions() {
    console.log("Tests for normal / log-normal distributions");

    console.assert(Math.abs(normalCDF(0) - 0.5) < 1e-8, "Error: Φ(0) should be 0.5");
    console.assert(Math.abs(normalCDF(1.96) - 0.9750021) < 1e-6, `Error: Φ(1.96) should be ~0.975, got ${normalCDF(1.96)}`);
    console.assert(Math.abs(normalCDF(-1.3) + normalCDF(1.3) - 1) < 1e-8, "Error: Φ should be symmetric");
    console.assert(Math.abs(normalCDF(5, 3, 2) - normalCDF(1)) < 1e-12, "Error: Φ should standardize");
    console.assert(Math.abs(integrate(x => normalPDF(x, 1, 2), -20, 22) - 1) < 1e-6, "Error: normal pdf should integrate to 1");
    console.assert(Math.abs(integrate(x => lognormalPDF(x, 0.2, 0.4), 1e-9, 40) - 1) < 1e-4, "Error: log-normal pdf should integrate to 1");
    console.assert(lognormalCDF(-1, 0, 1) === 0 && lognormalPDF(0, 0, 1) === 0, "Error: log-normal has no mass on x <= 0");
    console.assert(Math.abs(lognormalCDF(Math.exp(0.2), 0.2, 0.4) - 0.5) < 1e-8, "Error: median of the log-normal is e^mu");

    console.log("\ndistribution tests passed.\n");
}

function testsStatistics() {
    console.log("Tests for welford(), median(), ensembleStats(), linearRegression()");

    const data = [2, 4, 4, 4, 5, 5, 7, 9];
    const w = welford(data);
    console.assert(Math.abs(w.mean - mean(data)) < 1e-12 && Math.abs(w.variance - variance(data)) < 1e-12, "Error: Welford should match the two-pass formulas");
    console.assert(Number.isNaN(welford([3]).variance), "Error: variance of one point is undefined");

    console.assert(median([3, 1, 2]) === 2 && median([4, 1, 2, 3]) === 2.5, "Error: median");

    const e = ensembleStats([Float64Array.from([0, 1, 2]), Float64Array.from([0, 3, 6])]);
    console.assert(e.mean[1] === 2 && e.mean[2] === 4, "Error: ensemble mean");
    console.assert(Math.abs(e.variance[1] - 2) < 1e-12 && Math.abs(e.variance[2] - 8) < 1e-12, "Error: ensemble variance");

    const reg = linearRegression([1, 2, 3, 4], [3, 5, 7, 9]);
    console.assert(Math.abs(reg.slope - 2) < 1e-12 && Math.abs(reg.intercept - 1) < 1e-12 && Math.abs(reg.residualVariance) < 1e-12, "Error: exact line should be recovered");

    console.log("\nstatistics tests passed.\n");
}

function testsCalibration() {
    console.log("Tests for calibrateGBM() and calibrateOU()");

    const randn = gaussianFrom(mulberry32(5));

    const n = 20000, T = 20, dt = T / n;
    const zg = Float64Array.from({ length: n }, () => randn());
    const g = calibrateGBM(gbmPath(1, 0.1, 0.3, dt, zg), dt);
    console.assert(Math.abs(g.sigma - 0.3) < 0.01, `Error: σ̂ should be ~0.3, got ${g.sigma}`);
    console.assert(Math.abs(g.mu - 0.1) < 0.3, `Error: μ̂ should be within a few σ/√T of 0.1, got ${g.mu}`);

    const n2 = 50000, T2 = 500, dt2 = T2 / n2;
    const zo = Float64Array.from({ length: n2 }, () => randn());
    const o = calibrateOU(ouPath(1, 1, 2, 0.5, dt2, zo), dt2);
    console.assert(Math.abs(o.theta - 2) < 0.4, `Error: θ̂ should be ~2, got ${o.theta}`);
    console.assert(Math.abs(o.m - 1) < 0.1, `Error: m̂ should be ~1, got ${o.m}`);
    console.assert(Math.abs(o.sigma - 0.5) < 0.02, `Error: σ̂ should be ~0.5, got ${o.sigma}`);

    console.assert(calibrateGBM(Float64Array.from([1, -1, 2]), 0.1) === null, "Error: non-positive path cannot be calibrated as GBM");
    console.assert(calibrateOU(Float64Array.from([0, 1, 2, 3, 4, 5]), 0.1) === null, "Error: a trending path has b >= 1: no mean reversion");

    console.log("\ncalibration tests passed.\n");
}

function runTests() {
    testsRandom();
    testsBridge();
    testsGBM();
    testsOU();
    testsDistributions();
    testsStatistics();
    testsCalibration();
    console.log("All tests passed.");
}

runTests();