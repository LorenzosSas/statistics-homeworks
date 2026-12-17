export const COLORS = {
    bars: 'rgba(88, 166, 255, 0.6)',
    barsBorder: 'rgba(88, 166, 255, 1)',
    empirical: '#58a6ff',
    binomial: '#f78166',
    poisson: '#2ea043',
    joint: '#d2a8ff',
    bound: '#e3b341',
    exact: '#2ea043'
};

const chartInstances = {};

function destroyChart(id) {
    if (chartInstances[id]) {
        chartInstances[id].destroy();
        delete chartInstances[id];
    }
}

const axis = (title) => ({
    title: { display: true, text: title, color: '#8b949e' },
    ticks: { color: '#8b949e' },
    grid: { color: '#30363d' }
});

const baseOptions = (title) => ({
    responsive: true,
    animation: { duration: 0 },
    plugins: {
        legend: { display: true, labels: { color: '#c9d1d9' } },
        title: { display: true, text: title, color: '#c9d1d9' }
    }
});

export function drawPmfComparison(canvasId, labels, empirical, binomial, poisson, title) {
    destroyChart(canvasId);
    const ctx = document.getElementById(canvasId).getContext('2d');

    chartInstances[canvasId] = new Chart(ctx, {
        type: 'bar',
        data: {
            labels,
            datasets: [
                {
                    label: 'Empirical frequency',
                    data: empirical,
                    backgroundColor: COLORS.bars,
                    borderColor: COLORS.barsBorder,
                    borderWidth: 1
                },
                {
                    label: 'Binomial(n, λ/n) pmf',
                    data: binomial,
                    type: 'line',
                    borderColor: COLORS.binomial,
                    backgroundColor: COLORS.binomial,
                    borderWidth: 2,
                    pointRadius: 2,
                    fill: false
                },
                {
                    label: 'Poisson(λ) pmf',
                    data: poisson,
                    type: 'line',
                    showLine: false,
                    borderColor: COLORS.poisson,
                    backgroundColor: COLORS.poisson,
                    pointRadius: 5,
                    pointStyle: 'rectRot',
                    fill: false
                }
            ]
        },
        options: {
            ...baseOptions(title),
            scales: { x: axis('k'), y: axis('Probability') }
        }
    });
}

export function drawXY(canvasId, series, { title, xTitle, yTitle, xLog = false, yLog = false }) {
    destroyChart(canvasId);
    const ctx = document.getElementById(canvasId).getContext('2d');

    const clean = pts => pts.map(p => (yLog && !(p.y > 0) ? { x: p.x, y: null } : p));

    chartInstances[canvasId] = new Chart(ctx, {
        type: 'scatter',
        data: {
            datasets: series.map(s => ({
                label: s.label,
                data: clean(s.points),
                showLine: s.line ?? true,
                borderColor: s.color,
                backgroundColor: s.color,
                borderDash: s.dash ?? [],
                borderWidth: 2,
                pointRadius: s.radius ?? 0,
                fill: false
            }))
        },
        options: {
            ...baseOptions(title),
            scales: {
                x: { ...axis(xTitle), type: xLog ? 'logarithmic' : 'linear' },
                y: { ...axis(yTitle), type: yLog ? 'logarithmic' : 'linear' }
            }
        }
    });
}