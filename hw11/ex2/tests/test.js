import { mulberry32, normalSample, normalCDF, poissonPMF, binomialPMF, multinomialPMF2, binomialSample, multinomialSample, poissonSample, tvBinomialPoisson, tvMultinomialPoisson2, leCamBound, multinomialCorrelation, mean, variance, sampleCorrelation, markovBound, chebyshevBound, cantelliBound, DISTRIBUTIONS, chebyshevTail, sortedCopy, empiricalGE, empiricalLE, empiricalChebyshevTail, twoPointLaw, threePointLaw, lawMean, lawVariance, lawProb } from "../probability.js";

function testsRandom() {
    console.log("Tests for samplers");

    const a = mulberry32(3), b = mulberry32(3);
    console.assert(a() === b(), "Error: same seed should give the same sequence");

    const rng = mulberry32(10);
    const z = Array.from({ length: 20000 }, () => normalSample(rng));
    console.assert(Math.abs(mean(z)) < 0.03 && Math.abs(variance(z) - 1) < 0.05, "Error: normalSample should be N(0,1)");

    const n = 40, p = 0.1;
    const bs = Array.from({ length: 20000 }, () => binomialSample(n, p, rng));
    console.assert(bs.every(v => Number.isInteger(v) && v >= 0 && v <= n), "Error: binomial values should be integers in [0, n]");
    console.assert(Math.abs(mean(bs) - n * p) < 0.06, `Error: binomial mean should be np, got ${mean(bs)}`);
    console.assert(Math.abs(variance(bs) - n * p * (1 - p)) < 0.15, `Error: binomial variance should be np(1-p), got ${variance(bs)}`);
    console.assert(binomialSample(10, 0, rng) === 0 && binomialSample(10, 1, rng) === 10, "Error: degenerate binomials");

    const ps = Array.from({ length: 20000 }, () => poissonSample(4, rng));
    console.assert(Math.abs(mean(ps) - 4) < 0.06 && Math.abs(variance(ps) - 4) < 0.2, "Error: poissonSample should have mean = variance = 4");

    const n2 = 30, probs = [0.2, 0.3, 0.5];
    const ms = Array.from({ length: 20000 }, () => multinomialSample(n2, probs, rng));
    console.assert(ms.every(c => c.reduce((s, v) => s + v, 0) === n2), "Error: multinomial counts should sum to n");
    probs.forEach((pi, i) => console.assert(Math.abs(mean(ms.map(c => c[i])) - n2 * pi) < 0.1, `Error: E[X_${i}] should be n p_i`));
    const x = ms.map(c => c[0]), y = ms.map(c => c[1]);
    const cov = sampleCorrelation(x, y) * Math.sqrt(variance(x) * variance(y));
    console.assert(Math.abs(cov - (-n2 * 0.2 * 0.3)) < 0.15, `Error: Cov(X1,X2) should be −n p1 p2 = −1.8, got ${cov}`);

    console.log("\nsamplers tests passed.\n");
}

function testsPMF() {
    console.log("Tests for pmfs");

    let sb = 0, sp = 0;
    for (let j = 0; j <= 50; j++) sb += binomialPMF(j, 50, 0.3);
    for (let j = 0; j <= 100; j++) sp += poissonPMF(j, 10);
    console.assert(Math.abs(sb - 1) < 1e-12 && Math.abs(sp - 1) < 1e-12, "Error: pmfs should sum to 1");

    console.assert(Math.abs(binomialPMF(3, 5, 0.5) - 10 / 32) < 1e-12, "Error: Bin(5, 1/2) at 3 is 10/32");
    console.assert(binomialPMF(-1, 5, 0.5) === 0 && binomialPMF(6, 5, 0.5) === 0, "Error: pmf outside the support");
    console.assert(binomialPMF(0, 5, 0) === 1 && binomialPMF(5, 5, 1) === 1, "Error: degenerate binomials");
    console.assert(Math.abs(poissonPMF(0, 3) - Math.exp(-3)) < 1e-12, "Error: Poisson P(0) = e^-μ");

    let total = 0;
    for (let a = 0; a <= 10; a++) for (let b = 0; a + b <= 10; b++) total += multinomialPMF2(a, b, 10, 0.2, 0.3);
    console.assert(Math.abs(total - 1) < 1e-12, `Error: multinomial pmf should sum to 1, got ${total}`);
    console.assert(Math.abs(multinomialPMF2(2, 3, 10, 0.2, 0.3) - 2520 * 0.2 ** 2 * 0.3 ** 3 * 0.5 ** 5) < 1e-9, "Error: 10!/(2!3!5!) 0.2² 0.3³ 0.5⁵ = 0.08505");
    console.assert(multinomialPMF2(8, 5, 10, 0.2, 0.3) === 0, "Error: x1 + x2 > n has probability 0");

    console.log("\npmf tests passed.\n");
}

