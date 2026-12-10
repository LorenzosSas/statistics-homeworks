import { exponential, simulateProcess, countUntil, empiricalStudy, expPDF, expCDF, gammaPDF, erlangCDF, poissonPMF, ksStatistic, ksCritical, mean, variance, dot, norm, cauchySchwarz, holder, randomVector } from "../simulation.js";

function testsExponential() {
    console.log("Tests for exponential()");

    const lambda = 2;
    const samples = Array.from({ length: 20000 }, () => exponential(lambda));

    console.assert(samples.every(x => x > 0 && isFinite(x)), "Error: samples should be positive and finite");
    console.assert(Math.abs(mean(samples) - 1 / lambda) < 0.02, `Error: mean should be ~0.5, got ${mean(samples)}`);
    console.assert(Math.abs(variance(samples) - 1 / lambda ** 2) < 0.02, `Error: variance should be ~0.25, got ${variance(samples)}`);

    const over1 = samples.filter(x => x > 1);
    const condProb = over1.filter(x => x > 1.5).length / over1.length;
    console.assert(Math.abs(condProb - Math.exp(-lambda * 0.5)) < 0.03, `Error: memoryless property violated, got ${condProb}`);

    console.log("\nexponential() tests passed.\n");
}

function testsSimulateProcess() {
    console.log("Tests for simulateProcess() and countUntil()");

    const { arrivals, interarrivals } = simulateProcess(3, 5, 0);
    console.assert(arrivals.every((a, i) => i === 0 || a > arrivals[i - 1]), "Error: arrivals should be strictly increasing");
    console.assert(arrivals.every(a => a <= 5), "Error: with k=0 all arrivals should be <= T");
    console.assert(arrivals.length === interarrivals.length, "Error: same number of arrivals and interarrivals");

    const sum = interarrivals.reduce((a, b) => a + b, 0);
    console.assert(Math.abs(sum - (arrivals[arrivals.length - 1] ?? 0)) < 1e-9, "Error: sum of interarrivals should be the last arrival");

    const withK = simulateProcess(0.1, 1, 10);
    console.assert(withK.arrivals.length >= 10, `Error: should have at least k=10 arrivals, got ${withK.arrivals.length}`);

    console.assert(countUntil([0.5, 1, 2, 3], 2) === 3, "Error: countUntil should count arrivals <= T");
    console.assert(countUntil([], 2) === 0, "Error: countUntil of empty list should be 0");

    console.log("\nsimulateProcess() tests passed.\n");
}

function testsEmpiricalStudy() {
    console.log("Tests for empiricalStudy()");

    const lambda = 2, T = 3, k = 4, m = 4000;
    const s = empiricalStudy(lambda, T, k, m);

    console.assert(s.interarrivals.length === m * k, `Error: should have m*k interarrivals, got ${s.interarrivals.length}`);
    console.assert(s.kthArrivals.length === m, "Error: should have m k-th arrivals");
    console.assert(s.counts.length === m, "Error: should have m counts");

    console.assert(Math.abs(mean(s.interarrivals) - 1 / lambda) < 0.02, `Error: interarrival mean should be 1/λ, got ${mean(s.interarrivals)}`);
    console.assert(Math.abs(mean(s.kthArrivals) - k / lambda) < 0.07, `Error: k-th arrival mean should be k/λ, got ${mean(s.kthArrivals)}`);
    console.assert(Math.abs(mean(s.counts) - lambda * T) < 0.25, `Error: count mean should be λT, got ${mean(s.counts)}`);
    console.assert(Math.abs(variance(s.counts) - lambda * T) < 0.6, `Error: count variance should be λT, got ${variance(s.counts)}`);

    console.log("\nempiricalStudy() tests passed.\n");
}

