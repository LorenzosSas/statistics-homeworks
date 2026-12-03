import { pearsonR } from "./regression.js";

function uniform(min, max) {
    return min + Math.random() * (max - min);
}

function normalApprox() {
    const u1 = Math.random();
    const u2 = Math.random();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}
export function generateIndependent(n) {
    const xs = Array.from({length: n}, () => normalApprox());
    const ys = Array.from({length: n}, () => normalApprox());
    return {xs, ys, r: pearsonR(xs, ys)};
}

export function generateDependent(n, slope = 1, noise = 0.5) {
    const xs = Array.from({length: n}, () => normalApprox());
    const ys = xs.map(x => slope * x + noise * normalApprox());
    return {xs, ys, r: pearsonR(xs, ys)};
}


export function generateDependentUncorrelated(n) {
    const xs = Array.from({length: n}, () => uniform(-3, 3));
    const ys = xs.map(x => x * x);
    return {xs, ys, r: pearsonR(xs, ys)};
}

export function distributionOfR(n, m) {
    return Array.from({length: m}, () => {
        const {r} = generateIndependent(n);
        return r;
    });
}

export function convergenceOfR(nValues, slope = 1, noise = 0.5, m = 100) {
    const theoreticalR = slope / Math.sqrt(slope * slope + noise * noise);

    return nValues.map(n => {
        const rs = Array.from({ length: m }, () => generateDependent(n, slope, noise).r);
        const meanR = rs.reduce((a, b) => a + b, 0) / m;
        const varR = rs.reduce((acc, r) => acc + Math.pow(r - meanR, 2), 0) / m;

        return {
            n,
            meanR,
            varR,
            theoreticalR
        };
    });
}