function testsConvergence() {
    console.log("Tests for the Multinomial → Poisson limit");

    const lambda = 3;
    const maxDiff = n => {
        let d = 0;
        for (let j = 0; j <= 30; j++) d = Math.max(d, Math.abs(binomialPMF(j, n, lambda / n) - poissonPMF(j, lambda)));
        return d;
    };
    console.assert(maxDiff(100) < maxDiff(10) && maxDiff(1000) < maxDiff(100), "Error: pmf distance should decrease with n");
    console.assert(maxDiff(1e6) < 1e-5, `Error: Bin(n, λ/n) should be ~Poisson(λ) for large n, got ${maxDiff(1e6)}`);

    let prev = Infinity;
    for (const n of [10, 50, 200, 1000, 5000]) {
        const tv = tvBinomialPoisson(n, lambda);
        console.assert(tv <= leCamBound(n, lambda) + 1e-12, `Error: Le Cam bound violated at n=${n}: ${tv} > ${leCamBound(n, lambda)}`);
        console.assert(tv < prev, "Error: TV distance should decrease with n");
        prev = tv;
    }
    console.assert(tvBinomialPoisson(5000, lambda) * 5000 < 3 * tvBinomialPoisson(500, lambda) * 500, "Error: TV should decay like 1/n");

    for (const n of [10, 100, 1000]) {
        const joint = tvMultinomialPoisson2(n, 3, 2);
        console.assert(joint >= tvBinomialPoisson(n, 3) - 1e-9, "Error: joint TV cannot be smaller than the marginal TV");
        console.assert(joint < 1, "Error: TV is below 1");
    }
    console.assert(tvMultinomialPoisson2(2000, 3, 2) < tvMultinomialPoisson2(100, 3, 2), "Error: joint TV should decrease with n");
    console.assert(tvMultinomialPoisson2(100000, 3, 2) < 1e-3, "Error: joint TV should vanish");

    console.assert(Math.abs(multinomialCorrelation(20, 3, 3) + 3 / 17) < 1e-12, "Error: ρ = −√(λ1λ2/((n−λ1)(n−λ2)))");
    console.assert(Math.abs(multinomialCorrelation(1e6, 3, 2)) < 1e-5, "Error: correlation should vanish");

    const rng = mulberry32(21);
    const corr = n => {
        const probs = [3 / n, 3 / n, 1 - 6 / n];
        const xs = [], ys = [];
        for (let i = 0; i < 20000; i++) { const c = multinomialSample(n, probs, rng); xs.push(c[0]); ys.push(c[1]); }
        return sampleCorrelation(xs, ys);
    };
    console.assert(Math.abs(corr(20) - multinomialCorrelation(20, 3, 3)) < 0.03, "Error: empirical correlation at n=20");
    console.assert(Math.abs(corr(2000)) < 0.03, "Error: empirical correlation at n=2000 should be ~0");

    console.log("\nconvergence tests passed.\n");
}

