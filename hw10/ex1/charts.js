import { dot, norm, expPDF, gammaPDF, poissonPMF } from "./simulation.js";

const COLORS = {
    primary: 'rgba(88, 166, 255, 0.6)',
    primaryBorder: 'rgba(88, 166, 255, 1)',
    theoretical: '#2ea043',
    paths: ['#58a6ff', '#79c0ff', '#f78166', '#d2a8ff', '#e3b341']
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

function maxOf(arr) {
    let m = -Infinity;
    for (const v of arr) if (v > m) m = v;
    return m;
}

function histogram(values, numBins, min, max) {
    const width = (max - min) / numBins;
    const counts = new Array(numBins).fill(0);
    values.forEach(v => {
        const i = Math.min(Math.floor((v - min) / width), numBins - 1);
        counts[i]++;
    });
    return {
        centers: counts.map((_, i) => min + (i + 0.5) * width),
        densities: counts.map(c => c / values.length / width)
    };
}

function drawHistogramVsPdf(canvasId, values, pdf, { title, label, pdfLabel, xTitle }) {
    destroyChart(canvasId);
    const ctx = document.getElementById(canvasId).getContext('2d');
    const { centers, densities } = histogram(values, 30, 0, maxOf(values));

    chartInstances[canvasId] = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: centers.map(c => c.toFixed(2)),
            datasets: [
                {
                    label,
                    data: densities,
                    backgroundColor: COLORS.primary,
                    borderColor: COLORS.primaryBorder,
                    borderWidth: 1
                },
                {
                    label: pdfLabel,
                    data: centers.map(pdf),
                    type: 'line',
                    borderColor: COLORS.theoretical,
                    borderWidth: 2,
                    pointRadius: 0,
                    fill: false
                }
            ]
        },
        options: {
            ...baseOptions(title),
            scales: {
                x: { ...axis(xTitle), ticks: { color: '#8b949e', maxTicksLimit: 10 } },
                y: axis('Density')
            }
        }
    });
}

export function drawSamplePaths(canvasId, paths, lambda, T) {
    destroyChart(canvasId);
    const ctx = document.getElementById(canvasId).getContext('2d');

    const datasets = paths.map((arrivals, i) => {
        const pts = [{ x: 0, y: 0 }];
        arrivals.forEach((s, j) => {
            pts.push({ x: s, y: j });
            pts.push({ x: s, y: j + 1 });
        });
        pts.push({ x: T, y: arrivals.length });
        return {
            label: `Path ${i + 1}`,
            data: pts,
            showLine: true,
            borderColor: COLORS.paths[i % COLORS.paths.length],
            borderWidth: 1.5,
            pointRadius: 0,
            fill: false
        };
    });

    datasets.push({
        label: 'E[N(t)] = λt',
        data: [{ x: 0, y: 0 }, { x: T, y: lambda * T }],
        showLine: true,
        borderColor: COLORS.theoretical,
        borderWidth: 2,
        borderDash: [5, 5],
        pointRadius: 0,
        fill: false
    });

    chartInstances[canvasId] = new Chart(ctx, {
        type: 'scatter',
        data: { datasets },
        options: {
            ...baseOptions('Sample paths of N(t)'),
            scales: {
                x: { ...axis('t'), type: 'linear', min: 0, max: T },
                y: { ...axis('N(t)'), min: 0 }
            }
        }
    });
}

export function drawInterarrivals(canvasId, values, lambda) {
    drawHistogramVsPdf(canvasId, values, x => expPDF(x, lambda), {
        title: `Interarrival times vs Exp(${lambda})`,
        label: 'Empirical Tₖ',
        pdfLabel: 'Exp(λ) pdf',
        xTitle: 'time'
    });
}

