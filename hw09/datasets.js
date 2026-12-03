export const DATASETS = {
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

export function parseCSV(text, xCol = 0, yCol = 1, hasHeader = true) {
    const lines = text.trim().split('\n').map(l => l.trim()).filter(l => l);
    const start = hasHeader ? 1 : 0;
    const variables = hasHeader
        ? {X: lines[0].split(',')[xCol].trim(), Y: lines[0].split(',')[yCol].trim()}
        : {X: 'X', Y: 'Y'};

    const data = lines.slice(start).map(line => {
        const cols = line.split(',').map(c => c.trim());
        const X = parseFloat(cols[xCol]);
        const Y = parseFloat(cols[yCol]);
        return { X, Y };
    }).filter(row => isFinite(row.X) && isFinite(row.Y));

    return { variables, data };
} 