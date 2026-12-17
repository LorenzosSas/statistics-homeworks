import { mulberry32, multinomialSample, binomialPMF, poissonPMF, tvBinomialPoisson, tvMultinomialPoisson2, leCamBound, multinomialCorrelation, mean, variance, sampleCorrelation, markovBound, chebyshevBound, DISTRIBUTIONS, chebyshevTail, sortedCopy, empiricalGE, empiricalChebyshevTail, twoPointLaw, threePointLaw, lawMean, lawVariance, lawProb } from "./probability.js";
import { COLORS, drawPmfComparison, drawXY } from "./charts.js";

const $ = id => document.getElementById(id);
const f4 = v => v.toFixed(4);
const sci = v => v.toExponential(2);
const NS = [5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000];

function validateLimit(l1, l2, n, m, seed) {
    if (isNaN(l1) || l1 <= 0 || l1 > 20) return 'λ₁ must be in (0, 20].';
    if (isNaN(l2) || l2 <= 0 || l2 > 20) return 'λ₂ must be in (0, 20].';
    if (l1 + l2 > 40) return 'λ₁ + λ₂ must be ≤ 40.';
    if (!Number.isInteger(n) || n < Math.ceil(l1 + l2) + 1 || n > 100000) return `n must be an integer in [${Math.ceil(l1 + l2) + 1}, 100000].`;
    if (!Number.isInteger(m) || m < 1000 || m > 200000) return 'samples must be an integer in [1000, 200000].';
    if (!Number.isInteger(seed) || seed < 0) return 'seed must be a non-negative integer.';
    return null;
}

function runLimit() {
    const l1 = parseFloat($('l1-input').value);
    const l2 = parseFloat($('l2-input').value);
    const n = parseInt($('n-input').value);
    const m = parseInt($('m-input').value);
    const seed = parseInt($('seed-input').value);

    const error = validateLimit(l1, l2, n, m, seed);
    if (error) { $('limit-error').textContent = error; return; }
    $('limit-error').textContent = '';

    const rng = mulberry32(seed);

    const probs = [l1 / n, l2 / n, 1 - (l1 + l2) / n];
    const x1 = [], x2 = [];
    for (let i = 0; i < m; i++) {
        const c = multinomialSample(n, probs, rng);
        x1.push(c[0]);
        x2.push(c[1]);
    }

    const J = Math.min(n, Math.ceil(l1 + 6 * Math.sqrt(l1) + 5));
    const labels = Array.from({ length: J + 1 }, (_, j) => j);
    const freq = new Array(J + 1).fill(0);
    x1.forEach(v => { if (v <= J) freq[v] += 1 / m; });
    drawPmfComparison(
        'canvas-pmf', labels, freq,
        labels.map(j => binomialPMF(j, n, l1 / n)),
        labels.map(j => poissonPMF(j, l1)),
        `X₁ for n = ${n}, λ₁ = ${l1}`
    );

    const ns = NS.filter(v => v > l1 + l2);
    const tvMarginal = ns.map(v => tvBinomialPoisson(v, l1));
    const tvJoint = ns.map(v => tvMultinomialPoisson2(v, l1, l2));
    const xy = arr => ns.map((v, i) => ({ x: v, y: arr[i] }));

    drawXY('canvas-tv', [
        { label: 'TV, X₁: Binomial vs Poisson', points: xy(tvMarginal), color: COLORS.binomial, radius: 3 },
        { label: 'TV, (X₁, X₂): Multinomial vs Poisson²', points: xy(tvJoint), color: COLORS.joint, radius: 3 },
        { label: 'Le Cam bound λ₁²/n', points: xy(ns.map(v => leCamBound(v, l1))), color: COLORS.bound, dash: [6, 4] }
    ], { title: 'Total variation distance to the Poisson limit', xTitle: 'n', yTitle: 'd_TV', xLog: true, yLog: true });

    const mc = Math.min(m, 20000);
    const corrEmp = ns.map(v => {
        const pr = [l1 / v, l2 / v, 1 - (l1 + l2) / v];
        const a = [], b = [];
        for (let i = 0; i < mc; i++) {
            const c = multinomialSample(v, pr, rng);
            a.push(c[0]);
            b.push(c[1]);
        }
        return sampleCorrelation(a, b);
    });
    const corrTh = ns.map(v => multinomialCorrelation(v, l1, l2));

    drawXY('canvas-corr', [
        { label: 'ρ(X₁, X₂) theory', points: xy(corrTh), color: COLORS.poisson },
        { label: 'ρ(X₁, X₂) simulated', points: xy(corrEmp), color: COLORS.empirical, line: false, radius: 4 }
    ], { title: 'The negative dependence of the multinomial vanishes', xTitle: 'n', yTitle: 'correlation', xLog: true });

    renderLimitStats(l1, l2, n, x1, x2, ns, tvMarginal, tvJoint, corrTh, corrEmp);
}

