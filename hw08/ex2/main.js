import { EXAMPLES } from "./examples.js";
import { bayesUpdate, sequentialUpdate, priorSensitivity, bayesOdds, interpretBayesFactor } from "./bayes.js";

const exampleSelect = document.getElementById('example-select');
const priorInput = document.getElementById('prior-input');
const likelihoodInput = document.getElementById('likelihood-input');
const likelihoodNegInput = document.getElementById('likelihood-neg-input');
const computeBtn = document.getElementById('compute-btn');
const errorOutput = document.getElementById('error-output');

const classicGroup = document.createElement('optgroup');
classicGroup.label = 'Classic Examples';
const cyberGroup = document.createElement('optgroup');
cyberGroup.label = 'Cybersecurity Examples';
const customOption = document.createElement('option');
customOption.value = 'custom';
customOption.textContent = 'Custom ';
exampleSelect.appendChild(customOption);

Object.entries(EXAMPLES).forEach(([key, ex]) => {
    const option = document.createElement('option');
    option.value = key;
    option.textContent = ex.name;
    if (ex.category === 'classic') classicGroup.appendChild(option);
    else cyberGroup.appendChild(option);
});

exampleSelect.appendChild(classicGroup);
exampleSelect.appendChild(cyberGroup);

exampleSelect.addEventListener('change', () => {
    const key = exampleSelect.value;
    if (key === 'custom') return;
    const ex = EXAMPLES[key];
    priorInput.value = ex.prior;
    likelihoodInput.value = ex.likelihood;
    likelihoodNegInput.value = ex.likelihoodNeg;
    document.getElementById('example-description').innerHTML = `
        <p><strong>${ex.name}</strong></p>
        <p>${ex.description}</p>
        <p class="source">Source: ${ex.source}</p>
    `;
});

function validateInputs(prior, likelihood, likelihoodNeg) {
    if (isNaN(prior) || prior < 0 || prior > 1) return 'Prior must be between 0 and 1.';
    if (isNaN(likelihood) || likelihood < 0 || likelihood > 1) return 'Likelihood must be between 0 and 1.';
    if (isNaN(likelihoodNeg) || likelihoodNeg < 0 || likelihoodNeg > 1) return 'P(E|¬H) must be between 0 and 1.';
    if (likelihood === 0 && likelihoodNeg === 0) return 'At least one likelihood must be > 0.';
    return null;
}

function renderResults(prior, likelihood, likelihoodNeg) {
    const result = bayesUpdate(prior, likelihood, likelihoodNeg);
    const odds = bayesOdds(prior, likelihood, likelihoodNeg);
    const bfInterpretation = interpretBayesFactor(odds.bayesFactor);

    const priorValues = Array.from({length: 19}, (_, i) => (i + 1) / 20);
    const sensitivity = priorSensitivity(priorValues, likelihood, likelihoodNeg);

    document.getElementById('results-output').innerHTML = `
        <div class="stat-block">
            <h3>Bayes' Theorem</h3>
            <p>Prior P(H): <strong>${(prior * 100).toFixed(4)}%</strong></p>
            <p>Likelihood P(E|H): <strong>${(likelihood * 100).toFixed(2)}%</strong></p>
            <p>P(E|¬H): <strong>${(likelihoodNeg * 100).toFixed(2)}%</strong></p>
            <p>Marginal P(E): <strong>${(result.marginal * 100).toFixed(4)}%</strong></p>
            <p>Posterior P(H|E): <strong>${(result.posterior * 100).toFixed(4)}%</strong></p>
            <p>Posterior P(¬H|E): <strong>${(result.posteriorNeg * 100).toFixed(4)}%</strong></p>
        </div>

        <div class="stat-block">
            <h3>Odds Form</h3>
            <p>Prior odds: <strong>${odds.priorOdds.toFixed(4)}</strong></p>
            <p>Bayes factor: <strong>${odds.bayesFactor.toFixed(4)}</strong> 
               (log₁₀ = ${odds.logBayesFactor.toFixed(3)})</p>
            <p>Posterior odds: <strong>${odds.posteriorOdds.toFixed(4)}</strong></p>
            <p>Interpretation: <strong>${bfInterpretation}</strong></p>
        </div>
    `;

    drawPriorPosterior('canvas-update', prior, result.posterior);

    drawSensitivity('canvas-sensitivity', sensitivity);

    const key = exampleSelect.value;
    if (key !== 'custom' && EXAMPLES[key]) {
        document.getElementById('insight-output').innerHTML = `
            <div class="stat-block insight">
                <h3>Insight</h3>
                <p>${EXAMPLES[key].insight}</p>
            </div>
        `;
    } else {
        document.getElementById('insight-output').innerHTML = '';
    }
}

