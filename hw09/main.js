import { DATASETS, parseCSV } from "./datasets.js";
import { fullRegressionStats, residuals } from "./regression.js";
import { generateIndependent, generateDependent, generateDependentUncorrelated, distributionOfR, convergenceOfR } from "./simulation.js";
import { drawScatter, drawResiduals, drawDistributionOfR, drawConvergenceOfR, drawIndependenceComparison } from "./charts.js";

const datasetSelect = document.getElementById('dataset-select');
const csvInput = document.getElementById('csv-input');
const csvParseBtn = document.getElementById('csv-parse-btn');
const xColInput = document.getElementById('x-col-input');
const yColInput = document.getElementById('y-col-input');
const headerCheck = document.getElementById('header-check');
const nSimInput = document.getElementById('n-sim-input');
const mSimInput = document.getElementById('m-sim-input');
const computeBtn = document.getElementById('compute-btn');
const simulateBtn = document.getElementById('simulate-btn');
const errorOutput = document.getElementById('error-output');

let currentData = null;
let currentVariables = null;

const defaultOption = document.createElement('option');
defaultOption.value = '';
defaultOption.textContent = '— Select a dataset —';
datasetSelect.appendChild(defaultOption);

Object.entries(DATASETS).forEach(([key, ds]) => {
    const option = document.createElement('option');
    option.value = key;
    option.textContent = ds.name;
    datasetSelect.appendChild(option);
});

datasetSelect.addEventListener('change', () => {
    const key = datasetSelect.value;
    if (!key) return;
    const ds = DATASETS[key];
    currentData = ds.data;
    currentVariables = ds.variables;
    errorOutput.textContent = '';
    document.getElementById('data-preview').textContent =
        `Loaded: ${ds.name} — ${ds.data.length} observations`;
    document.getElementById('data-preview').classList.remove('placeholder');
});

csvParseBtn.addEventListener('click', () => {
    const text = csvInput.value.trim();
    if (!text) { errorOutput.textContent = 'Please paste CSV data.'; return; }

    try {
        const xCol = parseInt(xColInput.value) || 0;
        const yCol = parseInt(yColInput.value) || 1;
        const hasHeader = headerCheck.checked;
        const result = parseCSV(text, xCol, yCol, hasHeader);

        if (result.data.length < 3) {
            errorOutput.textContent = 'Need at least 3 data points.';
            return;
        }

        currentData = result.data;
        currentVariables = result.variables;
        errorOutput.textContent = '';
        document.getElementById('data-preview').textContent =
            `Parsed: ${result.data.length} observations — X: ${result.variables.X}, Y: ${result.variables.Y}`;
        datasetSelect.value = '';
    } catch (e) {
        errorOutput.textContent = `CSV parse error: ${e.message}`;
    }
});

function renderRegressionResults(stats) {
    const { r, r2, regressionYonX: regYX, regressionXonY: regXY, verify } = stats;

    document.getElementById('regression-output').innerHTML = `
        <div class="stat-block">
            <h3>Descriptive Statistics</h3>
            <p>n = <strong>${stats.n}</strong></p>
            <p>Mean X = <strong>${stats.meanX.toFixed(4)}</strong>, 
               Mean Y = <strong>${stats.meanY.toFixed(4)}</strong></p>
            <p>Std X = <strong>${stats.stdX.toFixed(4)}</strong>, 
               Std Y = <strong>${stats.stdY.toFixed(4)}</strong></p>
            <p>Covariance = <strong>${stats.covariance.toFixed(4)}</strong></p>
        </div>

        <div class="stat-block">
            <h3>Correlation</h3>
            <p>Pearson r = <strong>${r.toFixed(6)}</strong></p>
            <p>R² = <strong>${r2.toFixed(6)}</strong></p>
            <p>Interpretation: <strong>${interpretR(r)}</strong></p>
        </div>

        <div class="stat-block">
            <h3>Regression Y on X</h3>
            <p>Y = <strong>${regYX.a.toFixed(4)}</strong> + 
               <strong>${regYX.b.toFixed(4)}</strong> · X</p>
            <p>Slope b = Cov(X,Y) / Var(X) = <strong>${regYX.b.toFixed(6)}</strong></p>
        </div>

        <div class="stat-block">
            <h3>Regression X on Y</h3>
            <p>X = <strong>${regXY.c.toFixed(4)}</strong> + 
               <strong>${regXY.d.toFixed(4)}</strong> · Y</p>
            <p>Slope d = Cov(X,Y) / Var(Y) = <strong>${regXY.d.toFixed(6)}</strong></p>
        </div>

        <div class="stat-block ${verify.verified ? 'verified' : 'not-verified'}">
            <h3>Verification: r = √(b · d)</h3>
            <p>b · d = <strong>${(verify.b * verify.d).toFixed(6)}</strong></p>
            <p>√(b · d) = <strong>${verify.geometricMean.toFixed(6)}</strong></p>
            <p>r = <strong>${verify.r.toFixed(6)}</strong></p>
            <p>Error = <strong>${verify.error.toExponential(3)}</strong></p>
            <p>${verify.verified ? '✓ Verified' : '✗ Not verified'}</p>
        </div>
    `;
}

