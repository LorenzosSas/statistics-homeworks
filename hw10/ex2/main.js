import { DATASETS, GROUPS } from "./datasets.js";
import { analyze, sweep, parabolaSample } from "./regression.js";
import { drawFit, drawResiduals, drawR2Comparison, drawSweep } from "./charts.js";

const select = document.getElementById('dataset-select');
const descriptionBox = document.getElementById('dataset-description');

for (const [label, keys] of Object.entries(GROUPS)) {
    const group = document.createElement('optgroup');
    group.label = label;
    keys.forEach(key => {
        const option = document.createElement('option');
        option.value = key;
        option.textContent = DATASETS[key].name;
        group.appendChild(option);
    });
    select.appendChild(group);
}

const f4 = v => v.toFixed(4);

function fmtPoly(c) {
    const term = (a, i) => `${Math.abs(a).toFixed(4)}${['', '·x', '·x²'][i] ?? `·x^${i}`}`;
    const rest = c.slice(1).map((a, i) => ` ${a < 0 ? '−' : '+'} ${term(a, i + 1)}`).join('');
    return `ŷ = ${c[0] < 0 ? '−' : ''}${term(c[0], 0)}${rest}`;
}

function diagnose(a) {
    if (a.rSquared < 0.1 && a.quad.r2 > 0.8) {
        return `Key case: the linear correlation is almost zero (r² = ${f4(a.rSquared)}) but the parabola explains ${(a.quad.r2 * 100).toFixed(1)}% of the variance. r misses the relationship, R² does not.`;
    }
    if (a.gain < 0.01) {
        return `The parabola adds almost nothing (a₂ ≈ 0): R² ≈ r². The data are either essentially linear or, if r² is low, simply noisy.`;
    }
    return `The quadratic term improves the fit: R² grows by ${f4(a.gain)} with respect to r².`;
}

function run(key) {
    const ds = DATASETS[key];
    const xs = ds.data.map(p => p.X);
    const ys = ds.data.map(p => p.Y);
    const a = analyze(xs, ys);

    descriptionBox.classList.remove('placeholder');
    descriptionBox.innerHTML = `
        <p><strong>${ds.name}</strong></p>
        <p>${ds.description}</p>
        <p class="source">X: ${ds.variables.X} | Y: ${ds.variables.Y} | n = ${ds.data.length}</p>
    `;

    document.getElementById('results-output').innerHTML = `
        <div class="stat-block">
            <h3>Pearson correlation</h3>
            <p>r = <strong>${f4(a.r)}</strong></p>
            <p>r² = <strong>${f4(a.rSquared)}</strong></p>
        </div>

        <div class="stat-block">
            <h3>Linear fit</h3>
            <p>${fmtPoly(a.lin.coeffs)}</p>
            <p>SS_res = <strong>${a.lin.ssRes.toFixed(2)}</strong>, SS_tot = ${a.lin.ssTot.toFixed(2)}</p>
            <p>R² = <strong>${f4(a.lin.r2)}</strong></p>
        </div>

        <div class="stat-block">
            <h3>Parabolic fit</h3>
            <p>${fmtPoly(a.quad.coeffs)}</p>
            <p>SS_res = <strong>${a.quad.ssRes.toFixed(2)}</strong>, SS_tot = ${a.quad.ssTot.toFixed(2)}</p>
            <p>R² = <strong>${f4(a.quad.r2)}</strong>, adjusted R² = <strong>${f4(a.quad.adjR2)}</strong></p>
        </div>

        <div class="stat-block">
            <h3>R² vs r²</h3>
            <p>Linear case: R² − r² = <strong>${(a.lin.r2 - a.rSquared).toExponential(2)}</strong> (zero up to rounding)</p>
            <p>Parabolic case: R² − r² = <strong>${f4(a.gain)}</strong></p>
            <p>Formula a₂²·‖z⊥‖²/SS_tot = <strong>${f4(a.gainFormula)}</strong>, with a₂ = ${f4(a.quad.coeffs[2])}</p>
            <p>R²_parab = r² exactly when a₂ = 0.</p>
        </div>
    `;

    document.getElementById('insight-output').innerHTML = `
        <div class="stat-block insight">
            <h3>Insight</h3>
            <p>${diagnose(a)}</p>
            ${ds.insight ? `<p>${ds.insight}</p>` : ''}
        </div>
    `;

    drawFit('canvas-fit', ds.data, a.lin, a.quad, ds.variables);
    drawResiduals('canvas-resid', ds.data, a.lin, a.quad);
    drawR2Comparison('canvas-r2', a.rSquared, a.lin.r2, a.quad.r2);
}

select.addEventListener('change', () => run(select.value));

const nInput = document.getElementById('n-input');
const mInput = document.getElementById('m-input');
const sigmaInput = document.getElementById('sigma-input');
const sweepBtn = document.getElementById('sweep-btn');
const sweepError = document.getElementById('sweep-error');

function validateSweep(n, m, sigma) {
    if (!Number.isInteger(n) || n < 5 || n > 500) return 'n must be an integer in [5, 500].';
    if (!Number.isInteger(m) || m < 10 || m > 1000) return 'm must be an integer in [10, 1000].';
    if (isNaN(sigma) || sigma < 0 || sigma > 200) return 'σ must be in [0, 200].';
    return null;
}

sweepBtn.addEventListener('click', () => {
    const n = parseInt(nInput.value);
    const m = parseInt(mInput.value);
    const sigma = parseFloat(sigmaInput.value);

    const error = validateSweep(n, m, sigma);
    if (error) { sweepError.textContent = error; return; }
    sweepError.textContent = '';

    const sigmas = Array.from({ length: 13 }, (_, i) => i * 5);
    const centers = Array.from({ length: 11 }, (_, i) => i * 2);

    const noise = sweep(sigmas, s => parabolaSample(n, 0, s), m);
    const shift = sweep(centers, c => parabolaSample(n, c, sigma), m);

    drawSweep('canvas-sweep-noise', noise, 'noise σ', 'Y = X², X ∈ [−10, 10]: effect of noise');
    drawSweep('canvas-sweep-shift', shift, 'center c of the X domain', `Y = X², X ∈ [c−10, c+10], σ = ${sigma}: effect of the domain`);

    const maxDiff = Math.max(...noise.map(r => r.maxDiff), ...shift.map(r => r.maxDiff));
    document.getElementById('sweep-output').innerHTML = `
        <div class="stat-block">
            <h3>Check: linear R² = r²</h3>
            <p>Largest |R²_lin − r²| over all ${(sigmas.length + centers.length) * m} samples:
               <strong>${maxDiff.toExponential(2)}</strong> (floating-point rounding only)</p>
        </div>
    `;
});

nInput.value = 30;
mInput.value = 200;
sigmaInput.value = 5;
select.value = 'parabolic';
run('parabolic');