function renderLimitStats(l1, l2, n, x1, x2, ns, tvMarginal, tvJoint, corrTh, corrEmp) {
    const mx = mean(x1), vx = variance(x1);
    const r = sampleCorrelation(x1, x2);
    const cov = r * Math.sqrt(vx * variance(x2));

    const rows = ns.map((v, i) => `
        <tr>
            <td>${v}</td>
            <td>${sci(tvMarginal[i])}</td>
            <td>${sci(leCamBound(v, l1))}</td>
            <td>${sci(tvJoint[i])}</td>
            <td>${f4(corrTh[i])}</td>
            <td>${f4(corrEmp[i])}</td>
        </tr>`).join('');

    $('limit-output').innerHTML = `
        <div class="chart-grid">
            <div class="stat-block">
                <h3>X₁ at n = ${n}</h3>
                <p>Mean: <strong>${f4(mx)}</strong> (theory λ₁ = ${f4(l1)})</p>
                <p>Variance: <strong>${f4(vx)}</strong> (Binomial: λ₁(1 − λ₁/n) = ${f4(l1 * (1 - l1 / n))}; Poisson: ${f4(l1)})</p>
                <p>Dispersion index Var/Mean: <strong>${f4(vx / mx)}</strong> (Binomial: 1 − λ₁/n = ${f4(1 - l1 / n)} → 1)</p>
                <p>Exact TV to Poisson(λ₁): <strong>${sci(tvBinomialPoisson(n, l1))}</strong> ≤ Le Cam λ₁²/n = ${sci(leCamBound(n, l1))}</p>
            </div>
            <div class="stat-block">
                <h3>Dependence of (X₁, X₂) at n = ${n}</h3>
                <p>Cov(X₁, X₂): <strong>${f4(cov)}</strong> (theory −λ₁λ₂/n = ${f4(-l1 * l2 / n)})</p>
                <p>Correlation: <strong>${f4(r)}</strong> (theory ${f4(multinomialCorrelation(n, l1, l2))})</p>
                <p>Exact TV of the pair to Poisson(λ₁) ⊗ Poisson(λ₂): <strong>${sci(tvMultinomialPoisson2(n, l1, l2))}</strong></p>
            </div>
        </div>
        <table>
            <thead>
                <tr><th>n</th><th>TV of X₁</th><th>Le Cam λ₁²/n</th><th>TV of (X₁, X₂)</th><th>ρ theory</th><th>ρ simulated</th></tr>
            </thead>
            <tbody>${rows}</tbody>
        </table>
    `;
}

const distSelect = $('dist-select');
Object.entries(DISTRIBUTIONS).forEach(([key, d]) => {
    const option = document.createElement('option');
    option.value = key;
    option.textContent = d.name;
    distSelect.appendChild(option);
});

function runInequalities() {
    const d = DISTRIBUTIONS[distSelect.value];
    const m = parseInt($('m2-input').value);
    const seed = parseInt($('seed2-input').value);
    const k0 = parseFloat($('k0-input').value);

    if (!Number.isInteger(m) || m < 1000 || m > 200000) { $('ineq-error').textContent = 'samples must be an integer in [1000, 200000].'; return; }
    if (!Number.isInteger(seed) || seed < 0) { $('ineq-error').textContent = 'seed must be a non-negative integer.'; return; }
    if (isNaN(k0) || k0 < 1 || k0 > 20) { $('ineq-error').textContent = 'k must be in [1, 20].'; return; }
    $('ineq-error').textContent = '';

    const rng = mulberry32(seed);
    const xs = Array.from({ length: m }, () => d.sample(rng));
    const sorted = sortedCopy(xs);
    const y = d.markov;
    const ys = y.label === '|X|' ? sortedCopy(xs.map(Math.abs)) : sorted;

    const cs = Array.from({ length: 71 }, (_, i) => 1 + i * 0.1);
    drawXY('canvas-markov', [
        { label: `Exact P(${y.label} ≥ c·E[${y.label}])`, points: cs.map(c => ({ x: c, y: y.ge(c * y.mean) })), color: COLORS.exact },
        { label: 'Empirical', points: cs.map(c => ({ x: c, y: empiricalGE(ys, c * y.mean) })), color: COLORS.empirical, dash: [2, 3] },
        { label: 'Markov bound 1/c', points: cs.map(c => ({ x: c, y: markovBound(y.mean, c * y.mean) })), color: COLORS.bound, dash: [6, 4] }
    ], { title: `Markov for ${d.name}`, xTitle: `c = a / E[${y.label}]`, yTitle: 'probability (log scale)', yLog: true });

    const ks = Array.from({ length: 91 }, (_, i) => 0.5 + i * 0.05);
    drawXY('canvas-chebyshev', [
        { label: 'Exact P(|X − μ| ≥ kσ)', points: ks.map(k => ({ x: k, y: chebyshevTail(d, k) })), color: COLORS.exact },
        { label: 'Empirical', points: ks.map(k => ({ x: k, y: empiricalChebyshevTail(sorted, d.mean, d.sd, k) })), color: COLORS.empirical, dash: [2, 3] },
        { label: 'Chebyshev bound 1/k²', points: ks.map(k => ({ x: k, y: chebyshevBound(k) })), color: COLORS.bound, dash: [6, 4] }
    ], { title: `Chebyshev for ${d.name} (μ = ${d.mean}, σ = ${f4(d.sd)})`, xTitle: 'k', yTitle: 'probability (log scale)', yLog: true });

    renderInequalityStats(d, sorted, ys);
    renderTightness(d, k0);
}

