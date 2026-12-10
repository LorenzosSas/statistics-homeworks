import { empiricalStudy, simulateProcess, expCDF, erlangCDF, ksStatistic, ksCritical, mean, variance, cauchySchwarz, holder, randomVector } from "./simulation.js";
import { drawSamplePaths, drawInterarrivals, drawKthArrival, drawCounts, drawCauchySchwarz } from "./charts.js";

const lambdaInput = document.getElementById('lambda-input');
const tInput = document.getElementById('t-input');
const kInput = document.getElementById('k-input');
const mInput = document.getElementById('m-input');
const simulateBtn = document.getElementById('simulate-btn');
const errorOutput = document.getElementById('error-output');

function validateInputs(lambda, T, k, m) {
    if (isNaN(lambda) || lambda <= 0 || lambda > 20) return 'λ must be in (0, 20].';
    if (isNaN(T) || T <= 0 || T > 100) return 'T must be in (0, 100].';
    if (lambda * T > 200) return 'λ·T must be ≤ 200.';
    if (!Number.isInteger(k) || k < 1 || k > 50) return 'k must be an integer in [1, 50].';
    if (!Number.isInteger(m) || m < 100 || m > 5000) return 'm must be an integer in [100, 5000].';
    return null;
}

simulateBtn.addEventListener('click', () => {
    const lambda = parseFloat(lambdaInput.value);
    const T = parseFloat(tInput.value);
    const k = parseInt(kInput.value);
    const m = parseInt(mInput.value);

    const error = validateInputs(lambda, T, k, m);
    if (error) { errorOutput.textContent = error; return; }
    errorOutput.textContent = '';

    const paths = Array.from({ length: 5 }, () => simulateProcess(lambda, T, 0).arrivals);
    drawSamplePaths('canvas-path', paths, lambda, T);

    const study = empiricalStudy(lambda, T, k, m);
    drawInterarrivals('canvas-inter', study.interarrivals, lambda);
    drawKthArrival('canvas-arrival', study.kthArrivals, k, lambda);
    drawCounts('canvas-count', study.counts, lambda, T);

    renderStats(lambda, T, k, study);
});

function renderStats(lambda, T, k, study) {
    const n1 = study.interarrivals.length;
    const n2 = study.kthArrivals.length;
    const d1 = ksStatistic(study.interarrivals, x => expCDF(x, lambda));
    const d2 = ksStatistic(study.kthArrivals, x => erlangCDF(x, k, lambda));
    const verdict = (d, n) => d < ksCritical(n)
        ? 'consistent with the theoretical law'
        : 'rejected at 5% (this happens ~5% of the time even when the model is true)';

    const mu = lambda * T;
    const mc = mean(study.counts);
    const vc = variance(study.counts);

    document.getElementById('stats-output').innerHTML = `
        <div class="stat-block">
            <h3>Interarrival times (n = ${n1})</h3>
            <p>Mean: <strong>${mean(study.interarrivals).toFixed(4)}</strong> (theory 1/λ = ${(1 / lambda).toFixed(4)})</p>
            <p>Variance: <strong>${variance(study.interarrivals).toFixed(4)}</strong> (theory 1/λ² = ${(1 / lambda ** 2).toFixed(4)})</p>
            <p>KS distance D = <strong>${d1.toFixed(4)}</strong>, critical value ${ksCritical(n1).toFixed(4)}: ${verdict(d1, n1)}</p>
        </div>

        <div class="stat-block">
            <h3>${k}-th arrival time (n = ${n2})</h3>
            <p>Mean: <strong>${mean(study.kthArrivals).toFixed(4)}</strong> (theory k/λ = ${(k / lambda).toFixed(4)})</p>
            <p>Variance: <strong>${variance(study.kthArrivals).toFixed(4)}</strong> (theory k/λ² = ${(k / lambda ** 2).toFixed(4)})</p>
            <p>KS distance D = <strong>${d2.toFixed(4)}</strong>, critical value ${ksCritical(n2).toFixed(4)}: ${verdict(d2, n2)}</p>
        </div>

        <div class="stat-block">
            <h3>Counts N(${T})</h3>
            <p>Mean: <strong>${mc.toFixed(4)}</strong> (theory λT = ${mu.toFixed(4)})</p>
            <p>Variance: <strong>${vc.toFixed(4)}</strong> (theory λT = ${mu.toFixed(4)})</p>
            <p>Dispersion index Var/Mean: <strong>${(vc / mc).toFixed(4)}</strong> (Poisson: 1)</p>
        </div>
    `;
}

const csAngle = document.getElementById('cs-angle');
const csLength = document.getElementById('cs-length');
const csOutput = document.getElementById('cs-output');
const X_FIXED = [3 * Math.cos(Math.PI / 9), 3 * Math.sin(Math.PI / 9)];
function updateCauchySchwarz() {
    const angleDeg = parseFloat(csAngle.value);
    const len = parseFloat(csLength.value);
    const a = angleDeg * Math.PI / 180;
    const y = [len * Math.cos(a), len * Math.sin(a)];
    const r = cauchySchwarz(X_FIXED, y);

    drawCauchySchwarz('canvas-cs', X_FIXED, y);

    csOutput.innerHTML = `
        <p>Angle of y: <strong>${angleDeg}°</strong>, ‖y‖ = <strong>${len.toFixed(1)}</strong></p>
        <p>|x·y| = <strong>${r.lhs.toFixed(4)}</strong></p>
        <p>‖x‖‖y‖ = <strong>${r.rhs.toFixed(4)}</strong></p>
        <p>Ratio |x·y| / (‖x‖‖y‖) = |cos θ| = <strong>${Math.abs(r.cosine).toFixed(4)}</strong></p>
        <p>Inequality holds: <strong>${r.holds ? 'yes' : 'NO'}</strong></p>
    `;
}

csAngle.addEventListener('input', updateCauchySchwarz);
csLength.addEventListener('input', updateCauchySchwarz);

const holderP = document.getElementById('holder-p');
const holderNew = document.getElementById('holder-new');
const holderOutput = document.getElementById('holder-output');
let hx = randomVector(5);
let hy = randomVector(5);

function updateHolder() {
    const p = parseFloat(holderP.value);
    const r = holder(hx, hy, p);
    holderOutput.innerHTML = `
        <p>p = <strong>${r.p.toFixed(1)}</strong>, q = <strong>${r.q.toFixed(3)}</strong> (1/p + 1/q = 1)</p>
        <p>Σ|xᵢyᵢ| = <strong>${r.lhs.toFixed(4)}</strong></p>
        <p>‖x‖ₚ‖y‖_q = <strong>${r.rhs.toFixed(4)}</strong></p>
        <p>Inequality holds: <strong>${r.holds ? 'yes' : 'NO'}</strong></p>
    `;
}

holderP.addEventListener('input', updateHolder);
holderNew.addEventListener('click', () => {
    hx = randomVector(5);
    hy = randomVector(5);
    updateHolder();
});

lambdaInput.value = 2;
tInput.value = 10;
kInput.value = 5;
mInput.value = 1000;
csAngle.value = 40;
csLength.value = 2.5;
holderP.value = 2;
updateCauchySchwarz();
updateHolder();