function testsDistributions() {
    console.log("Tests for theoretical distributions");

    const integrate = (f, a, b, n = 40000) => {
        const h = (b - a) / n;
        let s = 0.5 * (f(a) + f(b));
        for (let i = 1; i < n; i++) s += f(a + i * h);
        return s * h;
    };

    console.assert(Math.abs(integrate(x => gammaPDF(x, 3, 1.5), 0, 40) - 1) < 1e-3, "Error: gamma pdf should integrate to 1");
    console.assert(Math.abs(integrate(x => expPDF(x, 2), 0, 20) - 1) < 1e-3, "Error: exp pdf should integrate to 1");

    console.assert(Math.abs(gammaPDF(0.7, 1, 2) - expPDF(0.7, 2)) < 1e-12, "Error: Gamma(1, λ) should be Exp(λ)");
    console.assert(Math.abs(erlangCDF(0.7, 1, 2) - expCDF(0.7, 2)) < 1e-12, "Error: Erlang(1, λ) CDF should be Exp(λ) CDF");

    const h = 1e-5, x = 1.3;
    const deriv = (erlangCDF(x + h, 4, 2) - erlangCDF(x - h, 4, 2)) / (2 * h);
    console.assert(Math.abs(deriv - gammaPDF(x, 4, 2)) < 1e-6, "Error: derivative of Erlang CDF should be Gamma pdf");

    let total = 0;
    for (let j = 0; j <= 100; j++) total += poissonPMF(j, 10);
    console.assert(Math.abs(total - 1) < 1e-10, `Error: Poisson pmf should sum to 1, got ${total}`);
    console.assert(Math.abs(poissonPMF(0, 3) - Math.exp(-3)) < 1e-12, "Error: P(N=0) should be e^-μ");
    console.assert(poissonPMF(0, 0) === 1 && poissonPMF(2, 0) === 0, "Error: degenerate Poisson with μ=0");

    console.log("\ntheoretical distributions tests passed.\n");
}

function testsKS() {
    console.log("Tests for ksStatistic()");

    const n = 5000;
    const good = Array.from({ length: n }, () => exponential(2));
    const dGood = ksStatistic(good, x => expCDF(x, 2));
    console.assert(dGood < 1.5 * ksCritical(n), `Error: correct model should give small D, got ${dGood}`);

    const bad = Array.from({ length: n }, () => exponential(1));
    const dBad = ksStatistic(bad, x => expCDF(x, 2));
    console.assert(dBad > ksCritical(n), `Error: wrong model should give large D, got ${dBad}`);

    console.log("\nksStatistic() tests passed.\n");
}

function testsCauchySchwarz() {
    console.log("Tests for cauchySchwarz() and holder()");

    for (let i = 0; i < 1000; i++) {
        const r = cauchySchwarz(randomVector(5), randomVector(5));
        console.assert(r.holds, "Error: |x·y| <= ||x|| ||y|| should always hold");
        console.assert(Math.abs(r.cosine) <= 1 + 1e-12, `Error: cosine should be in [-1,1], got ${r.cosine}`);
    }

    const par = cauchySchwarz([1, 2, 3], [2, 4, 6]);
    console.assert(Math.abs(par.lhs - par.rhs) < 1e-10, "Error: equality should hold for parallel vectors");

    const anti = cauchySchwarz([1, 2, 3], [-2, -4, -6]);
    console.assert(Math.abs(anti.cosine + 1) < 1e-12, "Error: antiparallel vectors have cosine -1");

    const orth = cauchySchwarz([1, 0], [0, 1]);
    console.assert(orth.lhs === 0, "Error: orthogonal vectors have x·y = 0");

    console.assert(cauchySchwarz([0, 0], [1, 2]).holds, "Error: zero vector should still satisfy the inequality");

    const h2 = holder([1, -2, 3], [2, 1, -1], 2);
    console.assert(Math.abs(h2.rhs - norm([1, -2, 3]) * norm([2, 1, -1])) < 1e-12, "Error: Hölder with p=2 is the Cauchy-Schwarz bound");

    for (let i = 0; i < 500; i++) {
        const p = 1.1 + Math.random() * 8;
        console.assert(holder(randomVector(6), randomVector(6), p).holds, `Error: Hölder should hold for p=${p}`);
    }

    const heq = holder([1, 2, 3], [1, 4, 9], 3);
    console.assert(Math.abs(heq.lhs - heq.rhs) < 1e-9, `Error: Hölder equality case, got ${heq.lhs} vs ${heq.rhs}`);

    console.assert(Math.abs(dot([1, 2, 3], [4, 5, 6]) - 32) < 1e-12, "Error: dot product should be 32");

    console.log("\ncauchySchwarz() and holder() tests passed.\n");
}

function runTests() {
    testsExponential();
    testsSimulateProcess();
    testsEmpiricalStudy();
    testsDistributions();
    testsKS();
    testsCauchySchwarz();
    console.log("All tests passed.");
}

runTests();