function renderInequalityStats(d, sorted, ys) {
    const y = d.markov;
    const ratio = (bound, exact) => (exact > 0 ? `${(bound / exact).toFixed(1)}×` : '∞');

    const cheb = [1, 2, 3, 4, 5].map(k => {
        const exact = chebyshevTail(d, k);
        return `<tr><td>${k}</td><td>${sci(exact)}</td><td>${sci(empiricalChebyshevTail(sorted, d.mean, d.sd, k))}</td><td>${f4(chebyshevBound(k))}</td><td>${ratio(chebyshevBound(k), exact)}</td></tr>`;
    }).join('');

    const mark = [1.5, 2, 3, 5, 10].map(c => {
        const exact = y.ge(c * y.mean);
        return `<tr><td>${c}</td><td>${sci(exact)}</td><td>${sci(empiricalGE(ys, c * y.mean))}</td><td>${f4(markovBound(y.mean, c * y.mean))}</td><td>${ratio(markovBound(y.mean, c * y.mean), exact)}</td></tr>`;
    }).join('');

    $('ineq-output').innerHTML = `
        <div class="chart-grid">
            <div>
                <h3>Markov: P(${y.label} ≥ c·E[${y.label}]) ≤ 1/c</h3>
                <table>
                    <thead><tr><th>c</th><th>Exact</th><th>Empirical</th><th>Bound</th><th>Bound / exact</th></tr></thead>
                    <tbody>${mark}</tbody>
                </table>
            </div>
            <div>
                <h3>Chebyshev: P(|X − μ| ≥ kσ) ≤ 1/k²</h3>
                <table>
                    <thead><tr><th>k</th><th>Exact</th><th>Empirical</th><th>Bound</th><th>Bound / exact</th></tr></thead>
                    <tbody>${cheb}</tbody>
                </table>
            </div>
        </div>
    `;
}

function renderTightness(d, k0) {
    const y = d.markov;
    const two = twoPointLaw(k0 * y.mean, 1 / k0);
    const three = threePointLaw(d.mean, d.sd, k0);
    const fmt = law => law.values.map((v, i) => `${v.toFixed(3)} (prob. ${f4(law.probs[i])})`).join(', ');

    const pM = lawProb(two, v => v >= k0 * y.mean - 1e-12);
    const pC = lawProb(three, v => Math.abs(v - d.mean) >= k0 * d.sd - 1e-12);

    $('tight-output').innerHTML = `
        <div class="chart-grid">
            <div class="stat-block">
                <h3>Markov, equality case (c = ${k0})</h3>
                <p>Law: ${fmt(two)}</p>
                <p>E[X] = <strong>${f4(lawMean(two))}</strong> (the mean of the selected distribution)</p>
                <p>P(X ≥ ${(k0 * y.mean).toFixed(3)}) = <strong>${f4(pM)}</strong> = E[X]/a = ${f4(markovBound(y.mean, k0 * y.mean))}</p>
            </div>
            <div class="stat-block">
                <h3>Chebyshev, equality case (k = ${k0})</h3>
                <p>Law: ${fmt(three)}</p>
                <p>Mean = <strong>${f4(lawMean(three))}</strong>, variance = <strong>${f4(lawVariance(three))}</strong> (same μ and σ² as ${d.name})</p>
                <p>P(|X − μ| ≥ ${k0}σ) = <strong>${f4(pC)}</strong> = 1/k² = ${f4(chebyshevBound(k0))}</p>
            </div>
        </div>
    `;
}

$('limit-btn').addEventListener('click', runLimit);
$('ineq-btn').addEventListener('click', runInequalities);
distSelect.addEventListener('change', runInequalities);

$('l1-input').value = 3;
$('l2-input').value = 2;
$('n-input').value = 20;
$('m-input').value = 20000;
$('seed-input').value = 42;
$('m2-input').value = 50000;
$('seed2-input').value = 42;
$('k0-input').value = 2;
distSelect.value = 'exponential';

runLimit();
runInequalities();