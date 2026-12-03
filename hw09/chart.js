const COLORS = {
    primary: 'rgba(88, 166, 255, 0.6)',
    primaryBorder: 'rgba(88, 166, 255, 1)',
    secondary: 'rgba(247, 129, 102, 0.6)',
    secondaryBorder: 'rgba(247, 129, 102, 1)',
    regressionYX: '#2ea043',
    regressionXY: '#f78166',
    theoretical: '#79c0ff'
};

const chartInstances = {};

function destroyChart(id) {
    if (chartInstances[id]) {
        chartInstances[id].destroy();
        delete chartInstances[id];
    }
}

function normalPDF(x, mean = 0, variance = 1) {
    const sigma = Math.sqrt(variance);
    return (1 / (sigma * Math.sqrt(2 * Math.PI))) *
        Math.exp(-0.5 * ((x - mean) / sigma) ** 2);
}

const baseScales = () => ({
    x: { ticks: { color: '#8b949e' }, grid: { color: '#30363d' } },
    y: { ticks: { color: '#8b949e' }, grid: { color: '#30363d' } }
});


export function drawScatter(canvasId, xs, ys, regYX, regXY, variables) {
    destroyChart(canvasId);
    const ctx = document.getElementById(canvasId).getContext('2d');

    const xMin = Math.min(...xs) - 1;
    const xMax = Math.max(...xs) + 1;

    const lineYX = [
        { x: xMin, y: regYX.predict(xMin) },
        { x: xMax, y: regYX.predict(xMax) }
    ];

    const lineXY = [
        { x: xMin, y: regXY.predictY(xMin) },
        { x: xMax, y: regXY.predictY(xMax) }
    ].filter(p => p.y !== null && isFinite(p.y));

    chartInstances[canvasId] = new Chart(ctx, {
        type: 'scatter',
        data: {
            datasets: [
                {
                    label: 'Data',
                    data: xs.map((x, i) => ({ x, y: ys[i] })),
                    backgroundColor: COLORS.primary,
                    pointRadius: 4
                },
                {
                    label: `Y on X: Y = ${regYX.a.toFixed(3)} + ${regYX.b.toFixed(3)}X`,
                    data: lineYX,
                    type: 'line',
                    borderColor: COLORS.regressionYX,
                    borderWidth: 2,
                    pointRadius: 0,
                    fill: false
                },
                {
                    label: `X on Y: X = ${regXY.c.toFixed(3)} + ${regXY.d.toFixed(3)}Y`,
                    data: lineXY,
                    type: 'line',
                    borderColor: COLORS.regressionXY,
                    borderWidth: 2,
                    pointRadius: 0,
                    borderDash: [5, 5],
                    fill: false
                }
            ]
        },
        options: {
            responsive: true,
            animation: { duration: 0 },
            plugins: {
                legend: { display: true, labels: { color: '#c9d1d9' } },
                title: {
                    display: true,
                    text: `${variables.X} vs ${variables.Y}`,
                    color: '#c9d1d9'
                }
            },
            scales: {
                x: {
                    type: 'linear',
                    title: { display: true, text: variables.X, color: '#8b949e' },
                    ticks: { color: '#8b949e' },
                    grid: { color: '#30363d' }
                },
                y: {
                    title: { display: true, text: variables.Y, color: '#8b949e' },
                    ticks: { color: '#8b949e' },
                    grid: { color: '#30363d' }
                }
            }
        }
    });
}

export function drawResiduals(canvasId, xs, residualsData) {
    destroyChart(canvasId);
    const ctx = document.getElementById(canvasId).getContext('2d');

    chartInstances[canvasId] = new Chart(ctx, {
        type: 'scatter',
        data: {
            datasets: [
                {
                    label: 'Residuals',
                    data: xs.map((x, i) => ({ x, y: residualsData[i] })),
                    backgroundColor: COLORS.secondary,
                    pointRadius: 4
                },
                {
                    label: 'Zero line',
                    data: [
                        { x: Math.min(...xs), y: 0 },
                        { x: Math.max(...xs), y: 0 }
                    ],
                    type: 'line',
                    borderColor: '#30363d',
                    borderWidth: 1,
                    pointRadius: 0,
                    fill: false
                }
            ]
        },
        options: {
            responsive: true,
            animation: { duration: 0 },
            plugins: {
                legend: { display: false },
                title: { display: true, text: 'Residuals', color: '#c9d1d9' }
            },
            scales: {
                x: {
                    type: 'linear',
                    ticks: { color: '#8b949e' },
                    grid: { color: '#30363d' }
                },
                y: {
                    title: { display: true, text: 'Residual', color: '#8b949e' },
                    ticks: { color: '#8b949e' },
                    grid: { color: '#30363d' }
                }
            }
        }
    });
}