function drawPriorPosterior(canvasId, prior, posterior) {
    const canvas = document.getElementById(canvasId);
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const padding = 40;

    ctx.fillStyle = '#0d1117';
    ctx.fillRect(0, 0, W, H);

    // Barre
    const barWidth = 80;
    const gap = 60;
    const centerX = W / 2;
    const baseY = H - padding;
    const maxH = H - 2 * padding;

    // Prior bar
    const priorX = centerX - barWidth - gap / 2;
    const priorH = prior * maxH;
    ctx.fillStyle = 'rgba(88, 166, 255, 0.6)';
    ctx.fillRect(priorX, baseY - priorH, barWidth, priorH);
    ctx.strokeStyle = 'rgba(88, 166, 255, 1)';
    ctx.lineWidth = 1;
    ctx.strokeRect(priorX, baseY - priorH, barWidth, priorH);

    const postX = centerX + gap / 2;
    const postH = posterior * maxH;
    ctx.fillStyle = 'rgba(46, 160, 67, 0.6)';
    ctx.fillRect(postX, baseY - postH, barWidth, postH);
    ctx.strokeStyle = 'rgba(46, 160, 67, 1)';
    ctx.strokeRect(postX, baseY - postH, barWidth, postH);

    ctx.fillStyle = '#c9d1d9';
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Prior', priorX + barWidth / 2, baseY + 15);
    ctx.fillText('Posterior', postX + barWidth / 2, baseY + 15);
    ctx.fillText(`${(prior * 100).toFixed(2)}%`, priorX + barWidth / 2, baseY - priorH - 5);
    ctx.fillText(`${(posterior * 100).toFixed(2)}%`, postX + barWidth / 2, baseY - postH - 5);

    ctx.fillStyle = '#8b949e';
    ctx.font = '11px monospace';
    ctx.fillText('Prior vs Posterior P(H)', W / 2, 15);

    ctx.strokeStyle = '#8b949e';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(priorX + barWidth, H / 2);
    ctx.lineTo(postX, H / 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#8b949e';
    ctx.beginPath();
    ctx.moveTo(postX, H / 2);
    ctx.lineTo(postX - 8, H / 2 - 4);
    ctx.lineTo(postX - 8, H / 2 + 4);
    ctx.fill();
}

function drawSensitivity(canvasId, sensitivity) {
    const canvas = document.getElementById(canvasId);
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const padding = 40;

    ctx.fillStyle = '#0d1117';
    ctx.fillRect(0, 0, W, H);

    const toCanvas = (x, y) => ({
        cx: padding + x * (W - 2 * padding),
        cy: H - padding - y * (H - 2 * padding)
    });

    ctx.strokeStyle = '#30363d';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padding, H - padding);
    ctx.lineTo(W - padding, H - padding);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, H - padding);
    ctx.stroke();

    ctx.strokeStyle = '#30363d';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(padding, H - padding);
    ctx.lineTo(W - padding, padding);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = '#58a6ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    sensitivity.forEach(({ prior, posterior }, i) => {
        const { cx, cy } = toCanvas(prior, posterior);
        if (i === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
    });
    ctx.stroke();

    ctx.fillStyle = '#8b949e';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Prior P(H)', W / 2, H - 5);
    ctx.fillText('0', padding, H - padding + 15);
    ctx.fillText('1', W - padding, H - padding + 15);

    ctx.save();
    ctx.translate(12, H / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Posterior P(H|E)', 0, 0);
    ctx.restore();

    ctx.fillStyle = '#8b949e';
    ctx.textAlign = 'center';
    ctx.fillText('Posterior sensitivity to prior', W / 2, 15);
}

computeBtn.addEventListener('click', () => {
    const prior = parseFloat(priorInput.value);
    const likelihood = parseFloat(likelihoodInput.value);
    const likelihoodNeg = parseFloat(likelihoodNegInput.value);

    const error = validateInputs(prior, likelihood, likelihoodNeg);
    if (error) { errorOutput.textContent = error; return; }
    errorOutput.textContent = '';

    renderResults(prior, likelihood, likelihoodNeg);
});

priorInput.value = 0.5;
likelihoodInput.value = 0.9;
likelihoodNegInput.value = 0.1;