import { convergenceInProbability, almostSureTrajectories, meanSquareConvergence, convergenceInDistribution, varianceScaling } from "./simulation.js";
import { drawConvergenceInProbability, drawAlmostSure, drawMeanSquare, drawDistribution, drawVarianceScaling } from "./canvas.js";

const nInput = document.getElementById('n-input');
const mInput = document.getElementById('m-input');
const epsilonInput = document.getElementById('epsilon-input');
const simulateBtn = document.getElementById('simulate-btn');
const errorOutput = document.getElementById('error-output');

const N_VALUES = [10, 50, 100, 500, 1000, 5000, 10000];

function validateInputs(n, m, epsilon) {
    if (isNaN(n) || n < 10) return 'n must be at least 10.';
    if (isNaN(m) || m < 10) return 'm must be at least 10.';
    if (isNaN(epsilon) || epsilon <= 0 || epsilon >= 1) return 'ε must be between 0 and 1.';
    if (n > 10000) return 'n must be ≤ 10000.';
    if (m > 2000) return 'm must be ≤ 2000.';
    return null;
}

simulateBtn.addEventListener('click', () => {
    const n = parseInt(nInput.value);
    const m = parseInt(mInput.value);
    const epsilon = parseFloat(epsilonInput.value);

    const error = validateInputs(n, m, epsilon);
    if (error) { errorOutput.textContent = error; return; }
    errorOutput.textContent = '';

    const probData = convergenceInProbability(N_VALUES, epsilon, m);
    drawConvergenceInProbability('canvas-prob', probData, epsilon);

    const trajectories = almostSureTrajectories(n, Math.min(m, 50));
    drawAlmostSure('canvas-as', trajectories);

    const msData = meanSquareConvergence(N_VALUES, m);
    drawMeanSquare('canvas-ms', msData);

    const distValues = convergenceInDistribution(n, m);
    drawDistribution('canvas-dist', distValues);

    const varData = varianceScaling(N_VALUES, Math.min(m, 500));
    drawVarianceScaling('canvas-var', varData);

    renderStats(n, m, epsilon, probData, msData);
});

function renderStats(n, m, epsilon, probData, msData) {
    const lastProb = probData[probData.length - 1];
    const lastMs = msData[msData.length - 1];

    document.getElementById('stats-output').innerHTML = `
        <div class="stat-block">
            <h3>Convergence in Probability (ε=${epsilon})</h3>
            <p>At n=${lastProb.n}: empirical P(|Sₙ/n| > ${epsilon}) = 
               <strong>${lastProb.probability.toFixed(4)}</strong></p>
            <p>Chebyshev bound: <strong>${lastProb.theoretical.toFixed(6)}</strong></p>
        </div>

        <div class="stat-block">
            <h3>Mean-Square Convergence</h3>
            <p>At n=${lastMs.n}: empirical E[(Sₙ/n)²] = 
               <strong>${lastMs.empirical.toFixed(6)}</strong></p>
            <p>Theoretical 1/n = <strong>${lastMs.theoretical.toFixed(6)}</strong></p>
        </div>

        <div class="stat-block">
            <h3>Hierarchy of Convergence</h3>
            <p>L² ⟹ in probability ⟹ in distribution</p>
            <p>Almost sure ⟹ in probability ⟹ in distribution</p>
            <p>Almost sure and L² are not comparable in general.</p>
        </div>

        <div class="stat-block">
            <h3>Why √n?</h3>
            <p>Under independence: Var(Sₙ) = n·σ²</p>
            <p>Var(Sₙ/n) = σ²/n → 0 (LLN)</p>
            <p>Var(Sₙ/√n) = σ² (constant → CLT)</p>
            <p>√n is the unique normalization that stabilizes variance.</p>
        </div>
    `;
}

nInput.value = 1000;
mInput.value = 500;
epsilonInput.value = 0.1;