function interpretR(r) {
    const abs = Math.abs(r);
    const sign = r >= 0 ? 'positive' : 'negative';
    if (abs < 0.1) return 'negligible correlation';
    if (abs < 0.3) return `weak ${sign} correlation`;
    if (abs < 0.5) return `moderate ${sign} correlation`;
    if (abs < 0.7) return `strong ${sign} correlation`;
    if (abs < 0.9) return `very strong ${sign} correlation`;
    return `near-perfect ${sign} correlation`;
}

computeBtn.addEventListener('click', () => {
    if (!currentData || currentData.length < 3) {
        errorOutput.textContent = 'Please select a dataset or paste CSV data.';
        return;
    }
    errorOutput.textContent = '';

    const xs = currentData.map(r => r.X);
    const ys = currentData.map(r => r.Y);

    try {
        const stats = fullRegressionStats(xs, ys);
        const res = residuals(xs, ys);

        drawScatter('canvas-scatter', xs, ys,
            stats.regressionYonX, stats.regressionXonY, currentVariables);
        drawResiduals('canvas-residuals', xs, res);
        renderRegressionResults(stats);
    } catch (e) {
        errorOutput.textContent = `Error: ${e.message}`;
    }
});

const N_VALUES = [10, 50, 100, 500, 1000, 5000];

simulateBtn.addEventListener('click', () => {
    const nSim = parseInt(nSimInput.value) || 100;
    const mSim = parseInt(mSimInput.value) || 500;

    const indep = generateIndependent(nSim);
    const dep = generateDependent(nSim, 1, 0.5);
    const depUnc = generateDependentUncorrelated(nSim);

    drawIndependenceComparison('canvas-independence', indep, dep, depUnc);

    const rValues = distributionOfR(nSim, mSim);
    drawDistributionOfR('canvas-r-dist', rValues, nSim);

    const convData = convergenceOfR(N_VALUES, 1, 0.5, Math.min(mSim, 200));
    drawConvergenceOfR('canvas-r-conv', convData);

    document.getElementById('simulation-output').innerHTML = `
        <div class="stat-block">
            <h3>Simulation Results (n=${nSim}, m=${mSim})</h3>
            <p>Independent variables: r = <strong>${indep.r.toFixed(4)}</strong></p>
            <p>Dependent (Y=X+ε): r = <strong>${dep.r.toFixed(4)}</strong></p>
            <p>Dependent uncorrelated (Y=X²): r = <strong>${depUnc.r.toFixed(4)}</strong></p>
        </div>
        <div class="stat-block">
            <h3>Distribution of r for Independent Variables</h3>
            <p>Mean r = <strong>${(rValues.reduce((a, b) => a + b, 0) / rValues.length).toFixed(4)}</strong> (expected: 0)</p>
            <p>Std r ≈ <strong>${Math.sqrt(rValues.reduce((acc, r) => acc + r * r, 0) / rValues.length).toFixed(4)}</strong> 
               (expected: 1/√n = ${(1 / Math.sqrt(nSim)).toFixed(4)})</p>
        </div>
    `;
});

nSimInput.value = 100;
mSimInput.value = 500;