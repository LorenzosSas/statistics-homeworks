const COLORS = {
    primary: 'rgba(88, 166, 255, 0.8)',
    primaryBorder: 'rgba(88, 166, 255, 1)',
    secondary: 'rgba(247, 129, 102, 0.8)',
    secondaryBorder: 'rgba(247, 129, 102, 1)',
    theoretical: '#2ea043',
    theoretical2: '#f78166',
    trajectories: [
        'rgba(88, 166, 255, 0.4)',
        'rgba(121, 192, 255, 0.4)',
        'rgba(56, 139, 253, 0.4)',
        'rgba(31, 111, 235, 0.4)',
        'rgba(9, 105, 218, 0.4)'
    ]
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

const baseOptions = (title) => ({
    responsive: true,
    animation: {duration: 0},
    plugins: {
        legend: {display: false},
        title: {display: true, text: title, color: '#c9d1d9'}
    },
    scales: {
        x: {ticks: {color: '#8b949e'}, grid: {color: '#30363d'}},
        y: {ticks: {color: '#8b949e'}, grid: {color: '#30363d'}}
    }
});

export function drawConvergenceInProbability(canvasId, data, epsilon) {
    destroyChart(canvasId);
    const ctx = document.getElementById(canvasId).getContext('2d');

    const labels = data.map(r => r.n);
    chartInstances[canvasId] = new Chart(ctx, {
        type: 'line',
        data: {
            labels,
            datasets: [
                {
                    label: `Empirical P(|Sₙ/n| > ${epsilon})`,
                    data: data.map(r => r.probability),
                    borderColor: COLORS.primaryBorder,
                    backgroundColor: COLORS.primary,
                    borderWidth: 2,
                    pointRadius: 4,
                    fill: false
                },
                {
                    label: 'Chebyshev bound',
                    data: data.map(r => r.theoretical),
                    borderColor: COLORS.theoretical,
                    borderWidth: 2,
                    borderDash: [5, 5],
                    pointRadius: 0,
                    fill: false
                }
            ]
        },
        options: {
            ...baseOptions(`Convergence in Probability (ε=${epsilon})`),
            plugins: {
                ...baseOptions().plugins,
                legend: {display: true, labels: {color: '#c9d1d9'}},
                title: {display: true, text: `Convergence in Probability (ε=${epsilon})`, color: '#c9d1d9'}
            },
            scales: {
                x: {
                    title: {display: true, text: 'n', color: '#8b949e'},
                    ticks: {color: '#8b949e'},
                    grid: {color: '#30363d'}
                },
                y: {
                    min: 0, max: 1,
                    title: {display: true, text: 'Probability', color: '#8b949e'},
                    ticks: {color: '#8b949e'},
                    grid: {color: '#30363d'}
                }
            }
        }
    });
}

export function drawAlmostSure(canvasId, trajectories) {
    destroyChart(canvasId);
    const ctx = document.getElementById(canvasId).getContext('2d');

    const n = trajectories[0].length;
    const labels = Array.from({length: n}, (_, i) => i + 1);

    const datasets = trajectories.slice(0, 20).map((traj, i) => ({
        label: `Trajectory ${i + 1}`,
        data: traj.map(s => s.value),
        borderColor: COLORS.trajectories[i % COLORS.trajectories.length],
        borderWidth: 1,
        pointRadius: 0,
        fill: false
    }));

    datasets.push({
        label: 'μ = 0',
        data: Array(n).fill(0),
        borderColor: COLORS.theoretical,
        borderWidth: 2,
        borderDash: [5, 5],
        pointRadius: 0,
        fill: false
    });

    chartInstances[canvasId] = new Chart(ctx, {
        type: 'line',
        data: {labels, datasets},
        options: {
            responsive: true,
            animation: {duration: 0},
            plugins: {
                legend: {display: false},
                title: {display: true, text: 'Almost Sure Convergence - Sₙ/n → 0', color: '#c9d1d9'}
            },
            scales: {
                x: {
                    title: {display: true, text: 'n', color: '#8b949e'},
                    ticks: {color: '#8b949e', maxTicksLimit: 10},
                    grid: {color: '#30363d'}
                },
                y: {
                    title: {display: true, text: 'Sₙ/n', color: '#8b949e'},
                    ticks: {color: '#8b949e'},
                    grid: {color: '#30363d'}
                }
            }
        }
    });
}

export function drawMeanSquare(canvasId, data) {
    destroyChart(canvasId);
    const ctx = document.getElementById(canvasId).getContext('2d');

    const labels = data.map(r => r.n);
    chartInstances[canvasId] = new Chart(ctx, {
        type: 'line',
        data: {
            labels,
            datasets: [
                {
                    label: 'Empirical E[(Sₙ/n)²]',
                    data: data.map(r => r.empirical),
                    borderColor: COLORS.primaryBorder,
                    backgroundColor: COLORS.primary,
                    borderWidth: 2,
                    pointRadius: 4,
                    fill: false
                },
                {
                    label: 'Theoretical 1/n',
                    data: data.map(r => r.theoretical),
                    borderColor: COLORS.theoretical,
                    borderWidth: 2,
                    borderDash: [5, 5],
                    pointRadius: 0,
                    fill: false
                }
            ]
        },
        options: {
            responsive: true,
            animation: {duration: 0 },
            plugins: {
                legend: {display: true, labels: { color: '#c9d1d9'}},
                title: {display: true, text: 'Mean-Square Convergence - E[(Sₙ/n)²] → 0', color: '#c9d1d9'}
            },
            scales: {
                x: {
                    title: {display: true, text: 'n', color: '#8b949e'},
                    ticks: {color: '#8b949e'},
                    grid: {color: '#30363d'}
                },
                y: {
                    title: {display: true, text: 'E[(Sₙ/n)²]', color: '#8b949e'},
                    ticks: {color: '#8b949e'},
                    grid: {color: '#30363d'}
                }
            }
        }
    });
}

export function drawDistribution(canvasId, values) {
    destroyChart(canvasId);
    const ctx = document.getElementById(canvasId).getContext('2d');

    const numBins = 30;
    const min = Math.min(...values);
    const max = Math.max(...values);
    const binWidth = (max - min) / numBins;

    const counts = new Array(numBins).fill(0);
    values.forEach(v => {
        const idx = Math.min(Math.floor((v - min) / binWidth), numBins - 1);
        counts[idx]++;
    });

    const labels = Array.from({ length: numBins }, (_, i) =>
        (min + (i + 0.5) * binWidth).toFixed(2)
    );

    const densities = counts.map(c => c / values.length / binWidth);
    const normalPoints = labels.map(x => normalPDF(parseFloat(x), 0, 1));

    chartInstances[canvasId] = new Chart(ctx, {
        type: 'bar',
        data: {
            labels,
            datasets: [
                {
                    label: 'Sₙ/√n',
                    data: densities,
                    backgroundColor: COLORS.primary,
                    borderColor: COLORS.primaryBorder,
                    borderWidth: 1
                },
                {
                    label: 'N(0,1)',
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
            animation: {duration: 0},
            plugins: {
                legend: {display: true, labels: {color: '#c9d1d9'}},
                title: {display: true, text: 'Convergence in Distribution - Sₙ/√n → N(0,1)', color: '#c9d1d9'}
            },
            scales: {
                x: {
                    ticks: {color: '#8b949e', maxTicksLimit: 10},
                    grid: {color: '#30363d'}
                },
                y: {
                    title: {display: true, text: 'Density', color: '#8b949e'},
                    ticks: {color: '#8b949e'},
                    grid: {color: '#30363d'}
                }
            }
        }
    });
}

export function drawVarianceScaling(canvasId, data) {
    destroyChart(canvasId);
    const ctx = document.getElementById(canvasId).getContext('2d');

    const labels = data.map(r => r.n);
    chartInstances[canvasId] = new Chart(ctx, {
        type: 'line',
        data: {
            labels,
            datasets: [
                {
                    label: 'Var(Sₙ/n) — → 0',
                    data: data.map(r => r.varSnOverN),
                    borderColor: COLORS.primaryBorder,
                    borderWidth: 2,
                    pointRadius: 4,
                    fill: false
                },
                {
                    label: 'Var(Sₙ/√n) — → σ²',
                    data: data.map(r => r.varSnOverSqrtN),
                    borderColor: COLORS.theoretical,
                    borderWidth: 2,
                    pointRadius: 4,
                    fill: false
                },
                {
                    label: 'Theoretical σ²=1',
                    data: data.map(() => 1),
                    borderColor: COLORS.theoretical,
                    borderWidth: 1,
                    borderDash: [5, 5],
                    pointRadius: 0,
                    fill: false
                }
            ]
        },
        options: {
            responsive: true,
            animation: {duration: 0},
            plugins: {
                legend: {display: true, labels: {color: '#c9d1d9'}},
                title: {display: true, text: 'Why √n? — Variance under different normalizations', color: '#c9d1d9'}
            },
            scales: {
                x: {
                    title: {display: true, text: 'n', color: '#8b949e'},
                    ticks: {color: '#8b949e'},
                    grid: {color: '#30363d' }
                },
                y: {
                    title: {display: true, text: 'Variance', color: '#8b949e'},
                    ticks: {color: '#8b949e'},
                    grid: {color: '#30363d'}
                }
            }
        }
    });
}