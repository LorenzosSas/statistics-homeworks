import { mulberry32, gaussianFrom, scaledPoisson, makeShocks, gbmPath, ouPath, gbmMean, gbmVar, gbmMedian, gbmLogParams, ouMean, ouVar, ouStationaryVar, ouHalfLife, normalPDF, normalCDF, lognormalPDF, lognormalCDF, ksStatistic, ksCritical, welford, median, terminal, ensembleStats, calibrateGBM, calibrateOU } from "./simulation.js";
import { COLORS, drawPaths, drawOverlay, drawVariance, drawHistogramVsPdf } from "./charts.js";

const $ = id => document.getElementById(id);
const SHOWN_PATHS = 30;

function drawBridge() {
    const lambda = parseFloat($('bridge-lambda').value);
    if (isNaN(lambda) || lambda < 1 || lambda > 2000) {
        $('bridge-error').textContent = 'λ must be in [1, 2000].';
        return;
    }
    $('bridge-error').textContent = '';

    const steps = 400;
    const times = Array.from({ length: steps + 1 }, (_, j) => j / steps);
    const paths = Array.from({ length: 4 }, () => scaledPoisson(lambda, 1, steps));

    drawPaths('canvas-bridge', times, paths, {
        title: `W_λ(t) = (N(t) - λt)/√λ, λ = ${lambda}`,
        yTitle: 'W_λ(t)',
        color: COLORS.bridge,
        theory: [
            { label: '+2√t', data: times.map(t => 2 * Math.sqrt(t)), dash: [5, 5], color: COLORS.band },
            { label: '-2√t', data: times.map(t => -2 * Math.sqrt(t)), dash: [5, 5], color: COLORS.band }
        ]
    });

    $('bridge-output').innerHTML = `
        <p>Jump size: 1/√λ = <strong>${(1 / Math.sqrt(lambda)).toFixed(4)}</strong>.
           Var(W_λ(1)) = λ/λ = <strong>1</strong> for every λ: what changes with λ is the shape of the law
           (its skewness is 1/√λ = ${(1 / Math.sqrt(lambda)).toFixed(4)}), which tends to the Gaussian one.</p>
    `;
}

function readParams() {
    return {
        seed: parseInt($('seed-input').value),
        T: parseFloat($('t-input').value),
        n: parseInt($('steps-input').value),
        m: parseInt($('m-input').value),
        scheme: $('scheme-select').value,
        s0: parseFloat($('s0-input').value),
        mu: parseFloat($('mu-input').value),
        sg: parseFloat($('sigma-g-input').value),
        x0: parseFloat($('x0-input').value),
        mOU: parseFloat($('m-ou-input').value),
        theta: parseFloat($('theta-input').value),
        so: parseFloat($('sigma-o-input').value)
    };
}

function validate(p) {
    if (!Number.isInteger(p.seed) || p.seed < 0) return 'seed must be a non-negative integer.';
    if (isNaN(p.T) || p.T <= 0 || p.T > 100) return 'T must be in (0, 100].';
    if (!Number.isInteger(p.n) || p.n < 10 || p.n > 2000) return 'steps must be an integer in [10, 2000].';
    if (!Number.isInteger(p.m) || p.m < 50 || p.m > 2000) return 'paths must be an integer in [50, 2000].';
    if (isNaN(p.s0) || p.s0 <= 0) return 'S₀ must be > 0.';
    if (isNaN(p.mu) || Math.abs(p.mu) > 2) return 'μ must be in [-2, 2].';
    if (isNaN(p.sg) || p.sg <= 0 || p.sg > 2) return 'σ (GBM) must be in (0, 2].';
    if (isNaN(p.x0) || isNaN(p.mOU)) return 'X₀ and m must be numbers.';
    if (isNaN(p.theta) || p.theta <= 0 || p.theta > 20) return 'θ must be in (0, 20].';
    if (isNaN(p.so) || p.so <= 0 || p.so > 100) return 'σ (OU) must be in (0, 100].';
    return null;
}

