const COLORS = {
    primary: 'rgba(88, 166, 255, 0.8)',
    primaryBorder: 'rgba(88, 166, 255, 1)',
    linear: '#f78166',
    parabola: '#2ea043',
    muted: '#8b949e'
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

export function drawFit(canvasId, data, lin, quad, vars) {
    destroyChart(canvasId);
    const ctx = document.getElementById(canvasId).getContext('2d');

    let xmin = Infinity, xmax = -Infinity;
    data.forEach(p => { if (p.X < xmin) xmin = p.X; if (p.X > xmax) xmax = p.X; });
    const grid = Array.from({ length: 101 }, (_, i) => xmin + (xmax - xmin) * i / 100);
    const curve = fit => grid.map(x => ({ x, y: fit.predict(x) }));

    chartInstances[canvasId] = new Chart(ctx, {
        type: 'scatter',
        data: {
            datasets: [
                {
                    label: 'Data',
                    data: data.map(p => ({ x: p.X, y: p.Y })),
                    backgroundColor: COLORS.primary,
                    borderColor: COLORS.primaryBorder,
                    pointRadius: 4
                },
                {
                    label: `Linear (R² = ${lin.r2.toFixed(3)})`,
                    data: curve(lin),
                    showLine: true,
                    borderColor: COLORS.linear,
                    borderWidth: 2,
                    pointRadius: 0
                },
                {
                    label: `Parabola (R² = ${quad.r2.toFixed(3)})`,
                    data: curve(quad),
                    showLine: true,
                    borderColor: COLORS.parabola,
                    borderWidth: 2,
                    pointRadius: 0
                }
            ]
        },
        options: {
            ...baseOptions('Linear vs parabolic fit'),
            scales: { x: axis(vars.X), y: axis(vars.Y) }
        }
    });
}

export function drawResiduals(canvasId, data, lin, quad) {
    destroyChart(canvasId);
    const ctx = document.getElementById(canvasId).getContext('2d');

    chartInstances[canvasId] = new Chart(ctx, {
        type: 'scatter',
        data: {
            datasets: [
                {
                    label: 'Linear residuals',
                    data: data.map((p, i) => ({ x: p.X, y: lin.residuals[i] })),
                    backgroundColor: COLORS.linear,
                    pointRadius: 4
                },
                {
                    label: 'Parabolic residuals',
                    data: data.map((p, i) => ({ x: p.X, y: quad.residuals[i] })),
                    backgroundColor: COLORS.parabola,
                    pointRadius: 4
                }
            ]
        },
        options: {
            ...baseOptions('Residuals: a pattern means the model misses structure'),
            scales: { x: axis('X'), y: axis('Residual') }
        }
    });
}

export function drawR2Comparison(canvasId, r2Pearson, r2Lin, r2Quad) {
    destroyChart(canvasId);
    const ctx = document.getElementById(canvasId).getContext('2d');

    chartInstances[canvasId] = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['r² (Pearson)', 'R² linear', 'R² parabola'],
            datasets: [{
                data: [r2Pearson, r2Lin, r2Quad],
                backgroundColor: [COLORS.primary, COLORS.linear, COLORS.parabola]
            }]
        },
        options: {
            ...baseOptions('r² vs R²'),
            plugins: { ...baseOptions('r² vs R²').plugins, legend: { display: false } },
            scales: {
                x: { ticks: { color: '#8b949e' }, grid: { color: '#30363d' } },
                y: { ...axis('Value'), min: 0, max: 1 }
            }
        }
    });
}

export function drawSweep(canvasId, results, xTitle, title) {
    destroyChart(canvasId);
    const ctx = document.getElementById(canvasId).getContext('2d');

    chartInstances[canvasId] = new Chart(ctx, {
        type: 'line',
        data: {
            labels: results.map(r => r.value),
            datasets: [
                {
                    label: 'r² (Pearson) = R² linear',
                    data: results.map(r => r.r2),
                    borderColor: COLORS.primaryBorder,
                    backgroundColor: COLORS.primary,
                    borderWidth: 2,
                    pointRadius: 3,
                    fill: false
                },
                {
                    label: 'R² parabola',
                    data: results.map(r => r.r2Quad),
                    borderColor: COLORS.parabola,
                    backgroundColor: COLORS.parabola,
                    borderWidth: 2,
                    pointRadius: 3,
                    fill: false
                }
            ]
        },
        options: {
            ...baseOptions(title),
            scales: { x: axis(xTitle), y: { ...axis('Mean value'), min: 0, max: 1 } }
        }
    });
}