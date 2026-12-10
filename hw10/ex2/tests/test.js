import { DATASETS } from "../datasets.js";
import { mean, pearson, solveLinearSystem, polyFit, analyze, parabolaSample, sweep } from "../regression.js";

const cols = ds => ({ xs: ds.data.map(p => p.X), ys: ds.data.map(p => p.Y) });

function testsDATASETS() {
    console.log("Tests for DATASETS");

    for (const [key, ds] of Object.entries(DATASETS)) {
        console.assert(typeof ds.name === 'string', `Error: ${key} should have a name`);
        console.assert(typeof ds.variables.X === 'string' && typeof ds.variables.Y === 'string', `Error: ${key} should have variable labels`);
        console.assert(ds.data.length >= 3, `Error: ${key} should have at least 3 points`);
        console.assert(ds.data.every(p => isFinite(p.X) && isFinite(p.Y)), `Error: ${key} should have finite values`);
    }

    for (const key of ['linear', 'parabolic', 'cubic', 'noisy_parabola']) {
        console.assert(DATASETS[key] !== undefined, `Error: dataset ${key} should exist`);
    }

    console.log("\nDATASETS tests passed.\n");
}

function testsSolveLinearSystem() {
    console.log("Tests for solveLinearSystem()");

    const x = solveLinearSystem([[2, 1], [1, 3]], [5, 10]);
    console.assert(Math.abs(x[0] - 1) < 1e-12 && Math.abs(x[1] - 3) < 1e-12, `Error: solution should be [1, 3], got ${x}`);

    const pivot = solveLinearSystem([[0, 1], [1, 0]], [2, 3]);
    console.assert(Math.abs(pivot[0] - 3) < 1e-12 && Math.abs(pivot[1] - 2) < 1e-12, "Error: should handle zero pivot");

    let threw = false;
    try { solveLinearSystem([[1, 2], [2, 4]], [1, 2]); } catch (e) { threw = true; }
    console.assert(threw, "Error: singular system should throw");

    console.log("\nsolveLinearSystem() tests passed.\n");
}

function testsPolyFit() {
    console.log("Tests for polyFit()");

    const xs = Array.from({ length: 11 }, (_, i) => i - 5);
    const ys = xs.map(x => 2 - 3 * x + 0.5 * x * x);
    const q = polyFit(xs, ys, 2);
    console.assert(Math.abs(q.coeffs[0] - 2) < 1e-8 && Math.abs(q.coeffs[1] + 3) < 1e-8 && Math.abs(q.coeffs[2] - 0.5) < 1e-8, `Error: should recover exact parabola, got ${q.coeffs}`);
    console.assert(Math.abs(q.r2 - 1) < 1e-10, `Error: exact fit should give R²=1, got ${q.r2}`);

    // large offset in X (numerical stability)
    const hx = Array.from({ length: 20 }, (_, i) => 160 + i * 1.5);
    const hy = hx.map(x => 1 + 0.1 * x + 0.01 * x * x);
    const h = polyFit(hx, hy, 2);
    console.assert(Math.abs(h.coeffs[2] - 0.01) < 1e-8 && Math.abs(h.coeffs[1] - 0.1) < 1e-5, `Error: should be stable with large X offset, got ${h.coeffs}`);

    const { xs: x2, ys: y2 } = cols(DATASETS.height_weight);
    const fit = polyFit(x2, y2, 2);
    const sumE = fit.residuals.reduce((a, e) => a + e, 0);
    const sumEX = fit.residuals.reduce((a, e, i) => a + e * (x2[i] - mean(x2)), 0);
    console.assert(Math.abs(sumE) < 1e-6, `Error: residuals should sum to 0, got ${sumE}`);
    console.assert(Math.abs(sumEX) < 1e-5, `Error: residuals should be orthogonal to X, got ${sumEX}`);
    console.assert(Math.abs(fit.ssTot - fit.ssReg - fit.ssRes) < 1e-9, "Error: SS_tot = SS_reg + SS_res");

    let threw = false;
    try { polyFit([1, 2], [1, 2], 2); } catch (e) { threw = true; }
    console.assert(threw, "Error: too few points should throw");

    threw = false;
    try { polyFit([3, 3, 3, 3], [1, 2, 3, 4], 1); } catch (e) { threw = true; }
    console.assert(threw, "Error: constant X should throw");

    console.log("\npolyFit() tests passed.\n");
}

function testsR2() {
    console.log("Tests for R² properties");

    for (const [key, ds] of Object.entries(DATASETS)) {
        const { xs, ys } = cols(ds);
        const a = analyze(xs, ys);
        console.assert(Math.abs(a.lin.r2 - a.rSquared) < 1e-10, `Error: ${key} linear R² should equal r²`);
        console.assert(a.quad.r2 >= a.lin.r2 - 1e-12, `Error: ${key} parabolic R² should be >= linear R²`);
        console.assert(a.quad.r2 <= 1 + 1e-12, `Error: ${key} R² should be <= 1`);
        console.assert(Math.abs(a.gain - a.gainFormula) < 1e-9, `Error: ${key} R²_quad − r² should equal a₂²·‖z⊥‖²/SS_tot`);
    }

    const { xs, ys } = cols(DATASETS.nonlinear);
    const nl = analyze(xs, ys);
    console.assert(Math.abs(nl.r) < 1e-10, `Error: Y=X² on symmetric X should give r=0, got ${nl.r}`);
    console.assert(Math.abs(nl.quad.r2 - 1) < 1e-10, `Error: parabolic R² should be 1, got ${nl.quad.r2}`);

    const lin = cols(DATASETS.linear);
    const l = analyze(lin.xs, lin.ys);
    console.assert(l.gain < 0.02, `Error: parabola should add little on linear data, got ${l.gain}`);

    const par = cols(DATASETS.parabolic);
    const p = analyze(par.xs, par.ys);
    console.assert(p.rSquared < 0.05 && p.quad.r2 > 0.9, `Error: parabolic data should have r²≈0 and R²≈1, got ${p.rSquared}, ${p.quad.r2}`);

    const noisy = cols(DATASETS.noisy_parabola);
    const n = analyze(noisy.xs, noisy.ys);
    console.assert(n.quad.r2 < p.quad.r2, "Error: more noise should lower R²");

    console.assert(Math.abs(pearson([1, 2, 3], [2, 4, 6]) - 1) < 1e-12, "Error: perfect positive correlation");
    console.assert(Number.isNaN(pearson([1, 1, 1], [1, 2, 3])), "Error: constant X should give NaN");

    console.log("\nR² properties tests passed.\n");
}

function testsSweep() {
    console.log("Tests for sweep()");

    const res = sweep([0, 20], s => parabolaSample(30, 0, s), 50);
    console.assert(res.length === 2, "Error: should have one result per value");
    res.forEach(r => {
        console.assert(r.maxDiff < 1e-9, `Error: linear R² should match r² in every replicate, got ${r.maxDiff}`);
        console.assert(r.r2Quad >= r.r2Lin - 1e-12, "Error: parabolic R² >= linear R²");
    });
    console.assert(res[0].r2Quad > res[1].r2Quad, "Error: R² should decrease with noise");

    const shifted = sweep([0, 20], c => parabolaSample(30, c, 5), 50);
    console.assert(shifted[1].r2 > shifted[0].r2, "Error: r² should grow when X is shifted away from 0");

    console.log("\nsweep() tests passed.\n");
}

function runTests() {
    testsDATASETS();
    testsSolveLinearSystem();
    testsPolyFit();
    testsR2();
    testsSweep();
    console.log("All tests passed.");
}

runTests();