function testsBounds() {
    console.log("Tests for Markov, Chebyshev and Cantelli");

    console.assert(markovBound(2, 4) === 0.5 && markovBound(2, 1) === 1, "Error: markovBound");
    console.assert(chebyshevBound(2) === 0.25 && chebyshevBound(0.5) === 1, "Error: chebyshevBound");
    console.assert(Math.abs(cantelliBound(2) - 0.2) < 1e-12, "Error: cantelliBound = 1/(1+k²)");

    for (const [key, d] of Object.entries(DISTRIBUTIONS)) {
        for (let k = 0.25; k <= 6; k += 0.25) {
            const exact = chebyshevTail(d, k);
            console.assert(exact <= chebyshevBound(k) + 1e-6, `Error: ${key}: Chebyshev violated at k=${k} (${exact})`);
            const oneSided = d.ge(d.mean + k * d.sd);
            console.assert(oneSided <= cantelliBound(k) + 1e-6, `Error: ${key}: Cantelli violated at k=${k}`);
        }
        const m = d.markov;
        for (let c = 1; c <= 10; c += 0.5) {
            console.assert(m.ge(c * m.mean) <= markovBound(m.mean, c * m.mean) + 1e-6, `Error: ${key}: Markov violated at c=${c}`);
        }
    }

    const rng = mulberry32(33);
    for (const [key, d] of Object.entries(DISTRIBUTIONS)) {
        const xs = Array.from({ length: 50000 }, () => d.sample(rng));
        const sorted = sortedCopy(xs);
        console.assert(Math.abs(mean(xs) - d.mean) < 0.03, `Error: ${key}: sample mean ${mean(xs)} vs ${d.mean}`);
        if (key !== 'pareto') console.assert(Math.abs(Math.sqrt(variance(xs)) - d.sd) < 0.03, `Error: ${key}: sample sd`);
        for (const k of [1, 1.5, 2, 3]) {
            const emp = empiricalChebyshevTail(sorted, d.mean, d.sd, k);
            console.assert(Math.abs(emp - chebyshevTail(d, k)) < 0.01, `Error: ${key}: empirical vs exact tail at k=${k}: ${emp} vs ${chebyshevTail(d, k)}`);
        }
        if (key === 'exponential') console.assert(Math.abs(empiricalGE(sorted, 1) + empiricalLE(sorted, 1) - 1) < 1e-9, "Error: P(X>=x) + P(X<=x) = 1 for a continuous sample");
    }

    console.assert(chebyshevTail(DISTRIBUTIONS.normal, 3) < chebyshevBound(3) / 20, "Error: Chebyshev is very loose for the normal law");
    console.assert(Math.abs(DISTRIBUTIONS.poisson.ge(3) + DISTRIBUTIONS.poisson.le(2) - 1) < 1e-12, "Error: P(X>=3) + P(X<=2) = 1");
    console.assert(Math.abs(DISTRIBUTIONS.pareto.ge(2) - 0.125) < 1e-12, "Error: Pareto P(X>=2) = 1/8");
    console.assert(Math.abs(normalCDF(1.96) - 0.975) < 1e-4, "Error: normalCDF");

    console.log("\nbounds tests passed.\n");
}

function testsTightness() {
    console.log("Tests for the extremal laws");

    for (const k of [1, 1.5, 2, 3, 5]) {
        const law = threePointLaw(10, 2, k);
        console.assert(Math.abs(lawMean(law) - 10) < 1e-12, `Error: three-point mean at k=${k}`);
        console.assert(Math.abs(lawVariance(law) - 4) < 1e-12, `Error: three-point variance at k=${k}`);
        const tail = lawProb(law, v => Math.abs(v - 10) >= k * 2 - 1e-12);
        console.assert(Math.abs(tail - chebyshevBound(k)) < 1e-12, `Error: Chebyshev should be attained at k=${k}, got ${tail}`);
    }

    for (const c of [1, 2, 3, 10]) {
        const law = twoPointLaw(c, 1 / c);
        console.assert(Math.abs(lawMean(law) - 1) < 1e-12, "Error: two-point law has mean 1");
        console.assert(Math.abs(lawProb(law, v => v >= c) - markovBound(1, c)) < 1e-12, `Error: Markov should be attained at a=${c}`);
    }

    console.log("\nextremal laws tests passed.\n");
}

function runTests() {
    testsRandom();
    testsPMF();
    testsConvergence();
    testsBounds();
    testsTightness();
    console.log("All tests passed.");
}

runTests();