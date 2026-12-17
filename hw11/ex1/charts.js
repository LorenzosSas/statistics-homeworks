export const COLORS = {
    gbm: 'rgba(88, 166, 255, 0.35)',
    gbmSolid: '#58a6ff',
    ou: 'rgba(247, 129, 102, 0.35)',
    ouSolid: '#f78166',
    bridge: 'rgba(210, 168, 255, 0.6)',
    theory: '#2ea043',
    median: '#e3b341',
    band: '#8b949e',
    barFill: 'rgba(88, 166, 255, 0.6)',
    barBorder: 'rgba(88, 166, 255, 1)'
};

const chartInstances = {};

function destroyChart(id) {
    if (chartInstances[id]) {
        chartInstances[id].destroy();
        delete chartInstances[id];
    }
}

const axis = (title) => ({
    title: {display: true, text: title, color: '#8b949e'},
    ticks: {color: '#8b949e'},
    grid: {color: '#30363d'}
});

const timeAxis = () => ({...axis('t'), ticks: {color: '#8b949e', maxTicksLimit: 10}});

const baseOptions = (title) => ({
    responsive: true,
    animation: { duration: 0 },
    plugins: {
        legend: {display: true, labels: {color: '#c9d1d9'}},
        title: {display: true, text: title, color: '#c9d1d9'}
    }
});

function minMax(values) {
    let lo = Infinity, hi = -Infinity;
    for (const v of values) {
        if (v < lo) lo = v;
        if (v > hi) hi = v;
    }
    return [lo, hi];
}

export function drawPaths(canvasId, times, paths, { title, yTitle, color, theory = [], logScale = false }) {
    destroyChart(canvasId);
    const ctx = document.getElementById(canvasId).getContext('2d');

    const clean = arr => Array.from(arr, v => (logScale && !(v > 0) ? null : v));

    const datasets = paths.map((p, i) => ({
        label: `Path ${i + 1}`,
        data: clean(p),
        borderColor: color,
        borderWidth: 1,
        pointRadius: 0,
        fill: false
    }));

    theory.forEach(t => datasets.push({
        label: t.label,
        data: Array.from(t.data),
        borderColor: t.color ?? COLORS.theory,
        borderWidth: 2,
        borderDash: t.dash ?? [],
        pointRadius: 0,
        fill: false
    }));

    const base = baseOptions(title);
    chartInstances[canvasId] = new Chart(ctx, {
        type: 'line',
        data: {labels: times.map(t => t.toFixed(2)), datasets},
        options: {
            ...base,
            plugins: {
                ...base.plugins,
                legend: {display: true, labels: {color: '#c9d1d9', filter: item => !item.text.startsWith('Path')}}
            },
            scales: {
                x: timeAxis(),
                y: {...axis(yTitle), type: logScale ? 'logarithmic' : 'linear'}
            }
        }
    });
}

export function drawOverlay(canvasId, times, gbmPath, ouPath) {
    destroyChart(canvasId);
    const ctx = document.getElementById(canvasId).getContext('2d');

    chartInstances[canvasId] = new Chart(ctx, {
        type: 'line',
        data: {
            labels: times.map(t => t.toFixed(2)),
            datasets: [
                {
                    label: 'GBM S_t (left axis)',
                    data: Array.from(gbmPath),
                    borderColor: COLORS.gbmSolid,
                    borderWidth: 1.5,
                    pointRadius: 0,
                    yAxisID: 'y',
                    fill: false
                },
                {
                    label: 'OU X_t (right axis)',
                    data: Array.from(ouPath),
                    borderColor: COLORS.ouSolid,
                    borderWidth: 1.5,
                    pointRadius: 0,
                    yAxisID: 'y2',
                    fill: false
                }
            ]
        },
        options: {
            ...baseOptions('Same Gaussian shocks, different dynamics'),
            scales: {
                x: timeAxis(),
                y: {...axis('S_t'), position: 'left'},
                y2: {...axis('X_t'), position: 'right', grid: {drawOnChartArea: false}}
            }
        }
    });
}

export function drawVariance(canvasId, times, { gEmp, gTh, oEmp, oTh }) {
    destroyChart(canvasId);
    const ctx = document.getElementById(canvasId).getContext('2d');

    const line = (label, data, color, axisId, dash = []) => ({
        label,
        data: Array.from(data),
        borderColor: color,
        borderWidth: dash.length ? 2 : 1.5,
        borderDash: dash,
        pointRadius: 0,
        yAxisID: axisId,
        fill: false
    });

    chartInstances[canvasId] = new Chart(ctx, {
        type: 'line',
        data: {
            labels: times.map(t => t.toFixed(2)),
            datasets: [
                line('Var(S_t) empirical', gEmp, COLORS.gbmSolid, 'y'),
                line('Var(S_t) theory', gTh, COLORS.theory, 'y', [5, 5]),
                line('Var(X_t) empirical', oEmp, COLORS.ouSolid, 'y2'),
                line('Var(X_t) theory', oTh, COLORS.median, 'y2', [5, 5])
            ]
        },
        options: {
            ...baseOptions('Variance across paths: GBM (left) vs OU (right)'),
            scales: {
                x: timeAxis(),
                y: {...axis('Var(S_t)'), position: 'left'},
                y2: {...axis('Var(X_t)'), position: 'right', grid: {drawOnChartArea: false}}
            }
        }
    });
}

export function drawHistogramVsPdf(canvasId, values, pdf, { title, label, pdfLabel, xTitle }) {
    destroyChart(canvasId);
    const ctx = document.getElementById(canvasId).getContext('2d');

    const numBins = 30;
    const [min, max] = minMax(values);
    const width = (max - min) / numBins;
    const counts = new Array(numBins).fill(0);
    for (const v of values) counts[Math.min(Math.floor((v - min) / width), numBins - 1)]++;

    const centers = counts.map((_, i) => min + (i + 0.5) * width);
    const densities = counts.map(c => c / values.length / width);

    chartInstances[canvasId] = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: centers.map(c => c.toFixed(2)),
            datasets: [
                {
                    label,
                    data: densities,
                    backgroundColor: COLORS.barFill,
                    borderColor: COLORS.barBorder,
                    borderWidth: 1
                },
                {
                    label: pdfLabel,
                    data: centers.map(pdf),
                    type: 'line',
                    borderColor: COLORS.theory,
                    borderWidth: 2,
                    pointRadius: 0,
                    fill: false
                }
            ]
        },
        options: {
            ...baseOptions(title),
            scales: {
                x: {...axis(xTitle), ticks: {color: '#8b949e', maxTicksLimit: 10}},
                y: axis('Density')
            }
        }
    });
}