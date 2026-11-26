export function rademacher() {
    return Math.random() < 0.5 ? 1 : -1;
}

export function convergenceInProbability(nValues, epsilon, m = 1000) {
    return nValues.map(n => {
        let count = 0;
        for (let i = 0; i < m; i++) {
            let sum = 0;
            for (let j = 0; j < n; j++) sum += rademacher();
            if (Math.abs(sum / n) > epsilon) count++;
        }
        return {
            n,
            probability: count / m,
            theoretical: Math.min(1, 1 / (epsilon * epsilon * n))
        };
    });
}

export function almostSureTrajectories(n, m) {
    return Array.from({ length: m }, () => {
        let sum = 0;
        return Array.from({ length: n }, (_, i) => {
            sum += rademacher();
            return { i: i + 1, value: sum / (i + 1) };
        });
    });
}

export function meanSquareConvergence(nValues, m = 1000) {
    return nValues.map(n => {
        let sumSquared = 0;
        for (let i = 0; i < m; i++) {
            let sum = 0;
            for (let j = 0; j < n; j++) sum += rademacher();
            sumSquared += Math.pow(sum / n, 2);
        }
        return {
            n,
            empirical: sumSquared / m,
            theoretical: 1 / n
        };
    });
}

export function convergenceInDistribution(n, m) {
    return Array.from({ length: m }, () => {
        let sum = 0;
        for (let i = 0; i < n; i++) sum += rademacher();
        return sum / Math.sqrt(n);
    });
}

export function varianceScaling(nValues, m = 1000) {
    return nValues.map(n => {
        const snValues = [];
        for (let i = 0; i < m; i++) {
            let sum = 0;
            for (let j = 0; j < n; j++) sum += rademacher();
            snValues.push(sum);
        }
        const mean = snValues.reduce((a, b) => a + b, 0) / m;
        const variance = snValues.reduce((acc, x) => acc + Math.pow(x - mean, 2), 0) / m;

        return {
            n,
            varSn: variance,
            varSnOverN: variance / (n * n),
            varSnOverSqrtN: variance / n,
            theoreticalVarSn: n,
            theoreticalVarSnOverN: 1/n,
            theoreticalVarSnOverSqrtN: 1
        };
    });
}