function run() {
    const p = readParams();
    const error = validate(p);
    if (error) { $('error-output').textContent = error; return; }
    $('error-output').textContent = '';

    const dt = p.T / p.n;
    const times = Array.from({ length: p.n + 1 }, (_, k) => k * dt);
    const randn = gaussianFrom(mulberry32(p.seed));

    const shocks = makeShocks(p.m, p.n, randn);
    const gbm = shocks.map(z => gbmPath(p.s0, p.mu, p.sg, dt, z, p.scheme));
    const ou = shocks.map(z => ouPath(p.x0, p.mOU, p.theta, p.so, dt, z, p.scheme));

    const sigmaInf = Math.sqrt(ouStationaryVar(p.so, p.theta));

    drawPaths('canvas-gbm', times, gbm.slice(0, SHOWN_PATHS), {
        title: 'Geometric Brownian motion',
        yTitle: 'S_t',
        color: COLORS.gbm,
        logScale: $('log-check').checked,
        theory: [
            { label: 'E[S_t] = S₀e^{μt}', data: times.map(t => gbmMean(p.s0, p.mu, t)), dash: [6, 4] },
            { label: 'median S₀e^{(μ−σ²/2)t}', data: times.map(t => gbmMedian(p.s0, p.mu, p.sg, t)), dash: [2, 3], color: COLORS.median }
        ]
    });

    drawPaths('canvas-ou', times, ou.slice(0, SHOWN_PATHS), {
        title: 'Ornstein-Uhlenbeck process',
        yTitle: 'X_t',
        color: COLORS.ou,
        theory: [
            { label: 'E[X_t] = m + (X₀-m)e^{-θt}', data: times.map(t => ouMean(p.x0, p.mOU, p.theta, t)), dash: [6, 4] },
            { label: 'm + 2σ_∞', data: times.map(() => p.mOU + 2 * sigmaInf), dash: [2, 3], color: COLORS.band },
            { label: 'm - 2σ_∞', data: times.map(() => p.mOU - 2 * sigmaInf), dash: [2, 3], color: COLORS.band }
        ]
    });

    drawOverlay('canvas-overlay', times, gbm[0], ou[0]);

    const gStats = ensembleStats(gbm);
    const oStats = ensembleStats(ou);
    drawVariance('canvas-variance', times, {
        gEmp: gStats.variance,
        gTh: times.map(t => gbmVar(p.s0, p.mu, p.sg, t)),
        oEmp: oStats.variance,
        oTh: times.map(t => ouVar(p.so, p.theta, t))
    });

    const sT = terminal(gbm);
    const xT = terminal(ou);
    const ln = gbmLogParams(p.s0, p.mu, p.sg, p.T);
    const oMean = ouMean(p.x0, p.mOU, p.theta, p.T);
    const oSd = Math.sqrt(ouVar(p.so, p.theta, p.T));

    drawHistogramVsPdf('canvas-hist-gbm', sT, x => lognormalPDF(x, ln.mean, ln.sd), {
        title: `S_T vs LogNormal (T = ${p.T})`, label: 'Empirical S_T', pdfLabel: 'LogNormal pdf', xTitle: 'S_T'
    });
    drawHistogramVsPdf('canvas-hist-ou', xT, x => normalPDF(x, oMean, oSd), {
        title: `X_T vs Normal (T = ${p.T})`, label: 'Empirical X_T', pdfLabel: 'Normal pdf', xTitle: 'X_T'
    });

    renderStats(p, sT, xT, ln, oMean, oSd, sigmaInf);
    renderCalibration(p, dt, gbm, ou);
}

const f4 = v => v.toFixed(4);
const verdict = (d, n) => d < ksCritical(n)
    ? 'consistent with the theoretical law'
    : 'rejected at 5% (expected ~5% of the time by chance; with the Euler scheme it reflects the discretization error)';

