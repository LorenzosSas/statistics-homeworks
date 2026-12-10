function mulberry32(seed) {
    return function () {
        seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function gaussianFrom(rng) {
    return () => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng());
}

function synthetic(f, sigma, seed, from = -10, to = 10) {
    const randn = gaussianFrom(mulberry32(seed));
    return Array.from({ length: to - from + 1 }, (_, i) => {
        const X = from + i;
        return { X, Y: +(f(X) + sigma * randn()).toFixed(2) };
    });
}

const HW09 = {
    height_weight: {
        name: 'Height vs Weight',
        description: 'Classic anthropometric dataset - strong positive correlation',
        variables: {X: 'Height (cm)', Y: 'Weight (kg)'},
        data: [
            {X: 160, Y: 55}, {X: 165, Y: 60}, {X: 170, Y: 65},
            {X: 172, Y: 68}, {X: 175, Y: 72}, {X: 178, Y: 75},
            {X: 180, Y: 78}, {X: 182, Y: 80}, {X: 185, Y: 85},
            {X: 188, Y: 88}, {X: 163, Y: 57}, {X: 167, Y: 63},
            {X: 173, Y: 70}, {X: 176, Y: 74}, {X: 179, Y: 77},
            {X: 183, Y: 82}, {X: 186, Y: 87}, {X: 161, Y: 56},
            {X: 169, Y: 64}, {X: 177, Y: 76}
        ]
    },
    study_grade: {
        name: 'Study Hours vs Grade',
        description: 'Study hours per week vs exam grade - moderate positive correlation',
        variables: {X: 'Study Hours', Y: 'Grade'},
        data: [
            {X: 2, Y: 55}, {X: 3, Y: 60}, {X: 4, Y: 62},
            {X: 5, Y: 65}, {X: 6, Y: 68}, {X: 7, Y: 72},
            {X: 8, Y: 75}, {X: 9, Y: 78}, {X: 10, Y: 82},
            {X: 11, Y: 85}, {X: 12, Y: 88}, {X: 4, Y: 58},
            {X: 6, Y: 70}, {X: 8, Y: 73}, {X: 10, Y: 80},
            {X: 12, Y: 90}, {X: 3, Y: 57}, {X: 7, Y: 71},
            {X: 9, Y: 76}, {X: 11, Y: 83}
        ]
    },
    temperature_sales: {
        name: 'Temperature vs Ice Cream Sales',
        description: 'Temperature vs ice cream sales - positive correlation, classic causality discussion',
        variables: {X: 'Temperature (°C)', Y: 'Sales (units)'},
        data: [
            {X: 10, Y: 50}, {X: 15, Y: 80}, {X: 18, Y: 100},
            {X: 20, Y: 120}, {X: 22, Y: 140}, {X: 25, Y: 170},
            {X: 28, Y: 200}, {X: 30, Y: 230}, {X: 32, Y: 250},
            {X: 35, Y: 280}, {X: 12, Y: 60}, {X: 17, Y: 90},
            {X: 23, Y: 150}, {X: 27, Y: 190}, {X: 31, Y: 240},
            {X: 14, Y: 70}, {X: 19, Y: 110}, {X: 24, Y: 160},
            {X: 29, Y: 215}, {X: 33, Y: 260}
        ]
    },
    negative_correlation: {
        name: 'Price vs Demand',
        description: 'Price vs demand - negative correlation',
        variables: {X: 'Price (€)', Y: 'Demand (units)'},
        data: [
            {X: 10, Y: 500}, {X: 15, Y: 450}, {X: 20, Y: 400},
            {X: 25, Y: 350}, {X: 30, Y: 300}, {X: 35, Y: 260},
            {X: 40, Y: 220}, {X: 45, Y: 180}, {X: 50, Y: 150},
            {X: 55, Y: 120}, {X: 12, Y: 480}, {X: 22, Y: 380},
            {X: 32, Y: 280}, {X: 42, Y: 200}, {X: 52, Y: 130},
            {X: 18, Y: 420}, {X: 28, Y: 320}, {X: 38, Y: 240},
            {X: 48, Y: 160}, {X: 58, Y: 100}
        ]
    },
    independent: {
        name: 'Independent Variables (synthetic)',
        description: 'Synthetically generated independent variables - r should be ~0',
        variables: {X: 'X (random)', Y: 'Y (random)'},
        data: Array.from({ length: 50 }, () => ({
            X: Math.round(Math.random() * 100),
            Y: Math.round(Math.random() * 100)
        }))
    },
    nonlinear: {
        name: 'Nonlinear Relationship',
        description: 'Y = X² - dependent but uncorrelated for symmetric X',
        variables: {X: 'X', Y: 'X²'},
        data: Array.from({length: 21}, (_, i) => ({
            X: i - 10,
            Y: Math.pow(i - 10, 2)
        }))
    }
};

const REGRESSION = {
    linear: {
        name: 'Linear: Y = 2X + 5 + ε',
        description: 'Truly linear relationship with Gaussian noise (σ = 3).',
        variables: { X: 'X', Y: 'Y' },
        data: synthetic(x => 2 * x + 5, 3, 1),
        insight: 'Linear case: r² is high and the parabola adds almost nothing (a₂ ≈ 0), so R² ≈ r². The small gain is just the quadratic term fitting a bit of noise.'
    },
    parabolic: {
        name: 'Parabolic: Y = X² + ε',
        description: 'Perfect parabola on a symmetric domain, plus noise (σ = 5). The key case.',
        variables: { X: 'X', Y: 'Y' },
        data: synthetic(x => x * x, 5, 2),
        insight: 'The key case. Y depends almost deterministically on X, yet r ≈ 0 because X is symmetric around 0: the left and right branches of the parabola cancel in the covariance. The straight line explains nothing (R² ≈ r² ≈ 0), the parabola explains almost everything (R² ≈ 0.98).'
    },
    cubic: {
        name: 'Cubic: Y = X³ + ε',
        description: 'Cubic relationship (noise σ = 50): outside the parabolic family.',
        variables: { X: 'X', Y: 'Y' },
        data: synthetic(x => x ** 3, 50, 3),
        insight: 'The parabola is the wrong model here (a cubic would give R² ≈ 1). Still R² ≈ 0.85: X is symmetric and Y is odd, so the quadratic term is orthogonal to the signal (a₂ ≈ 0) and the parabolic fit collapses on the straight line, hence R² ≈ r². Equality is a consequence of the symmetric design, not a sign of a good model.'
    },
    noisy_parabola: {
        name: 'Noisy parabola: Y = X² + large ε',
        description: 'Same parabola as before but with large noise (σ = 40).',
        variables: { X: 'X', Y: 'Y' },
        data: synthetic(x => x * x, 40, 4),
        insight: 'The model is correct but the noise is large, so R² drops (≈ 0.31) while r is still ≈ 0. R² measures the fraction of variance explained, not whether the model is right: a correct model can have a low R² if the data are noisy.'
    }
};

export const DATASETS = { ...HW09, ...REGRESSION };

export const GROUPS = {
    'HW09 datasets': Object.keys(HW09),
    'Parabolic regression datasets': Object.keys(REGRESSION)
};