export function drawDistributionOfR(canvasId, rValues, n) {
    destroyChart(canvasId);
    const ctx = document.getElementById(canvasId).getContext('2d');

    const numBins = 30;
    const min = Math.min(...rValues);
    const max = Math.max(...rValues);
    const binWidth = (max - min) / numBins || 0.1;

    const counts = new Array(numBins).fill(0);
    rValues.forEach(r => {
        const idx = Math.min(Math.floor((r - min) / binWidth), numBins - 1);
        counts[idx]++;
    });

    const labels = Array.from({ length: numBins }, (_, i) =>
        (min + (i + 0.5) * binWidth).toFixed(3)
    );
    const densities = counts.map(c => c / rValues.length / binWidth);

    const normalPoints = labels.map(x => normalPDF(parseFloat(x), 0, 1 / n));

    chartInstances[canvasId] = new Chart(ctx, {
        type: 'bar',
        data: {
            labels,
            datasets: [
                {
                    label: 'Empirical r',
                    data: densities,
                    backgroundColor: COLORS.primary,
                    borderColor: COLORS.primaryBorder,
                    borderWidth: 1
                },
                {
                    label: 'N(0, 1/n)',
                    data: normalPoints,
                    type: 'line',
                    borderColor: COLORS.theoretical,
                    borderWidth: 2,
                    pointRadius: 0,
                    fill: false
                }
            ]
        },
        options: {
            responsive: true,
            animation: { duration: 0 },
            plugins: {
                legend: { display: true, labels: { color: '#c9d1d9' } },
                title: {
                    display: true,
                    text: `Distribution of r for independent variables (n=${n})`,
                    color: '#c9d1d9'
                }
            },
            scales: {
                x: { ticks: { color: '#8b949e', maxTicksLimit: 10 }, grid: { color: '#30363d' } },
                y: {
                    title: { display: true, text: 'Density', color: '#8b949e' },
                    ticks: { color: '#8b949e' },
                    grid: { color: '#30363d' }
                }
            }
        }
    });
}

export function drawConvergenceOfR(canvasId, convergenceData) {
    destroyChart(canvasId);
    const ctx = document.getElementById(canvasId).getContext('2d');

    const labels = convergenceData.map(r => r.n);
    const theoreticalR = convergenceData[0].theoreticalR;

    chartInstances[canvasId] = new Chart(ctx, {
        type: 'line',
        data: {
            labels,
            datasets: [
                {
                    label: 'Empirical mean r',
                    data: convergenceData.map(r => r.meanR),
                    borderColor: COLORS.primaryBorder,
                    backgroundColor: COLORS.primary,
                    borderWidth: 2,
                    pointRadius: 4,
                    fill: false
                },
                {
                    label: `Theoretical r = ${theoreticalR.toFixed(4)}`,
                    data: convergenceData.map(() => theoreticalR),
                    borderColor: COLORS.regressionYX,
                    borderWidth: 2,
                    borderDash: [5, 5],
                    pointRadius: 0,
                    fill: false
                }
            ]
        },
        options: {
            responsive: true,
            animation: { duration: 0 },
            plugins: {
                legend: { display: true, labels: { color: '#c9d1d9' } },
                title: {
                    display: true,
                    text: 'Convergence of r to theoretical value',
                    color: '#c9d1d9'
                }
            },
            scales: {
                x: {
                    title: { display: true, text: 'n', color: '#8b949e' },
                    ticks: { color: '#8b949e' },
                    grid: { color: '#30363d' }
                },
                y: {
                    title: { display: true, text: 'r', color: '#8b949e' },
                    ticks: { color: '#8b949e' },
                    grid: { color: '#30363d' }
                }
            }
        }
    });
}

export function drawIndependenceComparison(canvasId, indep, dep, depUnc) {
    destroyChart(canvasId);
    const ctx = document.getElementById(canvasId).getContext('2d');

    chartInstances[canvasId] = new Chart(ctx, {
        type: 'scatter',
        data: {
            datasets: [
                {
                    label: `Independent (r=${indep.r.toFixed(3)})`,
                    data: indep.xs.slice(0, 100).map((x, i) => ({ x, y: indep.ys[i] })),
                    backgroundColor: 'rgba(88, 166, 255, 0.4)',
                    pointRadius: 3
                },
                {
                    label: `Dependent (r=${dep.r.toFixed(3)})`,
                    data: dep.xs.slice(0, 100).map((x, i) => ({ x, y: dep.ys[i] })),
                    backgroundColor: 'rgba(46, 160, 67, 0.4)',
                    pointRadius: 3
                },
                {
                    label: `Dep. uncorrelated Y=X² (r=${depUnc.r.toFixed(3)})`,
                    data: depUnc.xs.slice(0, 100).map((x, i) => ({ x, y: depUnc.ys[i] })),
                    backgroundColor: 'rgba(247, 129, 102, 0.4)',
                    pointRadius: 3
                }
            ]
        },
        options: {
            responsive: true,
            animation: { duration: 0 },
            plugins: {
                legend: { display: true, labels: { color: '#c9d1d9' } },
                title: {
                    display: true,
                    text: 'Independence vs Dependence vs Uncorrelated Dependence',
                    color: '#c9d1d9'
                }
            },
            scales: {
                x: { type: 'linear', ticks: { color: '#8b949e' }, grid: { color: '#30363d' } },
                y: { ticks: { color: '#8b949e' }, grid: { color: '#30363d' } }
            }
        }
    });
}