export function drawKthArrival(canvasId, values, k, lambda) {
    drawHistogramVsPdf(canvasId, values, x => gammaPDF(x, k, lambda), {
        title: `${k}-th arrival time vs Gamma(${k}, ${lambda})`,
        label: `Empirical S_${k}`,
        pdfLabel: 'Gamma(k, λ) pdf',
        xTitle: 'time'
    });
}

export function drawCounts(canvasId, counts, lambda, T) {
    destroyChart(canvasId);
    const ctx = document.getElementById(canvasId).getContext('2d');

    const mu = lambda * T;
    const maxC = maxOf(counts);
    const labels = Array.from({ length: maxC + 1 }, (_, j) => j);
    const freq = new Array(maxC + 1).fill(0);
    counts.forEach(c => freq[c]++);

    chartInstances[canvasId] = new Chart(ctx, {
        type: 'bar',
        data: {
            labels,
            datasets: [
                {
                    label: 'Empirical frequency of N(T)',
                    data: freq.map(f => f / counts.length),
                    backgroundColor: COLORS.primary,
                    borderColor: COLORS.primaryBorder,
                    borderWidth: 1
                },
                {
                    label: 'Poisson(λT) pmf',
                    data: labels.map(j => poissonPMF(j, mu)),
                    type: 'line',
                    showLine: false,
                    borderColor: COLORS.theoretical,
                    backgroundColor: COLORS.theoretical,
                    pointRadius: 4,
                    fill: false
                }
            ]
        },
        options: {
            ...baseOptions(`N(${T}) vs Poisson(${mu.toFixed(2)})`),
            scales: { x: axis('k'), y: axis('Probability') }
        }
    });
}

function line(ctx, [x1, y1], [x2, y2]) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
}

function arrow(ctx, from, to, color) {
    const angle = Math.atan2(to[1] - from[1], to[0] - from[0]);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2;
    line(ctx, from, to);
    ctx.beginPath();
    ctx.moveTo(to[0], to[1]);
    ctx.lineTo(to[0] - 10 * Math.cos(angle - 0.4), to[1] - 10 * Math.sin(angle - 0.4));
    ctx.lineTo(to[0] - 10 * Math.cos(angle + 0.4), to[1] - 10 * Math.sin(angle + 0.4));
    ctx.fill();
}

export function drawCauchySchwarz(canvasId, x, y) {
    const canvas = document.getElementById(canvasId);
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height, scale = 38;
    const cx = W / 2, cy = H / 2;
    const P = ([a, b]) => [cx + a * scale, cy - b * scale];

    ctx.fillStyle = '#0d1117';
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = '#30363d';
    ctx.lineWidth = 1;
    line(ctx, [0, cy], [W, cy]);
    line(ctx, [cx, 0], [cx, H]);

    const nx = norm(x), ny = norm(y);
    ctx.strokeStyle = '#8b949e';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(cx, cy, ny * scale, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.setLineDash([]);

    const xh = [x[0] / nx, x[1] / nx];
    const proj = dot(y, xh);
    const pp = [proj * xh[0], proj * xh[1]];
    ctx.strokeStyle = '#2ea043';
    ctx.lineWidth = 4;
    line(ctx, P([0, 0]), P(pp));
    ctx.strokeStyle = '#8b949e';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    line(ctx, P(y), P(pp));
    ctx.setLineDash([]);

    arrow(ctx, P([0, 0]), P(x), '#58a6ff');
    arrow(ctx, P([0, 0]), P(y), '#f78166');

    ctx.font = '12px monospace';
    ctx.fillStyle = '#58a6ff';
    ctx.fillText('x', P(x)[0] + 8, P(x)[1] - 8);
    ctx.fillStyle = '#f78166';
    ctx.fillText('y', P(y)[0] + 8, P(y)[1] - 8);
    ctx.fillStyle = '#2ea043';
    ctx.fillText('proj_x(y)', P(pp)[0] + 8, P(pp)[1] + 16);
    ctx.fillStyle = '#8b949e';
    ctx.fillText('circle: radius ‖y‖', 10, 18);
}