function renderStats(p, sT, xT, ln, oMean, oSd, sigmaInf) {
    const g = welford(sT);
    const o = welford(xT);
    const dG = ksStatistic(sT, x => lognormalCDF(x, ln.mean, ln.sd));
    const dO = ksStatistic(xT, x => normalCDF(x, oMean, oSd));
    const below = sT.filter(s => s < p.s0).length / sT.length;

    $('stats-output').innerHTML = `
        <div class="chart-grid">
            <div class="stat-block">
                <h3>GBM at T = ${p.T}</h3>
                <p>E[S_T]: <strong>${f4(g.mean)}</strong> (theory S₀e^{μT} = ${f4(gbmMean(p.s0, p.mu, p.T))})</p>
                <p>Var(S_T): <strong>${f4(g.variance)}</strong> (theory ${f4(gbmVar(p.s0, p.mu, p.sg, p.T))})</p>
                <p>Median: <strong>${f4(median(sT))}</strong> (theory S₀e^{(μ−σ²/2)T} = ${f4(gbmMedian(p.s0, p.mu, p.sg, p.T))})</p>
                <p>Paths ending below S₀: <strong>${(below * 100).toFixed(1)}%</strong></p>
                <p>KS distance to LogNormal: <strong>${f4(dG)}</strong>, critical ${f4(ksCritical(sT.length))}: ${verdict(dG, sT.length)}</p>
            </div>
            <div class="stat-block">
                <h3>OU at T = ${p.T}</h3>
                <p>E[X_T]: <strong>${f4(o.mean)}</strong> (theory ${f4(oMean)})</p>
                <p>Var(X_T): <strong>${f4(o.variance)}</strong> (theory ${f4(oSd * oSd)})</p>
                <p>Stationary variance σ²/(2θ): <strong>${f4(sigmaInf * sigmaInf)}</strong> (σ_∞ = ${f4(sigmaInf)})</p>
                <p>Half-life ln2/θ: <strong>${f4(ouHalfLife(p.theta))}</strong> (T is ${(p.T / ouHalfLife(p.theta)).toFixed(1)} half-lives)</p>
                <p>KS distance to Normal: <strong>${f4(dO)}</strong>, critical ${f4(ksCritical(xT.length))}: ${verdict(dO, xT.length)}</p>
            </div>
        </div>
    `;
}

function renderCalibration(p, dt, gbm, ou) {
    const est = { mu: [], sg: [], theta: [], m: [], so: [] };
    let rejected = 0;

    gbm.forEach(path => {
        const c = calibrateGBM(path, dt);
        if (c) { est.mu.push(c.mu); est.sg.push(c.sigma); }
    });
    ou.forEach(path => {
        const c = calibrateOU(path, dt);
        if (c) { est.theta.push(c.theta); est.m.push(c.m); est.so.push(c.sigma); }
        else rejected++;
    });

    const row = (label, truth, arr, asymptotic) => {
        if (arr.length < 2) return `<tr><td>${label}</td><td>${f4(truth)}</td><td colspan="3">n/a</td></tr>`;
        const w = welford(arr);
        return `<tr><td>${label}</td><td>${f4(truth)}</td><td>${f4(w.mean)}</td><td>${f4(Math.sqrt(w.variance))}</td><td>${f4(asymptotic)}</td></tr>`;
    };

    $('calibration-output').innerHTML = `
        <table>
            <thead>
                <tr><th>Parameter</th><th>True value</th><th>Mean estimate</th><th>Std. dev. of estimate</th><th>Asymptotic std. dev.</th></tr>
            </thead>
            <tbody>
                ${row('GBM μ (log-returns, Welford)', p.mu, est.mu, p.sg / Math.sqrt(p.T))}
                ${row('GBM σ', p.sg, est.sg, p.sg / Math.sqrt(2 * p.n))}
                ${row('OU θ (AR(1) regression)', p.theta, est.theta, Math.sqrt(2 * p.theta / p.T))}
                ${row('OU m', p.mOU, est.m, p.so / (p.theta * Math.sqrt(p.T)))}
                ${row('OU σ', p.so, est.so, p.so / Math.sqrt(2 * p.n))}
            </tbody>
        </table>
        <p class="source">One estimate per simulated path (${p.m} paths). OU paths with slope b̂ outside (0, 1),
        where θ̂ is undefined: <strong>${rejected}</strong> (excluded). The asymptotic standard deviations hold for large T
        and small Δ, and are the reference for the last column.</p>
    `;
}

$('simulate-btn').addEventListener('click', run);
$('log-check').addEventListener('change', run);
$('scheme-select').addEventListener('change', run);
$('bridge-btn').addEventListener('click', drawBridge);

$('bridge-lambda').value = 50;
$('seed-input').value = 42;
$('t-input').value = 5;
$('steps-input').value = 500;
$('m-input').value = 1000;
$('s0-input').value = 100;
$('mu-input').value = 0.05;
$('sigma-g-input').value = 0.2;
$('x0-input').value = 130;
$('m-ou-input').value = 100;
$('theta-input').value = 1;
$('sigma-o-input').value = 15;

drawBridge();
run();